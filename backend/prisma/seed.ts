import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const role = await prisma.role.upsert({
    where: { name: "Operations Director" },
    update: {},
    create: { name: "Operations Director", description: "Factory operations leadership" },
  });
  for (const key of ["dashboard:read", "projects:read", "projects:write"]) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }
  const permissionRows = await prisma.permission.findMany({ where: { key: { in: ["dashboard:read", "projects:read", "projects:write"] } } });
  for (const permission of permissionRows) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
      update: {},
      create: { roleId: role.id, permissionId: permission.id },
    });
  }
  const passwordHash = await bcrypt.hash("FactoryIQ-demo-2026!", 12);
  const user = await prisma.user.upsert({
    where: { email: "jordan.davis@nexgile.local" },
    update: {},
    create: { email: "jordan.davis@nexgile.local", name: "Jordan Davis", passwordHash, roleId: role.id },
  });
  const site = await prisma.site.upsert({
    where: { code: "DET-01" },
    update: {},
    create: { code: "DET-01", name: "Detroit Plant 01", location: "Detroit, Michigan" },
  });
  const program = await prisma.program.upsert({
    where: { code: "EV-PLATFORM" },
    update: {},
    create: { code: "EV-PLATFORM", name: "Electric Vehicle Platform" },
  });
  await prisma.project.upsert({
    where: { code: "EV-CHASSIS-01" },
    update: {},
    create: {
      code: "EV-CHASSIS-01", name: "EV Chassis Production Launch", status: "ACTIVE", health: "GREEN",
      programId: program.id, siteId: site.id,
      milestones: { create: [{ title: "Pilot production", status: "IN_PROGRESS" }, { title: "Production readiness review", status: "PLANNED" }] },
    },
  });
  if (await prisma.approval.count() === 0) {
    await prisma.approval.create({ data: { entity: "Project", entityId: "EV-CHASSIS-01", status: "PENDING" } });
  }
  const line = await prisma.productionLine.upsert({
    where: { code: "DET-ASSY-01" },
    update: {},
    create: { code: "DET-ASSY-01", name: "Final Assembly Line 01", status: "RUNNING", siteId: site.id },
  });
  if (await prisma.productionRecord.count({ where: { lineId: line.id } }) === 0) {
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      await prisma.productionRecord.create({ data: { lineId: line.id, date, units: 820 + (6 - offset) * 23, target: 900, defectCount: 8 + (offset % 3) } });
    }
  }
  const supplier = await prisma.supplier.upsert({
    where: { code: "SUP-001" },
    update: { score: 96 },
    create: { code: "SUP-001", name: "Great Lakes Components", score: 96 },
  });
  await prisma.purchaseOrder.upsert({
    where: { code: "PO-2026-1042" },
    update: {},
    create: {
      code: "PO-2026-1042", supplierId: supplier.id, status: "IN_PROGRESS", total: 48750,
      expectedDate: new Date(Date.now() + 4 * 86400000),
    },
  });
  await prisma.inspection.upsert({
    where: { code: "INSP-2026-0318" },
    update: {},
    create: { code: "INSP-2026-0318", product: "EV chassis brackets", result: "PASS", defectCount: 2, supplierId: supplier.id },
  });
  const qualityIssue = await prisma.qualityIssue.upsert({
    where: { code: "NCR-2026-0084" },
    update: {},
    create: { code: "NCR-2026-0084", title: "Bracket coating thickness variance", severity: "MEDIUM", status: "OPEN" },
  });
  await prisma.capa.upsert({
    where: { code: "CAPA-2026-0021" },
    update: {},
    create: {
      code: "CAPA-2026-0021", title: "Review powder-coat calibration",
      status: "IN_PROGRESS", qualityIssueId: qualityIssue.id, dueDate: new Date(Date.now() + 7 * 86400000),
    },
  });
  await prisma.audit.upsert({
    where: { code: "AUD-2026-Q4" },
    update: {},
    create: {
      code: "AUD-2026-Q4", title: "Q4 Manufacturing Process Audit",
      status: "SCHEDULED", siteId: site.id, dueDate: new Date(Date.now() + 5 * 86400000),
    },
  });
  await prisma.certification.upsert({
    where: { code: "CERT-IATF-16949" },
    update: {},
    create: {
      code: "CERT-IATF-16949", name: "Quality Management System",
      standard: "IATF 16949:2016", siteId: site.id, expiryDate: new Date(Date.now() + 90 * 86400000),
    },
  });
  await prisma.inventoryItem.upsert({
    where: { sku: "EV-BRKT-042" },
    update: {},
    create: { sku: "EV-BRKT-042", name: "EV chassis bracket", quantity: 1840, allocated: 420, minimumStock: 500 },
  });
  const shipmentEta = new Date(Date.now() + 2 * 86400000);
  await prisma.shipment.upsert({
    where: { tracking: "NXG-TRK-847201" },
    update: {},
    create: { tracking: "NXG-TRK-847201", status: "IN_TRANSIT", destination: "Detroit Plant 01", eta: shipmentEta },
  });
  const rma = await prisma.rmaRequest.upsert({
    where: { code: "RMA-2026-0142" },
    update: {},
    create: { code: "RMA-2026-0142", customer: "Northstar Mobility", reason: "Steering assembly noise", status: "UNDER_REVIEW" },
  });
  await prisma.repairCase.upsert({
    where: { code: "RPR-2026-0068" },
    update: {},
    create: { code: "RPR-2026-0068", status: "IN_PROGRESS", rmaId: rma.id },
  });
  await prisma.warrantyClaim.upsert({
    where: { code: "WAR-2026-0096" },
    update: {},
    create: { code: "WAR-2026-0096", customer: "Northstar Mobility", status: "PENDING", claimAmount: 1280 },
  });
  await prisma.sparePart.upsert({
    where: { sku: "SP-STEER-014" },
    update: {},
    create: { sku: "SP-STEER-014", name: "Steering joint service kit", quantity: 32 },
  });
  const document = await prisma.document.upsert({
    where: { code: "DOC-QMS-001" },
    update: {},
    create: { code: "DOC-QMS-001", name: "Quality Management Procedures", category: "Quality" },
  });
  await prisma.documentVersion.upsert({
    where: { documentId_version: { documentId: document.id, version: 1 } },
    update: {},
    create: { documentId: document.id, version: 1, filePath: "seed/quality-management-procedures.pdf" },
  });
  if (await prisma.message.count() === 0) {
    const message = await prisma.message.create({
      data: { subject: "EV launch readiness review", body: "Please review the pilot production checklist.", userId: user.id },
    });
    await prisma.attachment.create({
      data: { fileName: "pilot-readiness-checklist.pdf", mimeType: "application/pdf", filePath: "seed/pilot-readiness-checklist.pdf", messageId: message.id },
    });
  }
  await prisma.forecast.upsert({
    where: { metric_period: { metric: "production_units", period: "2027-01" } },
    update: {},
    create: { metric: "production_units", period: "2027-01", value: 24800 },
  });
  await prisma.report.upsert({
    where: { code: "RPT-EXEC-2026-12" },
    update: {},
    create: { code: "RPT-EXEC-2026-12", name: "December Executive Operations", format: "PDF" },
  });
  if (await prisma.activityLog.count() === 0) {
    await prisma.activityLog.createMany({ data: [
      { message: "EV Chassis Production Launch project created", userId: user.id },
      { message: "Final Assembly Line 01 connected to FactoryIQ", userId: user.id },
    ] });
  }
  console.log("Seed complete. Demo user: jordan.davis@nexgile.local / FactoryIQ-demo-2026!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
