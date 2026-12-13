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
  const response = await fetch(getBackendUrl(`/api/erp/me?_t=${Date.now()}`), {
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
  params.set("_t", String(Date.now()));

  const qs = params.toString();
  const response = await fetch(getBackendUrl(`/api/erp/students?${qs}`), {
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

export type AttendanceStatus = "Present" | "Absent" | "Late";
export type AttendanceDayType = "working" | "holiday";
export type StudentAttendanceLogStatus = AttendanceStatus | "Holiday";

export interface ClassAttendanceStudent {
  admissionNo: string;
  rollNo: string;
  studentName: string;
  gender: string;
  status: AttendanceStatus;
}

export interface ClassAttendanceResponse {
  grade: string;
  section: string;
  date: string;
  dayType: AttendanceDayType;
  holidayReason: string;
  isDefaultSunday: boolean;
  alreadyMarked: boolean;
  markedByName: string;
  updatedAt: string;
  students: ClassAttendanceStudent[];
}

export interface ClassAttendanceSummaryStudent {
  admissionNo: string;
  rollNo: string;
  studentName: string;
  workingDays: number;
  present: number;
  absent: number;
  late: number;
  holidays: number;
  percentage: number;
}

export interface ClassAttendanceSummaryResponse {
  grade: string;
  section: string;
  month: string;
  workingDays: number;
  holidaysCount: number;
  students: ClassAttendanceSummaryStudent[];
}

export interface AttendanceStats {
  workingDays: number;
  present: number;
  absent: number;
  late: number;
  holidays: number;
  percentage: number;
}

export interface StudentAttendanceResponse {
  academicYear: AttendanceStats;
  month: AttendanceStats & { month: string };
  todayStatus: "Holiday" | "Present" | "Absent" | "Late" | "Pending";
  todayHolidayReason: string;
  todayDate: string;
  recentLogs: Array<{
    date: string;
    status: StudentAttendanceLogStatus;
    holidayReason?: string;
  }>;
}

export async function fetchClassAttendance(
  grade: string,
  section: string,
  date: string
): Promise<ClassAttendanceResponse> {
  const qs = new URLSearchParams({
    grade,
    section,
    date,
    _t: String(Date.now()),
  });
  const response = await fetch(getBackendUrl(`/api/erp/attendance?${qs.toString()}`), {
    method: "GET",
    headers: getErpAuthHeaders(),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to load class attendance."));
  }
  return response.json();
}

export async function saveClassAttendance(payload: {
  grade: string;
  section: string;
  date: string;
  dayType: AttendanceDayType;
  holidayReason?: string;
  applyAllClasses?: boolean;
  records?: Record<string, AttendanceStatus>;
}): Promise<{
  ok: boolean;
  dayType: AttendanceDayType;
  holidayReason?: string;
  classesUpdated?: number;
  summary?: { total: number; present: number; absent: number; late: number };
}> {
  const response = await fetch(getBackendUrl("/api/erp/attendance"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getErpAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to save daily attendance."));
  }
  return response.json();
}

export async function fetchClassAttendanceSummary(
  grade: string,
  section: string,
  month: string
): Promise<ClassAttendanceSummaryResponse> {
  const qs = new URLSearchParams({
    grade,
    section,
    month,
    _t: String(Date.now()),
  });
  const response = await fetch(
    getBackendUrl(`/api/erp/attendance/summary?${qs.toString()}`),
    {
      method: "GET",
      headers: getErpAuthHeaders(),
      cache: "no-store",
    }
  );
  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to load attendance report."));
  }
  return response.json();
}

export async function fetchStudentAttendance(
  admissionNo: string,
  month?: string
): Promise<StudentAttendanceResponse> {
  const qs = new URLSearchParams({ _t: String(Date.now()) });
  if (month) qs.set("month", month);
  const response = await fetch(
    getBackendUrl(
      `/api/erp/attendance/student/${encodeURIComponent(admissionNo)}?${qs.toString()}`
    ),
    {
      method: "GET",
      headers: getErpAuthHeaders(),
      cache: "no-store",
    }
  );
  if (!response.ok) {
    throw new Error(await parseError(response, "Failed to load student attendance."));
  }
  return response.json();
}
