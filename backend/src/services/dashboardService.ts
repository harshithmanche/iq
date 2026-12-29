import { prisma } from "../config/prisma";

export async function getDashboardSummary() {
  const [totalProjects, activeProjects, projectHealth, records, openApprovals, activeShipments, activities] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: "ACTIVE" } }),
    prisma.project.groupBy({ by: ["health"], _count: { _all: true } }),
    prisma.productionRecord.findMany({ orderBy: { date: "desc" }, take: 7 }),
    prisma.approval.count({ where: { status: "PENDING" } }),
    prisma.shipment.count({ where: { status: "IN_TRANSIT" } }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, message: true, createdAt: true } }),
  ]);
  const totalUnits = records.reduce((sum, record) => sum + record.units, 0);
  const totalDefects = records.reduce((sum, record) => sum + record.defectCount, 0);
  const production = [...records].reverse().map((record) => ({
    day: record.date.toLocaleDateString("en-US", { weekday: "short" }),
    units: record.units,
    target: record.target,
  }));
  return {
    totalProjects,
    activeProjects,
    projectHealth: Object.fromEntries(projectHealth.map((group) => [group.health, group._count._all])),
    productionOutput: totalUnits,
    qualityRate: totalUnits ? ((totalUnits - totalDefects) / totalUnits) * 100 : 0,
    pendingApprovals: openApprovals,
    activeShipments,
    production,
    activities,
  };
}
