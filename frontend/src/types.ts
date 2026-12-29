export interface DashboardSummary {
  totalProjects: number;
  activeProjects: number;
  projectHealth: Record<string, number>;
  productionOutput: number;
  qualityRate: number;
  pendingApprovals: number;
  activeShipments: number;
  production: { day: string; units: number; target: number }[];
  activities: { id: string; message: string; createdAt: string }[];
}

export interface Project {
  id: string;
  name: string;
  code: string;
  status: string;
  health: string;
  site: { name: string };
  updatedAt: string;
}

export interface ModuleDashboardData {
  description: string;
  metrics: { label: string; value: string | number; note: string }[];
  columns: { key: string; label: string }[];
  rows: (Record<string, string | number> & { id: string })[];
  production?: { day: string; units: number; target: number }[];
}
