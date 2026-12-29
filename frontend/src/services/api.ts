import type { DashboardSummary, ModuleDashboardData, Project } from "../types";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";
const tokenKey = "factoryiq.session.token";
const userKey = "factoryiq.session.user";
let accessToken: string | undefined;

export function setAccessToken(token: string | undefined) {
  accessToken = token;
  if (token) sessionStorage.setItem(tokenKey, token);
  else {
    sessionStorage.removeItem(tokenKey);
    sessionStorage.removeItem(userKey);
  }
}

export interface SessionUser {
  name: string;
  role: string;
}

export function setSessionUser(user: SessionUser) {
  sessionStorage.setItem(userKey, JSON.stringify(user));
}

export function restoreSession(): { token: string; user: SessionUser } | undefined {
  const token = sessionStorage.getItem(tokenKey);
  const serializedUser = sessionStorage.getItem(userKey);
  if (!token || !serializedUser) return undefined;

  try {
    const user: unknown = JSON.parse(serializedUser);
    if (
      typeof user === "object" &&
      user !== null &&
      "name" in user &&
      typeof user.name === "string" &&
      "role" in user &&
      typeof user.role === "string"
    ) {
      return { token, user: { name: user.name, role: user.role } };
    }
  } catch {
    sessionStorage.removeItem(tokenKey);
    sessionStorage.removeItem(userKey);
    return undefined;
  }
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userKey);
  return undefined;
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  });
  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function login(email: string, password: string) {
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Cannot reach FactoryIQ. Check that the backend is running and try again.");
    }
    throw error;
  }
  if (!response.ok) throw new Error(response.status === 401 ? "Invalid email or password" : "Login failed");
  return response.json() as Promise<{ token: string; user: SessionUser }>;
}
export const getDashboard = () => request<DashboardSummary>("/dashboard");
export const getModuleDashboard = (module: string) =>
  request<ModuleDashboardData>(`/dashboard/modules/${encodeURIComponent(module)}`);
export const getProjects = (search?: string) =>
  request<Project[]>(`/projects${search ? `?search=${encodeURIComponent(search)}` : ""}`);
export const getHealth = () => request<{ status: string; database: string }>("/health");
