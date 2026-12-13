import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Award,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Loader2,
  Save,
  Users,
} from "lucide-react";
import { ErpLayout } from "@/components/ErpLayout";
import {
  ProgressCardView,
  getGradeBadgeStyle,
} from "@/components/ProgressCardView";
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
  getSubjectMarksScheme,
  getSubjectsForClassSection,
  isIitEligible,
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

function getSchemeBannerText(
  examName: string,
  subject: string,
  examMax: number,
  internalMax: number,
  totalMax: number,
  hasInternals: boolean
): string {
  const isIit = subject === "IIT";
  if (hasInternals) {
    return `${examName} • Exam: ${examMax} + Internals: ${internalMax} = Total: ${totalMax}`;
  }
  if (isIit) {
    const isFa = examName.toUpperCase().startsWith("FA");
    return isFa
      ? `${examName} • IIT Max Marks: ${totalMax} (No Internals)`
      : `${examName} • IIT Exam: ${totalMax} (No Internals)`;
  }
  return `${examName} • Max Marks: ${totalMax} (No Internals)`;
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

  // Entry state
  const [students, setStudents] = useState<ErpSubjectMarkStudent[]>([]);
  const [alreadyEntered, setAlreadyEntered] = useState<boolean>(false);
  const [enteredByName, setEnteredByName] = useState<string>("");
  const [draftScores, setDraftScores] = useState<
    Record<string, { examStr: string; internalStr: string; absent: boolean }>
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

  const subjectOptions = getSubjectsForClassSection(grade, section);
  const scheme = getSubjectMarksScheme(examName, subject);

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/");
      return;
    }
    if (user.role === "parent") {
      setLocation("/marks-view");
    }
  }, [user, setLocation]);

  // Ensure IIT resets to Telugu if class/section becomes ineligible
  useEffect(() => {
    if (subject === "IIT" && !isIitEligible(grade, section)) {
      setSubject("Telugu");
    }
  }, [grade, section, subject]);

  const handleGradeChange = (newGrade: string) => {
    setGrade(newGrade);
    if (subject === "IIT" && !isIitEligible(newGrade, section)) {
      setSubject("Telugu");
    }
  };

  const handleSectionChange = (newSection: string) => {
    setSection(newSection);
    if (subject === "IIT" && !isIitEligible(grade, newSection)) {
      setSubject("Telugu");
    }
  };

  const loadMarksSheet = useCallback(async () => {
    if (subject === "IIT" && !isIitEligible(grade, section)) {
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      const data = await fetchSubjectMarks(examName, grade, section, subject);
      setStudents(data.students);
      setAlreadyEntered(data.alreadyEntered);
      setEnteredByName(data.enteredByName || "");
      const nextDraft: Record<
        string,
        { examStr: string; internalStr: string; absent: boolean }
      > = {};
      for (const stu of data.students) {
        const examVal = data.hasInternals
          ? stu.examScore !== null && stu.examScore !== undefined
            ? String(stu.examScore)
            : ""
          : stu.score !== null && stu.score !== undefined
            ? String(stu.score)
            : "";
        const intVal = data.hasInternals
          ? stu.internalScore !== null && stu.internalScore !== undefined
            ? String(stu.internalScore)
            : ""
          : "";
        nextDraft[stu.admissionNo] = {
          examStr: examVal,
          internalStr: intVal,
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

  const updateField = (
    admissionNo: string,
    field: "examStr" | "internalStr",
    value: string
  ) => {
    setDraftScores((prev) => {
      const curr = prev[admissionNo] || {
        examStr: "",
        internalStr: "",
        absent: false,
      };
      return {
        ...prev,
        [admissionNo]: {
          ...curr,
          [field]: value,
          absent: false,
        },
      };
    });
  };

  const toggleAbsent = (admissionNo: string) => {
    setDraftScores((prev) => {
      const curr = prev[admissionNo] || {
        examStr: "",
        internalStr: "",
        absent: false,
      };
      const nextAbsent = !curr.absent;
      return {
        ...prev,
        [admissionNo]: {
          examStr: nextAbsent ? "" : curr.examStr,
          internalStr: nextAbsent ? "" : curr.internalStr,
          absent: nextAbsent,
        },
      };
    });
  };

  const handleSaveMarks = async () => {
    const entries: Array<{
      admissionNo: string;
      examScore: number | null;
      internalScore: number | null;
      score: number | null;
      absent: boolean;
    }> = [];

    for (const stu of students) {
      const item = draftScores[stu.admissionNo];
      if (!item) continue;
      if (item.absent) {
        entries.push({
          admissionNo: stu.admissionNo,
          examScore: null,
          internalScore: null,
          score: null,
          absent: true,
        });
        continue;
      }

      if (scheme.hasInternals) {
        const examTrim = item.examStr.trim();
        const intTrim = item.internalStr.trim();
        if (examTrim === "" && intTrim === "") continue;

        const examVal = examTrim === "" ? 0 : Number(examTrim);
        const intVal = intTrim === "" ? 0 : Number(intTrim);
        if (
          Number.isNaN(examVal) ||
          examVal < 0 ||
          examVal > scheme.examMax
        ) {
          toast({
            title: "Invalid Exam Marks",
            description: `${stu.studentName}: Exam marks must be between 0 and ${scheme.examMax}.`,
            variant: "destructive",
          });
          return;
        }
        if (
          Number.isNaN(intVal) ||
          intVal < 0 ||
          intVal > scheme.internalMax
        ) {
          toast({
            title: "Invalid Internal Marks",
            description: `${stu.studentName}: Internals must be between 0 and ${scheme.internalMax}.`,
            variant: "destructive",
          });
          return;
        }
        const total = Math.round((examVal + intVal) * 10) / 10;
        entries.push({
          admissionNo: stu.admissionNo,
          examScore: examVal,
          internalScore: intVal,
          score: total,
          absent: false,
        });
      } else {
        const scoreTrim = item.examStr.trim();
        if (scoreTrim === "") continue;
        const scoreVal = Number(scoreTrim);
        if (
          Number.isNaN(scoreVal) ||
          scoreVal < 0 ||
          scoreVal > scheme.totalMax
        ) {
          toast({
            title: "Invalid Marks Entry",
            description: `${stu.studentName}: marks must be between 0 and ${scheme.totalMax}.`,
            variant: "destructive",
          });
          return;
        }
        entries.push({
          admissionNo: stu.admissionNo,
          examScore: scoreVal,
          internalScore: 0,
          score: scoreVal,
          absent: false,
        });
      }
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

  const schemeBannerText = getSchemeBannerText(
    examName,
    subject,
    scheme.examMax,
    scheme.internalMax,
    scheme.totalMax,
    scheme.hasInternals
  );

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
              onChange={(e) => {
                setExamName(e.target.value);
                setPreviewExam(e.target.value);
              }}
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
              onChange={(e) => handleGradeChange(e.target.value)}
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
              onChange={(e) => handleSectionChange(e.target.value)}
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
          <>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#244B3C]"
              >
                {subjectOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {/* Scheme Info Banner */}
            <div className="bg-[#FDF6EC] border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-2 text-xs font-bold text-[#244B3C]">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{schemeBannerText}</span>
            </div>
          </>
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
                  examStr: "",
                  internalStr: "",
                  absent: false,
                };

                const hasAnyInput = scheme.hasInternals
                  ? draft.examStr.trim() !== "" || draft.internalStr.trim() !== ""
                  : draft.examStr.trim() !== "";

                const examVal =
                  draft.examStr.trim() !== "" ? Number(draft.examStr) : 0;
                const intVal =
                  scheme.hasInternals && draft.internalStr.trim() !== ""
                    ? Number(draft.internalStr)
                    : 0;
                const totalScore =
                  !draft.absent &&
                  hasAnyInput &&
                  !Number.isNaN(examVal) &&
                  !Number.isNaN(intVal)
                    ? Math.round((examVal + intVal) * 10) / 10
                    : null;

                const pct =
                  totalScore !== null && scheme.totalMax > 0
                    ? Math.round((totalScore / scheme.totalMax) * 1000) / 10
                    : null;

                const liveGrade = draft.absent
                  ? "AB"
                  : pct !== null
                    ? calculateLeapGrade(pct)
                    : "—";

                return (
                  <div
                    key={stu.admissionNo}
                    className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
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
                        {!scheme.hasInternals && (
                          <input
                            type="number"
                            min={0}
                            max={scheme.totalMax}
                            step="any"
                            disabled={draft.absent}
                            value={draft.absent ? "" : draft.examStr}
                            onChange={(e) =>
                              updateField(
                                stu.admissionNo,
                                "examStr",
                                e.target.value
                              )
                            }
                            placeholder={
                              draft.absent ? "AB" : `/ ${scheme.totalMax}`
                            }
                            className={`w-16 h-10 px-2 rounded-xl border text-center text-sm font-bold outline-none ${
                              draft.absent
                                ? "bg-slate-100 border-slate-200 text-slate-400"
                                : "bg-[#F8FAFC] border-slate-300 text-slate-900 focus:border-[#244B3C]"
                            }`}
                          />
                        )}

                        {pct !== null && !draft.absent && (
                          <span className="text-[11px] font-bold text-slate-600 px-1">
                            {pct}%
                          </span>
                        )}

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

                    {scheme.hasInternals && (
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 items-end">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                            Exam (/{scheme.examMax})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={scheme.examMax}
                            step="any"
                            disabled={draft.absent}
                            value={draft.absent ? "" : draft.examStr}
                            onChange={(e) =>
                              updateField(
                                stu.admissionNo,
                                "examStr",
                                e.target.value
                              )
                            }
                            placeholder={draft.absent ? "AB" : `0-${scheme.examMax}`}
                            className={`w-full h-10 px-2.5 rounded-xl border text-center text-sm font-bold outline-none ${
                              draft.absent
                                ? "bg-slate-100 border-slate-200 text-slate-400"
                                : "bg-[#F8FAFC] border-slate-300 text-slate-900 focus:border-[#244B3C]"
                            }`}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                            Internals (/{scheme.internalMax})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={scheme.internalMax}
                            step="any"
                            disabled={draft.absent}
                            value={draft.absent ? "" : draft.internalStr}
                            onChange={(e) =>
                              updateField(
                                stu.admissionNo,
                                "internalStr",
                                e.target.value
                              )
                            }
                            placeholder={
                              draft.absent ? "AB" : `0-${scheme.internalMax}`
                            }
                            className={`w-full h-10 px-2.5 rounded-xl border text-center text-sm font-bold outline-none ${
                              draft.absent
                                ? "bg-slate-100 border-slate-200 text-slate-400"
                                : "bg-[#F8FAFC] border-slate-300 text-slate-900 focus:border-[#244B3C]"
                            }`}
                          />
                        </div>
                        <div className="h-10 rounded-xl bg-[#FDF6EC] border border-amber-200 flex flex-col items-center justify-center">
                          <span className="text-[9px] font-bold uppercase text-slate-500 leading-none">
                            Total
                          </span>
                          <span className="text-xs font-extrabold text-[#244B3C] mt-0.5">
                            {draft.absent
                              ? "AB"
                              : totalScore !== null
                                ? `${totalScore}/${scheme.totalMax}`
                                : `—/${scheme.totalMax}`}
                          </span>
                        </div>
                      </div>
                    )}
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
                <ProgressCardView
                  student={progressData.student}
                  examCard={activeExamCard}
                  compactHeaderActionOnly
                  onExportMessage={(msg) => toast({ title: msg })}
                />
              )}
            </>
          )}
        </div>
      )}
    </ErpLayout>
  );
}
