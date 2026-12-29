import { prisma } from "../config/prisma";

export interface DashboardMetric {
  label: string;
  value: string | number;
  note: string;
}

export interface DashboardColumn {
  key: string;
  label: string;
}

export interface ModuleDashboardData {
  description: string;
  metrics: DashboardMetric[];
  columns: DashboardColumn[];
  rows: Record<string, string | number>[];
  production?: { day: string; units: number; target: number }[];
}

const formatDate = (date: Date | null) =>
  date ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Not set";

export async function getModuleDashboard(module: string): Promise<ModuleDashboardData> {
  switch (module) {
    case "production": {
      const [lines, records] = await Promise.all([
        prisma.productionLine.findMany({
          include: { site: { select: { name: true } }, records: { orderBy: { date: "desc" }, take: 1 }, _count: { select: { records: true } } },
          orderBy: { name: "asc" },
        }),
        prisma.productionRecord.findMany({ orderBy: { date: "desc" }, take: 7 }),
      ]);
      const output = records.reduce((sum, record) => sum + record.units, 0);
      const defects = records.reduce((sum, record) => sum + record.defectCount, 0);
      return {
        description: "Monitor line availability, output, and first-pass yield across the plant.",
        metrics: [
          { label: "Production lines", value: lines.length, note: "configured at this site" },
          { label: "Running", value: lines.filter((line) => line.status === "RUNNING").length, note: "lines currently reporting" },
          { label: "Output · 7 records", value: output.toLocaleString(), note: "units produced" },
          { label: "First-pass yield", value: `${output ? ((output - defects) / output * 100).toFixed(1) : "0.0"}%`, note: "based on recorded defects" },
        ],
        columns: [
          { key: "line", label: "PRODUCTION LINE" }, { key: "site", label: "SITE" },
          { key: "status", label: "STATUS" }, { key: "capacity", label: "SHIFT CAPACITY" },
          { key: "latestOutput", label: "LATEST OUTPUT" }, { key: "records", label: "RECORDS" },
        ],
        rows: lines.map((line) => ({
          id: line.id, line: line.name, site: line.site.name, status: line.status,
          capacity: line.capacityPerShift.toLocaleString(), latestOutput: line.records[0]?.units ?? 0, records: line._count.records,
        })),
        production: [...records].reverse().map((record) => ({
          day: record.date.toLocaleDateString("en-US", { weekday: "short" }), units: record.units, target: record.target,
        })),
      };
    }
    case "quality": {
      const [issues, inspections, openCapas, openIssues, passedInspections] = await Promise.all([
        prisma.qualityIssue.findMany({ include: { capas: { select: { status: true } } }, orderBy: { createdAt: "desc" }, take: 10 }),
        prisma.inspection.count(),
        prisma.capa.count({ where: { status: { not: "CLOSED" } } }),
        prisma.qualityIssue.count({ where: { status: { not: "CLOSED" } } }),
        prisma.inspection.count({ where: { result: "PASS" } }),
      ]);
      return {
        description: "Track inspection outcomes, non-conformances, and corrective actions.",
        metrics: [
          { label: "Inspections", value: inspections, note: "recorded to date" },
          { label: "Pass rate", value: `${inspections ? (passedInspections / inspections * 100).toFixed(1) : "0.0"}%`, note: "completed inspections" },
          { label: "Open NCRs", value: openIssues, note: "requiring follow-up" },
          { label: "Open CAPAs", value: openCapas, note: "corrective actions" },
        ],
        columns: [
          { key: "code", label: "NCR" }, { key: "issue", label: "ISSUE" },
          { key: "severity", label: "SEVERITY" }, { key: "status", label: "STATUS" },
          { key: "actions", label: "LINKED CAPAs" },
        ],
        rows: issues.map((issue) => ({
          id: issue.id, code: issue.code, issue: issue.title, severity: issue.severity,
          status: issue.status, actions: issue.capas.length,
        })),
      };
    }
    case "compliance": {
      const [certifications, audits, expiring] = await Promise.all([
        prisma.certification.findMany({ include: { site: { select: { name: true } } }, orderBy: { expiryDate: "asc" } }),
        prisma.audit.findMany({ include: { site: { select: { name: true } } }, orderBy: { dueDate: "asc" } }),
        prisma.certification.count({ where: { expiryDate: { lte: new Date(Date.now() + 90 * 86400000) } } }),
      ]);
      return {
        description: "Review certification status, audit schedules, and upcoming renewal dates.",
        metrics: [
          { label: "Certifications", value: certifications.length, note: "in the library" },
          { label: "Renewals due", value: expiring, note: "within 90 days" },
          { label: "Scheduled audits", value: audits.filter((audit) => audit.status !== "CLOSED").length, note: "open or upcoming" },
          { label: "Audit records", value: audits.length, note: "across registered sites" },
        ],
        columns: [
          { key: "record", label: "RECORD" }, { key: "standard", label: "STANDARD / SITE" },
          { key: "type", label: "TYPE" }, { key: "status", label: "STATUS" }, { key: "due", label: "EXPIRY / DUE" },
        ],
        rows: [
          ...certifications.map((item) => ({
            id: item.id, record: item.name, standard: `${item.standard} · ${item.site?.name ?? "All sites"}`,
            type: "Certification", status: item.status, due: formatDate(item.expiryDate),
          })),
          ...audits.map((item) => ({
            id: item.id, record: item.title, standard: item.site?.name ?? "All sites",
            type: "Audit", status: item.status, due: formatDate(item.dueDate),
          })),
        ],
      };
    }
    case "supply-chain": {
      const [suppliers, orders, inspections] = await Promise.all([
        prisma.supplier.findMany({ orderBy: { score: "asc" } }),
        prisma.purchaseOrder.findMany({ include: { supplier: { select: { name: true } } }, orderBy: { expectedDate: "asc" } }),
        prisma.inspection.count(),
      ]);
      const averageScore = suppliers.length ? suppliers.reduce((total, supplier) => total + supplier.score, 0) / suppliers.length : 0;
      return {
        description: "Follow supplier performance, purchasing commitments, and incoming quality checks.",
        metrics: [
          { label: "Active suppliers", value: suppliers.filter((supplier) => supplier.status === "ACTIVE").length, note: "approved partners" },
          { label: "Open purchase orders", value: orders.filter((order) => order.status !== "RECEIVED" && order.status !== "CLOSED").length, note: "awaiting receipt" },
          { label: "Supplier score", value: `${averageScore.toFixed(0)} / 100`, note: "average scorecard rating" },
          { label: "Incoming inspections", value: inspections, note: "recorded checks" },
        ],
        columns: [
          { key: "order", label: "PURCHASE ORDER" }, { key: "supplier", label: "SUPPLIER" },
          { key: "status", label: "STATUS" }, { key: "total", label: "ORDER VALUE" }, { key: "expected", label: "EXPECTED" },
        ],
        rows: orders.map((order) => ({
          id: order.id, order: order.code, supplier: order.supplier.name, status: order.status,
          total: `$${order.total.toLocaleString()}`, expected: formatDate(order.expectedDate),
        })),
      };
    }
    case "inventory": {
      const items = await prisma.inventoryItem.findMany({ orderBy: { quantity: "asc" } });
      const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
      const allocated = items.reduce((sum, item) => sum + item.allocated, 0);
      const lowStock = items.filter((item) => item.quantity <= item.minimumStock).length;
      return {
        description: "Review available, allocated, and threshold-level stock across inventory items.",
        metrics: [
          { label: "Active SKUs", value: items.length, note: "tracked items" },
          { label: "On hand", value: totalUnits.toLocaleString(), note: "total units" },
          { label: "Allocated", value: allocated.toLocaleString(), note: "reserved units" },
          { label: "Below minimum", value: lowStock, note: "replenishment attention" },
        ],
        columns: [
          { key: "sku", label: "SKU" }, { key: "item", label: "ITEM" }, { key: "onHand", label: "ON HAND" },
          { key: "available", label: "AVAILABLE" }, { key: "allocated", label: "ALLOCATED" }, { key: "minimum", label: "MINIMUM" },
        ],
        rows: items.map((item) => ({
          id: item.id, sku: item.sku, item: item.name, onHand: item.quantity,
          available: item.quantity - item.allocated - item.consignment, allocated: item.allocated, minimum: item.minimumStock,
        })),
      };
    }
    case "logistics": {
      const shipments = await prisma.shipment.findMany({ orderBy: { eta: "asc" } });
      return {
        description: "Monitor shipment status, destinations, and estimated delivery dates.",
        metrics: [
          { label: "In transit", value: shipments.filter((shipment) => shipment.status === "IN_TRANSIT").length, note: "active shipments" },
          { label: "Exceptions", value: shipments.filter((shipment) => shipment.status === "DELAYED" || shipment.status === "EXCEPTION").length, note: "need attention" },
          { label: "Delivered", value: shipments.filter((shipment) => shipment.status === "DELIVERED").length, note: "completed shipments" },
          { label: "Tracked", value: shipments.length, note: "all shipment records" },
        ],
        columns: [
          { key: "tracking", label: "TRACKING" }, { key: "destination", label: "DESTINATION" },
          { key: "status", label: "STATUS" }, { key: "eta", label: "ESTIMATED ARRIVAL" },
        ],
        rows: shipments.map((shipment) => ({
          id: shipment.id, tracking: shipment.tracking, destination: shipment.destination ?? "Not assigned",
          status: shipment.status, eta: formatDate(shipment.eta),
        })),
      };
    }
    case "after-sales": {
      const [rmas, repairs, claims, spareParts] = await Promise.all([
        prisma.rmaRequest.findMany({ include: { repairCases: { select: { status: true } } }, orderBy: { createdAt: "desc" } }),
        prisma.repairCase.count({ where: { status: { not: "CLOSED" } } }),
        prisma.warrantyClaim.count({ where: { status: "PENDING" } }),
        prisma.sparePart.count(),
      ]);
      return {
        description: "Coordinate return requests, repair activity, warranty claims, and service spares.",
        metrics: [
          { label: "RMA requests", value: rmas.length, note: "customer returns" },
          { label: "Active repairs", value: repairs, note: "cases not closed" },
          { label: "Pending claims", value: claims, note: "warranty review" },
          { label: "Spare part SKUs", value: spareParts, note: "service inventory" },
        ],
        columns: [
          { key: "rma", label: "RMA" }, { key: "customer", label: "CUSTOMER" },
          { key: "reason", label: "REPORTED REASON" }, { key: "status", label: "STATUS" }, { key: "repairs", label: "REPAIR CASES" },
        ],
        rows: rmas.map((rma) => ({
          id: rma.id, rma: rma.code, customer: rma.customer, reason: rma.reason,
          status: rma.status, repairs: rma.repairCases.length,
        })),
      };
    }
    case "collaboration": {
      const [messages, pendingApprovals, attachments] = await Promise.all([
        prisma.message.findMany({ include: { user: { select: { name: true } }, _count: { select: { attachments: true } } }, orderBy: { createdAt: "desc" }, take: 10 }),
        prisma.approval.count({ where: { status: "PENDING" } }),
        prisma.attachment.count(),
      ]);
      return {
        description: "Review project discussions, shared attachments, and approval activity.",
        metrics: [
          { label: "Discussion threads", value: messages.length, note: "recent messages" },
          { label: "Pending approvals", value: pendingApprovals, note: "across workflows" },
          { label: "Attachments", value: attachments, note: "shared files" },
          { label: "Participants", value: new Set(messages.map((message) => message.userId).filter(Boolean)).size, note: "active contributors" },
        ],
        columns: [
          { key: "subject", label: "DISCUSSION" }, { key: "author", label: "AUTHOR" },
          { key: "attachments", label: "FILES" }, { key: "updated", label: "UPDATED" },
        ],
        rows: messages.map((message) => ({
          id: message.id, subject: message.subject, author: message.user?.name ?? "System",
          attachments: message._count.attachments, updated: formatDate(message.updatedAt),
        })),
      };
    }
    case "documents": {
      const [documents, pendingApprovals, versions] = await Promise.all([
        prisma.document.findMany({ include: { _count: { select: { versions: true } } }, orderBy: { updatedAt: "desc" } }),
        prisma.approval.count({ where: { entity: "Document", status: "PENDING" } }),
        prisma.documentVersion.count(),
      ]);
      return {
        description: "Find controlled documents, review version counts, and monitor document approvals.",
        metrics: [
          { label: "Library documents", value: documents.length, note: "registered files" },
          { label: "Document versions", value: versions, note: "version history entries" },
          { label: "Pending approvals", value: pendingApprovals, note: "awaiting review" },
          { label: "Categories", value: new Set(documents.map((document) => document.category)).size, note: "in the library" },
        ],
        columns: [
          { key: "code", label: "DOCUMENT ID" }, { key: "name", label: "DOCUMENT" },
          { key: "category", label: "CATEGORY" }, { key: "versions", label: "VERSIONS" }, { key: "updated", label: "UPDATED" },
        ],
        rows: documents.map((document) => ({
          id: document.id, code: document.code, name: document.name, category: document.category,
          versions: document._count.versions, updated: formatDate(document.updatedAt),
        })),
      };
    }
    case "analytics": {
      const [reports, forecasts, records] = await Promise.all([
        prisma.report.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
        prisma.forecast.findMany({ orderBy: { period: "asc" } }),
        prisma.productionRecord.findMany({ orderBy: { date: "desc" }, take: 7 }),
      ]);
      return {
        description: "Explore operational trends, forecasts, and executive report outputs.",
        metrics: [
          { label: "Reports", value: reports.length, note: "available outputs" },
          { label: "Forecast points", value: forecasts.length, note: "planned periods" },
          { label: "Production records", value: records.length, note: "latest 7 records" },
          { label: "Forecast metrics", value: new Set(forecasts.map((forecast) => forecast.metric)).size, note: "tracked measures" },
        ],
        columns: [
          { key: "report", label: "REPORT" }, { key: "format", label: "FORMAT" },
          { key: "status", label: "STATUS" }, { key: "created", label: "CREATED" },
        ],
        rows: reports.map((report) => ({
          id: report.id, report: report.name, format: report.format, status: report.status, created: formatDate(report.createdAt),
        })),
        production: [...records].reverse().map((record) => ({
          day: record.date.toLocaleDateString("en-US", { weekday: "short" }), units: record.units, target: record.target,
        })),
      };
    }
    default:
      throw new Error(`Unsupported dashboard module: ${module}`);
  }
}
