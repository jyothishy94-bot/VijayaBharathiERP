import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Award,
  Download,
  Loader2,
  Printer,
  RefreshCw,
} from "lucide-react";
import schoolLogo from "@assets/VBHS_IX-_D_2025-26_20260520_111509_1779255931201.jpg";
import { ErpLayout } from "@/components/ErpLayout";
import {
  ErpProgressExamCard,
  ErpStudentProgressResponse,
  ErpUser,
  fetchStudentProgressCard,
  getStoredErpToken,
  getStoredErpUser,
} from "@/lib/erpApi";

const ALL_EXAMS = ["FA-1", "FA-2", "SA-1", "FA-3", "FA-4", "SA-2"];

function getGradeBadgeStyle(grade: string): string {
  if (grade === "AB") return "bg-amber-100 text-amber-800 border-amber-300";
  if (grade === "E") return "bg-rose-100 text-rose-800 border-rose-300";
  if (grade === "A1" || grade === "A2")
    return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (grade === "B1" || grade === "B2")
    return "bg-sky-100 text-sky-800 border-sky-300";
  if (grade === "C1" || grade === "C2" || grade === "D")
    return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-slate-100 text-slate-600 border-slate-200";
}

export default function ErpStudentMarks() {
  const [, setLocation] = useLocation();
  const [user] = useState<ErpUser | null>(() => getStoredErpUser());

  const [progressData, setProgressData] =
    useState<ErpStudentProgressResponse | null>(null);
  const [selectedExam, setSelectedExam] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/");
      return;
    }
    if (user.role !== "parent" || !user.admissionNo) {
      setLocation("/marks");
    }
  }, [user, setLocation]);

  const loadProgress = useCallback(async () => {
    if (!user?.admissionNo) return;
    setIsLoading(true);
    setErrorMsg("");
    try {
      const data = await fetchStudentProgressCard(user.admissionNo);
      setProgressData(data);
      if (data.selectedExam) {
        setSelectedExam(data.selectedExam);
      } else if (data.availableExams.length > 0) {
        setSelectedExam(data.availableExams[0]);
      } else {
        setSelectedExam("FA-1");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load marks progress."
      );
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  if (!user || user.role !== "parent") return null;

  const publishedSet = new Set(progressData?.availableExams || []);
  const activeCard: ErpProgressExamCard | undefined =
    progressData?.exams.find((e) => e.examName === selectedExam) || undefined;

  const handleDownloadSummary = () => {
    if (!progressData || !activeCard) return;
    const lines = [
      "==================================================",
      "   VIJAYA BHARATHI ENGLISH MEDIUM HIGH SCHOOL",
      "           Madanapalle, Andhra Pradesh",
      "             STUDENT PROGRESS CARD",
      "==================================================",
      `Student Name  : ${progressData.student.studentName}`,
      `Admission No. : ${progressData.student.admissionNo}`,
      `Class & Sec   : ${progressData.student.grade} - Section ${progressData.student.section}`,
      `Roll No.      : ${progressData.student.rollNo || "—"}`,
      `Examination   : ${activeCard.examName}`,
      "--------------------------------------------------",
      "Subject                  Score    Max      %   Grade",
      ...activeCard.subjects.map((s) => {
        const sc = s.absent ? "AB" : String(s.score ?? "");
        const pct = s.absent ? "-" : `${s.percentage}%`;
        return `${s.subject.padEnd(24)} ${sc.padStart(5)}  ${String(s.maxMarks).padStart(5)}  ${pct.padStart(5)}   ${s.grade}`;
      }),
      "--------------------------------------------------",
      `Total Marks   : ${activeCard.totalObtained} / ${activeCard.totalMax}`,
      `Percentage    : ${activeCard.percentage}%`,
      `Overall Grade : ${activeCard.overallGrade}`,
      `Result Status : ${activeCard.resultStatus}`,
      "==================================================",
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${progressData.student.admissionNo}_${activeCard.examName}_ProgressCard.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <ErpLayout user={user} title="Progress Card" showBack>
      {/* Exam Selector Pills */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm space-y-2.5 print:hidden">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Select Examination
          </span>
          <button
            type="button"
            onClick={loadProgress}
            disabled={isLoading}
            className="w-8 h-8 rounded-full bg-[#FDF6EC] border border-amber-200 text-[#244B3C] flex items-center justify-center"
            aria-label="Refresh marks"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_EXAMS.map((ex) => {
            const isPublished = publishedSet.has(ex);
            const isActive = selectedExam === ex;
            return (
              <button
                key={ex}
                type="button"
                onClick={() => setSelectedExam(ex)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
                  isActive
                    ? "bg-[#244B3C] border-[#244B3C] text-white shadow-sm"
                    : isPublished
                      ? "bg-[#F0FDF4] border-emerald-300 text-emerald-800"
                      : "bg-slate-50 border-slate-200 text-slate-500"
                }`}
              >
                <span>{ex}</span>
                {isPublished && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? "bg-amber-300" : "bg-emerald-600"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-2 text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#244B3C]" />
          <span className="text-xs font-medium">Loading progress card...</span>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 font-medium">
          {errorMsg}
        </div>
      ) : !activeCard ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2.5">
          <Award className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-serif font-bold text-base text-slate-900">
            No Published Marks for {selectedExam || "Selected Exam"}
          </h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            {publishedSet.size > 0
              ? `Marks are available for: ${Array.from(publishedSet).join(", ")}. Tap one of those exam pills above.`
              : "Your official Progress Card will appear here as soon as subject teachers publish exam marks."}
          </p>
        </div>
      ) : (
        /* Official LEAP-Style Progress Card */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Card School Crest & Student Header */}
          <div className="bg-[#FDF6EC] px-4 py-4 border-b-2 border-[#244B3C]/20 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={schoolLogo}
                alt="VBHS Crest"
                className="w-12 h-12 rounded-full object-cover border-2 border-[#244B3C] shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-serif font-bold text-sm sm:text-base text-[#244B3C] leading-tight">
                  Vijaya Bharathi English Medium High School
                </h2>
                <p className="text-[11px] text-slate-600 font-medium">
                  Madanapalle • Official Student Progress Card
                </p>
              </div>
            </div>

            <div className="bg-white border border-amber-200/80 rounded-xl p-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-semibold">
                  Student Name
                </p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {progressData?.student.studentName}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-500 uppercase font-semibold">
                  Admission No.
                </p>
                <p className="font-mono font-bold text-[#244B3C] mt-0.5">
                  {progressData?.student.admissionNo}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-semibold">
                  Class &amp; Section
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {progressData?.student.grade} – Section{" "}
                  {progressData?.student.section}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-500 uppercase font-semibold">
                  Examination
                </p>
                <p className="font-extrabold text-[#244B3C] mt-0.5">
                  {activeCard.examName}
                </p>
              </div>
            </div>
          </div>

          {/* Subject-Wise Marks Table */}
          <div className="p-4 space-y-4">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#244B3C] text-white text-[11px] uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Subject</th>
                    <th className="py-2.5 px-2 text-right">Score</th>
                    <th className="py-2.5 px-2 text-right">Max</th>
                    <th className="py-2.5 px-2 text-right">%</th>
                    <th className="py-2.5 px-3 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeCard.subjects.map((row) => (
                    <tr key={row.subject} className="bg-white">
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
                          className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-bold ${getGradeBadgeStyle(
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

            {/* Overall Result Summary Footer */}
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
              <div>
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Total
                </p>
                <p className="font-extrabold text-slate-900 mt-0.5">
                  {activeCard.totalObtained} / {activeCard.totalMax}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Percentage
                </p>
                <p className="font-extrabold text-[#244B3C] mt-0.5">
                  {activeCard.percentage}%
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Overall Grade
                </p>
                <p className="font-extrabold text-[#244B3C] mt-0.5">
                  {activeCard.overallGrade}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Result Status
                </p>
                <span
                  className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    activeCard.resultStatus === "PASS"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {activeCard.resultStatus}
                </span>
              </div>
            </div>

            {/* Print / Download Controls */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#244B3C] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Print Progress Card</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSummary}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#FDF6EC] border border-amber-300 text-[#244B3C] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-amber-50"
              >
                <Download className="w-4 h-4" />
                <span>Download Summary</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ErpLayout>
  );
}
