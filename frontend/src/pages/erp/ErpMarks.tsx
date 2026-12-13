import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Award,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Printer,
  Save,
  Users,
} from "lucide-react";
import schoolLogo from "@assets/VBHS_IX-_D_2025-26_20260520_111509_1779255931201.jpg";
import { ErpLayout } from "@/components/ErpLayout";
import { useToast } from "@/hooks/use-toast";
import {
  ErpProgressExamCard,
  ErpStudentProgressResponse,
  ErpSubjectMarkStudent,
  ErpUser,
  fetchStudentProgressCard,
  fetchSubjectMarks,
  getStoredErpToken,
  getStoredErpUser,
  saveSubjectMarks,
} from "@/lib/erpApi";

const EXAM_OPTIONS = ["FA-1", "FA-2", "SA-1", "FA-3", "FA-4", "SA-2"];
const CLASS_OPTIONS = [
  "LKG",
  "UKG",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
];
const SECTION_OPTIONS = ["A", "B", "C", "D"];
const SUBJECT_OPTIONS = [
  "Telugu",
  "Hindi",
  "English",
  "Mathematics",
  "General Science",
  "Social Studies",
  "Computers / IIT",
];

function calculateLeapGrade(percentage: number): string {
  if (percentage >= 91) return "A1";
  if (percentage >= 81) return "A2";
  if (percentage >= 71) return "B1";
  if (percentage >= 61) return "B2";
  if (percentage >= 51) return "C1";
  if (percentage >= 41) return "C2";
  if (percentage >= 35) return "D";
  return "E";
}

function defaultMaxForExam(exam: string): number {
  return exam.toUpperCase().startsWith("FA") ? 20 : 100;
}

function getGradeBadgeStyle(grade: string): string {
  if (grade === "AB") return "bg-amber-100 text-amber-800 border-amber-300";
  if (grade === "E") return "bg-rose-100 text-rose-800 border-rose-300";
  if (grade === "A1" || grade === "A2")
    return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (grade === "B1" || grade === "B2")
    return "bg-sky-100 text-sky-800 border-sky-300";
  if (grade === "C1" || grade === "C2" || grade === "D")
    return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-slate-100 text-slate-500 border-slate-200";
}

