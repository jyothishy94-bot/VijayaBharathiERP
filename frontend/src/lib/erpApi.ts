import { getBackendUrl } from "./firebase";

export type ErpRole = "principal" | "teacher" | "parent";

export interface ErpUser {
  username: string;
  role: ErpRole;
  name: string;
  title: string;
  assignedGrade: string;
  assignedSection: string;
  admissionNo: string;
}

export interface ErpStaffMember {
  id?: string;
  username: string;
  role: "principal" | "teacher";
  name: string;
  title: string;
  assignedGrade: string;
  assignedSection: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ErpStudent {
  id?: string;
  admissionNo: string;
  rollNo: string;
  studentName: string;
  grade: string;
  section: string;
  stream: "General" | "IIT_FOUNDATION" | string;
  gender: "Male" | "Female" | string;
  guardianName: string;
  phone: string;
  email: string;
  birthDate: string;
  address: string;
  status: "Active" | "Inactive" | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ErpSummary {
  totalStudents?: number;
  activeStudents?: number;
  classesCovered?: number;
  classCounts?: Record<string, number>;
  sectionCounts?: Record<string, number>;
  streamCounts?: { General: number; IIT_FOUNDATION: number };
  student?: ErpStudent;
}

export interface BulkImportResult {
  success: boolean;
  imported: number;
  updated: number;
  skipped: number;
  errors: Array<{ row: number; error: string }>;
}

export const ERP_TOKEN_STORAGE_KEY = "vbhs_erp_token";
export const ERP_USER_STORAGE_KEY = "vbhs_erp_user";

export function getStoredErpToken(): string {
  try {
    return (typeof localStorage !== "undefined" && localStorage.getItem(ERP_TOKEN_STORAGE_KEY)) || "";
  } catch {
    return "";
  }
}

export function getStoredErpUser(): ErpUser | null {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(ERP_USER_STORAGE_KEY) : null;
    if (!raw) return null;
    return JSON.parse(raw) as ErpUser;
  } catch {
    return null;
  }
}

function saveErpSession(token: string, user: ErpUser): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(ERP_TOKEN_STORAGE_KEY, token);
      localStorage.setItem(ERP_USER_STORAGE_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function erpLogout(): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(ERP_TOKEN_STORAGE_KEY);
      localStorage.removeItem(ERP_USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function getErpAuthHeaders(): Record<string, string> {
  const token = getStoredErpToken();
  return token ? { "X-ERP-Token": token } : {};
}

async function parseError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (data?.error) return String(data.error);
  } catch {
    // Ignore non-JSON body
  }
  return fallback;
}

export async function erpLoginParent(admissionNo: string, birthDate: string): Promise<ErpUser> {
  const response = await fetch(getBackendUrl("/api/erp/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      loginType: "parent",
      admissionNo: admissionNo.trim(),
      birthDate: birthDate.trim(),
    }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Admission Number and Date of Birth do not match our records."));
  }

  const data = await response.json();
  saveErpSession(data.token, data.user);
  return data.user as ErpUser;
}

export async function erpLoginStaff(username: string, password: string): Promise<ErpUser> {
  const response = await fetch(getBackendUrl("/api/erp/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      loginType: "staff",
      username: username.trim(),
      password: password.trim(),
    }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Invalid Staff ID or password."));
  }

  const data = await response.json();
  saveErpSession(data.token, data.user);
  return data.user as ErpUser;
}

export async function getErpMe(): Promise<{ user: ErpUser; summary: ErpSummary }> {
  const response = await fetch(getBackendUrl("/api/erp/me"), {
    method: "GET",
    headers: getErpAuthHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 401) {
      erpLogout();
    }
    throw new Error(await parseError(response, "Session expired. Please sign in again."));
  }

  const data = await response.json();
  if (data.user) {
    const token = getStoredErpToken();
    if (token) saveErpSession(token, data.user);
  }
  return { user: data.user, summary: data.summary };
}

export async function fetchErpStudents(filters?: {
  grade?: string;
  section?: string;
  q?: string;
  status?: string;
}): Promise<ErpStudent[]> {
  const params = new URLSearchParams();
  if (filters?.grade && filters.grade !== "All") params.set("grade", filters.grade);
  if (filters?.section && filters.section !== "All") params.set("section", filters.section);
  if (filters?.status && filters.status !== "All") params.set("status", filters.status);
  if (filters?.q?.trim()) params.set("q", filters.q.trim());

  const qs = params.toString();
  const response = await fetch(getBackendUrl(`/api/erp/students${qs ? `?${qs}` : ""}`), {
    method: "GET",
    headers: getErpAuthHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to load student directory."));
  }
  const data = await response.json();
  return (data.students || []) as ErpStudent[];
}

export async function createErpStudent(payload: Partial<ErpStudent>): Promise<ErpStudent> {
  const response = await fetch(getBackendUrl("/api/erp/students"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getErpAuthHeaders() },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to create student record."));
  }
  const data = await response.json();
  return data.student as ErpStudent;
}

export async function updateErpStudent(
  admissionNo: string,
  payload: Partial<ErpStudent>
): Promise<ErpStudent> {
  const response = await fetch(getBackendUrl(`/api/erp/students/${encodeURIComponent(admissionNo)}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getErpAuthHeaders() },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to update student record."));
  }
  const data = await response.json();
  return data.student as ErpStudent;
}

export async function deleteErpStudent(
  admissionNo: string,
  hard = false
): Promise<{ student?: ErpStudent; deleted?: boolean }> {
  const suffix = hard ? "?hard=true" : "";
  const response = await fetch(
    getBackendUrl(`/api/erp/students/${encodeURIComponent(admissionNo)}${suffix}`),
    {
      method: "DELETE",
      headers: getErpAuthHeaders(),
    }
  );

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to update student status."));
  }
  return response.json();
}

export async function bulkImportErpStudents(
  students: Array<Record<string, string>>
): Promise<BulkImportResult> {
  const response = await fetch(getBackendUrl("/api/erp/students/bulk"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getErpAuthHeaders() },
    body: JSON.stringify({ students }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Bulk CSV import failed."));
  }
  return response.json();
}

export async function fetchErpStaff(): Promise<ErpStaffMember[]> {
  const response = await fetch(getBackendUrl("/api/erp/staff"), {
    method: "GET",
    headers: getErpAuthHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to load staff accounts."));
  }
  const data = await response.json();
  return (data.staff || []) as ErpStaffMember[];
}

export async function createErpStaff(payload: {
  username: string;
  password: string;
  name: string;
  title?: string;
  role: "principal" | "teacher";
  assignedGrade?: string;
  assignedSection?: string;
}): Promise<ErpStaffMember> {
  const response = await fetch(getBackendUrl("/api/erp/staff"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getErpAuthHeaders() },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to create staff account."));
  }
  const data = await response.json();
  return data.staff as ErpStaffMember;
}

export async function updateErpStaff(
  username: string,
  payload: {
    name?: string;
    title?: string;
    role?: "principal" | "teacher";
    assignedGrade?: string;
    assignedSection?: string;
    password?: string;
  }
): Promise<ErpStaffMember> {
  const response = await fetch(getBackendUrl(`/api/erp/staff/${encodeURIComponent(username)}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getErpAuthHeaders() },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to update staff account."));
  }
  const data = await response.json();
  return data.staff as ErpStaffMember;
}

export async function deleteErpStaff(username: string): Promise<void> {
  const response = await fetch(getBackendUrl(`/api/erp/staff/${encodeURIComponent(username)}`), {
    method: "DELETE",
    headers: getErpAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to delete staff account."));
  }
}
