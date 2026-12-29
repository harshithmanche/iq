import { prisma } from "../config/prisma";

export function listProjects(search?: string) {
  return prisma.project.findMany({
    where: search ? { OR: [{ name: { contains: search } }, { code: { contains: search } }] } : undefined,
    include: { site: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
  });
}