export default function ErpMarks() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [user] = useState<ErpUser | null>(() => getStoredErpUser());

  const [activeTab, setActiveTab] = useState<"entry" | "preview">("entry");

  const [examName, setExamName] = useState<string>("FA-1");
  const [grade, setGrade] = useState<string>(
    () => user?.assignedGrade || "Class 9"
  );
  const [section, setSection] = useState<string>(
    () => user?.assignedSection || "A"
  );
  const [subject, setSubject] = useState<string>("Mathematics");
  const [maxMarks, setMaxMarks] = useState<string>("20");

  // Entry state
  const [students, setStudents] = useState<ErpSubjectMarkStudent[]>([]);
  const [alreadyEntered, setAlreadyEntered] = useState<boolean>(false);
  const [enteredByName, setEnteredByName] = useState<string>("");
  const [draftScores, setDraftScores] = useState<
    Record<string, { scoreStr: string; absent: boolean }>
  >({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Preview tab state
  const [selectedStudentAdm, setSelectedStudentAdm] = useState<string>("");
  const [progressData, setProgressData] =
    useState<ErpStudentProgressResponse | null>(null);
  const [previewExam, setPreviewExam] = useState<string>("FA-1");
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/");
      return;
    }
    if (user.role === "parent") {
      setLocation("/marks-view");
    }
  }, [user, setLocation]);

  const handleExamChange = (newExam: string) => {
    setExamName(newExam);
    setMaxMarks(String(defaultMaxForExam(newExam)));
    setPreviewExam(newExam);
  };

  const loadMarksSheet = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const data = await fetchSubjectMarks(examName, grade, section, subject);
      setStudents(data.students);
      setAlreadyEntered(data.alreadyEntered);
      setEnteredByName(data.enteredByName || "");
      if (data.alreadyEntered && data.maxMarks > 0) {
        setMaxMarks(String(data.maxMarks));
      } else {
        setMaxMarks(String(defaultMaxForExam(examName)));
      }
      const nextDraft: Record<string, { scoreStr: string; absent: boolean }> =
        {};
      for (const stu of data.students) {
        nextDraft[stu.admissionNo] = {
          scoreStr:
            stu.score !== null && stu.score !== undefined
              ? String(stu.score)
              : "",
          absent: Boolean(stu.absent),
        };
      }
      setDraftScores(nextDraft);
      if (data.students.length > 0) {
        setSelectedStudentAdm((prev) =>
          prev && data.students.some((s) => s.admissionNo === prev)
            ? prev
            : data.students[0].admissionNo
        );
      } else {
        setSelectedStudentAdm("");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load subject marks."
      );
    } finally {
      setIsLoading(false);
    }
  }, [examName, grade, section, subject]);

  useEffect(() => {
    if (user && user.role !== "parent") {
      loadMarksSheet();
    }
  }, [user, loadMarksSheet]);

  const loadPreviewCard = useCallback(async () => {
    if (!selectedStudentAdm) {
      setProgressData(null);
      return;
    }
    setIsLoadingPreview(true);
    try {
      const data = await fetchStudentProgressCard(selectedStudentAdm);
      setProgressData(data);
      if (data.selectedExam) {
        setPreviewExam(data.selectedExam);
      }
    } catch (err) {
      toast({
        title: "Preview Failed",
        description:
          err instanceof Error
            ? err.message
            : "Could not load student progress card.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPreview(false);
    }
  }, [selectedStudentAdm, toast]);

  useEffect(() => {
    if (activeTab === "preview" && selectedStudentAdm) {
      loadPreviewCard();
    }
  }, [activeTab, selectedStudentAdm, loadPreviewCard]);

  if (!user || user.role === "parent") return null;

  const maxMarksNum = Number(maxMarks) || 0;

  const updateScore = (admissionNo: string, value: string) => {
    setDraftScores((prev) => ({
      ...prev,
      [admissionNo]: {
        scoreStr: value,
        absent: false,
      },
    }));
  };

  const toggleAbsent = (admissionNo: string) => {
    setDraftScores((prev) => {
      const curr = prev[admissionNo] || { scoreStr: "", absent: false };
      return {
        ...prev,
        [admissionNo]: {
          scoreStr: !curr.absent ? "" : curr.scoreStr,
          absent: !curr.absent,
        },
      };
    });
  };

  const handleSaveMarks = async () => {
    if (maxMarksNum <= 0) {
      toast({
        title: "Invalid Max Marks",
        description: "Max marks must be greater than 0.",
        variant: "destructive",
      });
      return;
    }

    const entries: Array<{
      admissionNo: string;
      score: number | null;
      absent: boolean;
    }> = [];

    for (const stu of students) {
      const item = draftScores[stu.admissionNo];
      if (!item) continue;
      if (item.absent) {
        entries.push({
          admissionNo: stu.admissionNo,
          score: null,
          absent: true,
        });
        continue;
      }
      const trimmed = item.scoreStr.trim();
      if (trimmed === "") continue;
      const numericScore = Number(trimmed);
      if (
        Number.isNaN(numericScore) ||
        numericScore < 0 ||
        numericScore > maxMarksNum
      ) {
        toast({
          title: "Invalid Marks Entry",
          description: `${stu.studentName}: marks must be between 0 and ${maxMarksNum}.`,
          variant: "destructive",
        });
        return;
      }
      entries.push({
        admissionNo: stu.admissionNo,
        score: numericScore,
        absent: false,
      });
    }

    if (entries.length === 0) {
      toast({
        title: "Nothing to Save",
        description: "Enter marks or mark AB for at least one student.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveSubjectMarks({
        examName,
        grade,
        section,
        subject,
        maxMarks: maxMarksNum,
        entries,
      });
      toast({
        title: "Subject Marks Saved",
        description: `${subject} (${examName}) saved for ${res.savedCount} student(s).`,
      });
      await loadMarksSheet();
    } catch (err) {
      toast({
        title: "Save Failed",
        description:
          err instanceof Error ? err.message : "Could not save subject marks.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const activeExamCard: ErpProgressExamCard | undefined =
    progressData?.exams.find((e) => e.examName === previewExam) ||
    progressData?.exams[0];

  return (
    <ErpLayout user={user} title="LEAP Marks Entry" showBack>
      {/* Top 2-Tab Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-1.5 grid grid-cols-2 gap-1.5 shadow-sm print:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("entry")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "entry"
              ? "bg-[#244B3C] text-white shadow-sm"
              : "text-slate-700 hover:bg-slate-50"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Enter Subject Marks</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "preview"
              ? "bg-[#244B3C] text-white shadow-sm"
              : "text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Progress Card Preview</span>
        </button>
      </div>

      {/* Selector Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm space-y-2.5 print:hidden">
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Exam
            </label>
            <select
              value={examName}
              onChange={(e) => handleExamChange(e.target.value)}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#244B3C]"
            >
              {EXAM_OPTIONS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Class
            </label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#244B3C]"
            >
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Section
            </label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#244B3C]"
            >
              {SECTION_OPTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  Sec {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {activeTab === "entry" && (
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#244B3C]"
              >
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Max Marks
              </label>
              <input
                type="number"
                min={1}
                step="any"
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-center outline-none focus:border-[#244B3C]"
              />
            </div>
          </div>
        )}
      </div>

      {activeTab === "entry" ? (
        isLoading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-2 text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-[#244B3C]" />
            <span className="text-xs font-medium">Loading marks sheet...</span>
          </div>
        ) : errorMsg ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 font-medium">
            {errorMsg}
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <div>
              <p className="text-sm font-bold text-slate-900">
                No Active Students in {grade} – Section {section}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Add students in Student Directory first to enter exam marks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLocation("/students")}
              className="px-4 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-bold"
            >
              Open Student Directory
            </button>
          </div>
        ) : (
          <>
            {/* Status Pill Strip */}
            <div className="flex items-center justify-between px-1">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  alreadyEntered
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-[#FDF6EC] border-amber-200 text-amber-800"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {alreadyEntered
                  ? `Saved by ${enteredByName || "Staff"}`
                  : "New Entry"}
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {students.length} Student{students.length === 1 ? "" : "s"}
              </span>
            </div>

            {/* Marks Roster Cards */}
            <div className="space-y-2.5 pb-24">
              {students.map((stu) => {
                const draft = draftScores[stu.admissionNo] || {
                  scoreStr: "",
                  absent: false,
                };
                const numericScore =
                  !draft.absent && draft.scoreStr.trim() !== ""
                    ? Number(draft.scoreStr)
                    : null;
                const liveGrade = draft.absent
                  ? "AB"
                  : numericScore !== null &&
                      !Number.isNaN(numericScore) &&
                      maxMarksNum > 0
                    ? calculateLeapGrade((numericScore / maxMarksNum) * 100)
                    : "—";

                return (
                  <div
                    key={stu.admissionNo}
                    className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#F5F7DC] text-[#244B3C] font-mono text-[11px] font-bold shrink-0">
                          #{stu.rollNo || "—"}
                        </span>
                        <p className="font-bold text-sm text-slate-900 truncate">
                          {stu.studentName}
                        </p>
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {stu.admissionNo}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={maxMarksNum || undefined}
                        step="any"
                        disabled={draft.absent}
                        value={draft.absent ? "" : draft.scoreStr}
                        onChange={(e) =>
                          updateScore(stu.admissionNo, e.target.value)
                        }
                        placeholder={draft.absent ? "AB" : `/ ${maxMarks}`}
                        className={`w-16 h-10 px-2 rounded-xl border text-center text-sm font-bold outline-none ${
                          draft.absent
                            ? "bg-slate-100 border-slate-200 text-slate-400"
                            : "bg-[#F8FAFC] border-slate-300 text-slate-900 focus:border-[#244B3C]"
                        }`}
                      />

                      <span
                        className={`w-9 h-10 rounded-xl border flex items-center justify-center text-xs font-extrabold ${getGradeBadgeStyle(
                          liveGrade
                        )}`}
                      >
                        {liveGrade}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleAbsent(stu.admissionNo)}
                        className={`h-10 px-2.5 rounded-xl border text-xs font-extrabold transition-colors ${
                          draft.absent
                            ? "bg-rose-600 border-rose-600 text-white"
                            : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-rose-50"
                        }`}
                      >
                        AB
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sticky Save Button */}
            <div className="fixed bottom-16 left-0 right-0 px-4 pointer-events-none">
              <div className="max-w-3xl mx-auto pointer-events-auto">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveMarks}
                  className="w-full py-3.5 rounded-2xl bg-[#244B3C] hover:opacity-95 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Subject Marks...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>
                        Save Subject Marks ({examName} • {subject})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )
      ) : (
        /* Tab 2: Student Progress Card Preview */
        <div className="space-y-3 pb-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm space-y-2.5 print:hidden">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Select Student ({grade} – Section {section})
            </label>
            {students.length === 0 ? (
              <p className="text-xs text-slate-500">
                No active students in {grade} – Section {section}.
              </p>
            ) : (
              <select
                value={selectedStudentAdm}
                onChange={(e) => setSelectedStudentAdm(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#244B3C]"
              >
                {students.map((stu) => (
                  <option key={stu.admissionNo} value={stu.admissionNo}>
                    #{stu.rollNo || "—"} • {stu.studentName} ({stu.admissionNo})
                  </option>
                ))}
              </select>
            )}
          </div>

          {isLoadingPreview ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-2 text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin text-[#244B3C]" />
              <span className="text-xs font-medium">
                Building student progress card...
              </span>
            </div>
          ) : !progressData || progressData.exams.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-900">
                No Marks Entered Yet
              </p>
              <p className="text-xs text-slate-500">
                Enter subject marks in Tab 1 for this student to preview their Progress Card.
              </p>
            </div>
          ) : (
            <>
              {/* Published Exam Switcher Pills */}
              <div className="flex flex-wrap gap-1.5 print:hidden">
                {progressData.availableExams.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setPreviewExam(ex)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      activeExamCard?.examName === ex
                        ? "bg-[#244B3C] border-[#244B3C] text-white"
                        : "bg-white border-slate-200 text-slate-700"
                    }`}
                  >
                    {ex}
                  </button>
                ))}
              </div>

              {activeExamCard && (
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="bg-[#FDF6EC] px-4 py-3.5 border-b border-amber-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={schoolLogo}
                        alt="VBHS Crest"
                        className="w-10 h-10 rounded-full object-cover border-2 border-[#244B3C] shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-serif font-bold text-sm text-[#244B3C] truncate">
                          Vijaya Bharathi English Medium High School
                        </h3>
                        <p className="text-[11px] text-slate-600">
                          {progressData.student.studentName} ({progressData.student.admissionNo}) • {progressData.student.grade}-{progressData.student.section}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="p-2 rounded-xl bg-white border border-amber-300 text-[#244B3C] print:hidden shrink-0"
                      aria-label="Print Progress Card"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Examination: {activeExamCard.examName}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          activeExamCard.resultStatus === "PASS"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {activeExamCard.resultStatus}
                      </span>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[11px] text-slate-600 uppercase">
                          <tr>
                            <th className="py-2 px-3">Subject</th>
                            <th className="py-2 px-2 text-right">Score</th>
                            <th className="py-2 px-2 text-right">Max</th>
                            <th className="py-2 px-2 text-right">%</th>
                            <th className="py-2 px-3 text-center">Grade</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeExamCard.subjects.map((row) => (
                            <tr key={row.subject}>
                              <td className="py-2.5 px-3 font-semibold text-slate-900">
                                {row.subject}
                              </td>
                              <td className="py-2.5 px-2 text-right font-bold text-slate-900">
                                {row.absent ? "AB" : row.score}
                              </td>
                              <td className="py-2.5 px-2 text-right text-slate-500">
                                {row.maxMarks}
                              </td>
                              <td className="py-2.5 px-2 text-right text-slate-700">
                                {row.absent ? "—" : `${row.percentage}%`}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${getGradeBadgeStyle(
                                    row.grade
                                  )}`}
                                >
                                  {row.grade}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 grid grid-cols-3 gap-2 text-center text-xs">
                      <div>
                        <p className="text-[10px] text-slate-500 font-semibold">
                          Total Marks
                        </p>
                        <p className="font-extrabold text-slate-900 mt-0.5">
                          {activeExamCard.totalObtained} / {activeExamCard.totalMax}
                        </p>
                      </div>
                      <div className="border-x border-slate-200">
                        <p className="text-[10px] text-slate-500 font-semibold">
                          Percentage
                        </p>
                        <p className="font-extrabold text-[#244B3C] mt-0.5">
                          {activeExamCard.percentage}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 font-semibold">
                          Overall Grade
                        </p>
                        <p className="font-extrabold text-[#244B3C] mt-0.5">
                          {activeExamCard.overallGrade}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </ErpLayout>
  );
}
