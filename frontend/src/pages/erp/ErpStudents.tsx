import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Search,
  Plus,
  Upload,
  Edit3,
  Power,
  Trash2,
  X,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErpLayout } from "@/components/ErpLayout";
import {
  BulkImportResult,
  ErpStudent,
  ErpUser,
  bulkImportErpStudents,
  createErpStudent,
  deleteErpStudent,
  fetchErpStudents,
  getStoredErpToken,
  getStoredErpUser,
  updateErpStudent,
} from "@/lib/erpApi";
import { VALID_CLASSES } from "@/lib/firebase";

const SECTIONS = ["A", "B", "C", "D"] as const;

const SAMPLE_CSV = [
  "studentName,birthDate,grade,section,stream,guardianName,phone,gender,rollNo",
  "Aarav Sharma,2013-04-12,Class 9,D,IIT_FOUNDATION,Rajesh Sharma,9848011901,Male,05",
  "Keerthi Reddy,2013-07-19,Class 9,D,General,Suresh Reddy,9848011902,Female,06",
  "Pranitha Devi,2015-02-08,Class 6,A,General,Venkatesh,9848011903,Female,01",
].join("\n");

function splitCsvRow(line: string): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cols.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

const CSV_HEADER_ALIASES: Record<string, string> = {
  studentname: "studentName",
  student_name: "studentName",
  name: "studentName",
  birthdate: "birthDate",
  birth_date: "birthDate",
  dob: "birthDate",
  grade: "grade",
  class: "grade",
  classname: "grade",
  section: "section",
  stream: "stream",
  guardianname: "guardianName",
  guardian_name: "guardianName",
  guardian: "guardianName",
  parentname: "guardianName",
  phone: "phone",
  mobile: "phone",
  gender: "gender",
  rollno: "rollNo",
  roll_no: "rollNo",
  admissionno: "admissionNo",
  admission_no: "admissionNo",
  email: "email",
  address: "address",
};

function parseCsvStudents(text: string): Array<Record<string, string>> {
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = splitCsvRow(lines[0]).map((h) => {
    const key = h.toLowerCase().replace(/[^a-z0-9_]/g, "");
    return CSV_HEADER_ALIASES[key] || h;
  });

  return lines.slice(1).map((line) => {
    const vals = splitCsvRow(line);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) row[h] = (vals[idx] || "").trim();
    });
    return row;
  });
}

const EMPTY_FORM: Partial<ErpStudent> = {
  admissionNo: "",
  studentName: "",
  birthDate: "",
  grade: "Class 9",
  section: "A",
  rollNo: "",
  stream: "General",
  gender: "Male",
  guardianName: "",
  phone: "",
  email: "",
  address: "",
  status: "Active",
};

export default function ErpStudents() {
  const [, setLocation] = useLocation();
  const [user] = useState<ErpUser | null>(() => getStoredErpUser());

  const [students, setStudents] = useState<ErpStudent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Filters
  const isTeacher = user?.role === "teacher" && Boolean(user.assignedGrade);
  const [myClassOnly, setMyClassOnly] = useState<boolean>(isTeacher);
  const [searchQ, setSearchQ] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>(
    isTeacher && user?.assignedGrade ? user.assignedGrade : "All"
  );
  const [sectionFilter, setSectionFilter] = useState<string>(
    isTeacher && user?.assignedSection ? user.assignedSection : "All"
  );

  // Add/Edit modal state
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingAdmNo, setEditingAdmNo] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<ErpStudent>>(EMPTY_FORM);
  const [savingStudent, setSavingStudent] = useState(false);
  const [modalError, setModalError] = useState("");

  // CSV Import modal state
  const [showCsvModal, setShowCsvModal] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("import") === "1";
  });
  const [csvRows, setCsvRows] = useState<Array<Record<string, string>>>([]);
  const [csvFileName, setCsvFileName] = useState("");
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvResult, setCsvResult] = useState<BulkImportResult | null>(null);
  const [csvError, setCsvError] = useState("");

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/erp/login");
      return;
    }
    if (user.role === "parent") {
      setLocation("/erp");
    }
  }, [user, setLocation]);

  const loadStudents = async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const effectiveGrade =
        myClassOnly && user?.assignedGrade ? user.assignedGrade : gradeFilter;
      const effectiveSection =
        myClassOnly && user?.assignedSection ? user.assignedSection : sectionFilter;
      const list = await fetchErpStudents({
        grade: effectiveGrade,
        section: effectiveSection,
        q: searchQ,
      });
      setStudents(list);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load student directory.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role === "parent") return;
    loadStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gradeFilter, sectionFilter, myClassOnly, searchQ]);

  if (!user || user.role === "parent") {
    return null;
  }

  const openAddModal = () => {
    setEditingAdmNo(null);
    setModalError("");
    setFormData({
      ...EMPTY_FORM,
      grade: user.assignedGrade || (gradeFilter !== "All" ? gradeFilter : "Class 9"),
      section: user.assignedSection || (sectionFilter !== "All" ? sectionFilter : "A"),
    });
    setShowStudentModal(true);
  };

  const openEditModal = (stu: ErpStudent) => {
    setEditingAdmNo(stu.admissionNo);
    setModalError("");
    setFormData({ ...stu });
    setShowStudentModal(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    if (!formData.studentName?.trim() || !formData.birthDate?.trim() || !formData.grade) {
      setModalError("Student Name, Date of Birth, and Grade are required.");
      return;
    }
    setSavingStudent(true);
    try {
      if (editingAdmNo) {
        await updateErpStudent(editingAdmNo, formData);
      } else {
        await createErpStudent(formData);
      }
      setShowStudentModal(false);
      await loadStudents();
    } catch (err: any) {
      setModalError(err.message || "Failed to save student.");
    } finally {
      setSavingStudent(false);
    }
  };

  const handleToggleStatus = async (stu: ErpStudent) => {
    try {
      await deleteErpStudent(stu.admissionNo, false);
      await loadStudents();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update student status.");
    }
  };

  const handleHardDelete = async (stu: ErpStudent) => {
    if (!window.confirm(`Permanently remove ${stu.studentName} (${stu.admissionNo}) from ERP?`)) {
      return;
    }
    try {
      await deleteErpStudent(stu.admissionNo, true);
      await loadStudents();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to remove student.");
    }
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vijayabharathi_erp_sample_students.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setCsvError("");
    setCsvResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const text = await file.text();
    const parsed = parseCsvStudents(text);
    if (parsed.length === 0) {
      setCsvError("No data rows found in CSV. Check that headers match the sample template.");
      setCsvRows([]);
      return;
    }
    setCsvRows(parsed);
  };

  const handleCommitCsv = async () => {
    if (csvRows.length === 0) return;
    setImportingCsv(true);
    setCsvError("");
    try {
      const result = await bulkImportErpStudents(csvRows);
      setCsvResult(result);
      await loadStudents();
    } catch (err: any) {
      setCsvError(err.message || "Bulk CSV import failed.");
    } finally {
      setImportingCsv(false);
    }
  };

  return (
    <ErpLayout user={user}>
      <div className="flex flex-col gap-5">
        {/* Header & Primary Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-slate-900">Student Directory</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Class &amp; section student roster. Edits sync directly to Parent/Student dashboards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCsvRows([]);
                setCsvFileName("");
                setCsvResult(null);
                setCsvError("");
                setShowCsvModal(true);
              }}
              className="border-slate-200 bg-white hover:bg-slate-100 text-slate-800 font-semibold rounded-xl"
            >
              <Upload className="w-4 h-4 mr-2 text-amber-600" />
              Import CSV
            </Button>

            <Button
              type="button"
              onClick={openAddModal}
              className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Add Student
            </Button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          <div className="relative flex-grow">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search Admission No., Student Name, Guardian, or Phone..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-primary rounded-xl text-sm text-slate-900 outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isTeacher && (
              <button
                type="button"
                onClick={() => {
                  const next = !myClassOnly;
                  setMyClassOnly(next);
                  if (next && user.assignedGrade) {
                    setGradeFilter(user.assignedGrade);
                    setSectionFilter(user.assignedSection || "All");
                  } else {
                    setGradeFilter("All");
                    setSectionFilter("All");
                  }
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  myClassOnly
                    ? "bg-primary text-white border-primary"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {myClassOnly
                  ? `My Class (${user.assignedGrade}-${user.assignedSection})`
                  : "Viewing All Classes"}
              </button>
            )}

            <select
              value={gradeFilter}
              disabled={myClassOnly}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none disabled:opacity-60"
            >
              <option value="All">All Classes</option>
              {VALID_CLASSES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              value={sectionFilter}
              disabled={myClassOnly}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none disabled:opacity-60"
            >
              <option value="All">All Sections</option>
              {SECTIONS.map((s) => (
                <option key={s} value={s}>
                  Section {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {errorMsg}
          </div>
        )}

        {/* Roster List */}
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-2.5 text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-sm font-medium">Loading student records...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center text-slate-500">
            <Users className="w-10 h-10 mb-2 text-slate-300" />
            <p className="text-sm font-medium">No students match the selected filters.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Admission No.</th>
                    <th className="py-3.5 px-4">Student &amp; DOB</th>
                    <th className="py-3.5 px-4">Class / Sec</th>
                    <th className="py-3.5 px-4">Roll</th>
                    <th className="py-3.5 px-4">Stream</th>
                    <th className="py-3.5 px-4">Guardian &amp; Phone</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {students.map((stu) => (
                    <tr key={stu.admissionNo} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-semibold text-primary">
                        {stu.admissionNo}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{stu.studentName}</p>
                        <p className="text-xs text-slate-500">DOB: {stu.birthDate}</p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-800 font-medium">
                        {stu.grade} – {stu.section}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{stu.rollNo || "—"}</td>
                      <td className="py-3.5 px-4">
                        {stu.stream === "IIT_FOUNDATION" ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            IIT Foundation
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                            General
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-slate-900">{stu.guardianName || "—"}</p>
                        <p className="text-xs text-slate-500">{stu.phone || "—"}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            stu.status === "Active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {stu.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(stu)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-primary hover:bg-primary/10 transition-colors"
                            title="Edit Student"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {user.role === "principal" && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(stu)}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                                title={stu.status === "Active" ? "Deactivate" : "Activate"}
                              >
                                <Power className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleHardDelete(stu)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Remove Permanently"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden flex flex-col gap-3">
              {students.map((stu) => (
                <div
                  key={stu.admissionNo}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-primary">
                        {stu.admissionNo}
                      </span>
                      <h4 className="font-semibold text-slate-900 text-base">
                        {stu.studentName}
                      </h4>
                      <p className="text-xs text-slate-600">
                        {stu.grade} – Section {stu.section} • Roll #{stu.rollNo || "—"}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        stu.status === "Active"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-600 border border-slate-200"
                      }`}
                    >
                      {stu.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-slate-400 block">DOB</span>
                      <span className="font-medium text-slate-800">{stu.birthDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Guardian</span>
                      <span className="font-medium text-slate-800">
                        {stu.guardianName} ({stu.phone})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(stu)}
                      className="text-xs rounded-lg border-slate-200"
                    >
                      <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit
                    </Button>
                    {user.role === "principal" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(stu)}
                        className="text-xs rounded-lg border-slate-200 text-amber-700"
                      >
                        <Power className="w-3.5 h-3.5 mr-1" />
                        {stu.status === "Active" ? "Deactivate" : "Activate"}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Student Modal (Light Theme) */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-serif text-lg font-bold text-slate-900">
                {editingAdmNo ? `Edit Student (${editingAdmNo})` : "Add New Student"}
              </h3>
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="overflow-y-auto p-6 space-y-4">
              {modalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {modalError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.studentName || ""}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Date of Birth * (used for Parent Login)
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.birthDate || ""}
                    onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Admission No. {editingAdmNo ? "" : "(auto if blank)"}
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingAdmNo)}
                    value={formData.admissionNo || ""}
                    onChange={(e) => setFormData({ ...formData, admissionNo: e.target.value })}
                    placeholder="Auto-generated e.g. VBHS-2617"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 uppercase outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Roll No. (auto if blank)
                  </label>
                  <input
                    type="text"
                    value={formData.rollNo || ""}
                    onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                    placeholder="e.g. 05"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Grade *</label>
                  <select
                    value={formData.grade || "Class 9"}
                    onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  >
                    {VALID_CLASSES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Section *</label>
                  <select
                    value={formData.section || "A"}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  >
                    {SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        Section {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Stream</label>
                  <select
                    value={formData.stream || "General"}
                    onChange={(e) => setFormData({ ...formData, stream: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  >
                    <option value="General">General</option>
                    <option value="IIT_FOUNDATION">IIT Foundation</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Gender</label>
                  <select
                    value={formData.gender || "Male"}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Guardian Name
                  </label>
                  <input
                    type="text"
                    value={formData.guardianName || ""}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone || ""}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Status</label>
                  <select
                    value={formData.status || "Active"}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Address</label>
                  <input
                    type="text"
                    value={formData.address || ""}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowStudentModal(false)}
                  className="rounded-xl border-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingStudent}
                  className="bg-primary hover:bg-primary/90 text-white rounded-xl font-semibold"
                >
                  {savingStudent ? "Saving..." : editingAdmNo ? "Save Changes" : "Create Student"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal (Light Theme) */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  Bulk CSV Student Import
                </h3>
                <p className="text-xs text-slate-500">
                  Columns: studentName, birthDate, grade, section, stream, guardianName, phone, gender, rollNo
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Need the CSV template?</p>
                  <p className="text-[11px] text-slate-500">
                    Includes all required headers and 3 sample rows.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSampleCsv}
                  className="border-slate-200 bg-white text-primary font-semibold rounded-lg"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Download Sample CSV
                </Button>
              </div>

              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center bg-slate-50/50">
                <input
                  id="csvUploadInput"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="csvUploadInput"
                  className="cursor-pointer inline-flex flex-col items-center gap-2"
                >
                  <Upload className="w-7 h-7 text-primary" />
                  <span className="text-sm font-semibold text-slate-800">
                    {csvFileName || "Click to choose a .csv file"}
                  </span>
                  <span className="text-xs text-slate-500">
                    {csvRows.length > 0
                      ? `${csvRows.length} rows parsed and ready to import`
                      : "UTF-8 comma-separated CSV"}
                  </span>
                </label>
              </div>

              {csvError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{csvError}</span>
                </div>
              )}

              {csvResult && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Import Complete</span>
                  </div>
                  <p>
                    Imported: <strong>{csvResult.imported}</strong> • Updated:{" "}
                    <strong>{csvResult.updated}</strong> • Skipped:{" "}
                    <strong>{csvResult.skipped}</strong>
                  </p>
                  {csvResult.errors.length > 0 && (
                    <ul className="list-disc pl-5 text-rose-700 pt-1">
                      {csvResult.errors.slice(0, 5).map((e, i) => (
                        <li key={i}>
                          Row {e.row}: {e.error}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Live 5-Row Preview Table */}
              {csvRows.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-bold text-slate-600">
                    Preview (first {Math.min(5, csvRows.length)} of {csvRows.length} rows)
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-white text-slate-500">
                        <th className="py-2 px-3">Student</th>
                        <th className="py-2 px-3">DOB</th>
                        <th className="py-2 px-3">Grade</th>
                        <th className="py-2 px-3">Sec</th>
                        <th className="py-2 px-3">Stream</th>
                        <th className="py-2 px-3">Guardian</th>
                        <th className="py-2 px-3">Phone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {csvRows.slice(0, 5).map((r, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-medium text-slate-900">{r.studentName}</td>
                          <td className="py-2 px-3 text-slate-600">{r.birthDate || "2013-01-01"}</td>
                          <td className="py-2 px-3 text-slate-600">{r.grade}</td>
                          <td className="py-2 px-3 text-slate-600">{r.section || "A"}</td>
                          <td className="py-2 px-3 text-slate-600">{r.stream || "General"}</td>
                          <td className="py-2 px-3 text-slate-600">{r.guardianName}</td>
                          <td className="py-2 px-3 text-slate-600">{r.phone}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-2.5 bg-slate-50">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCsvModal(false)}
                className="rounded-xl border-slate-200 bg-white"
              >
                Close
              </Button>
              <Button
                type="button"
                disabled={csvRows.length === 0 || importingCsv}
                onClick={handleCommitCsv}
                className="bg-primary hover:bg-primary/90 text-white rounded-xl font-semibold"
              >
                {importingCsv ? "Importing..." : `Upload ${csvRows.length} Student(s)`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ErpLayout>
  );
}
