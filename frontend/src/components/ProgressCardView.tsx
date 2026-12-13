import React from "react";
import { Download, Printer } from "lucide-react";
import schoolLogo from "@assets/VBHS_IX-_D_2025-26_20260520_111509_1779255931201.jpg";
import {
  ErpProgressExamCard,
  ErpStudentProgressResponse,
} from "@/lib/erpApi";
import {
  downloadFormattedDocument,
  escapeHtml,
  printFormattedDocument,
} from "@/lib/exportDoc";

export function getGradeBadgeStyle(grade: string): string {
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

function isSummativeExamCard(examCard: ErpProgressExamCard): boolean {
  return (
    examCard.examName.trim().toUpperCase().startsWith("SA") ||
    examCard.subjects.some((row) => row.hasInternals)
  );
}

export function buildProgressCardExport(
  student: ErpStudentProgressResponse["student"],
  examCard: ErpProgressExamCard
) {
  const isSa = isSummativeExamCard(examCard);
  const title = `Progress Card — ${examCard.examName} (${student.studentName})`;
  const filename = `${student.admissionNo}_${examCard.examName}_ProgressCard`;

  const rowsHtml = examCard.subjects
    .map((row) => {
      if (isSa) {
        const examTxt = row.absent ? "AB" : String(row.examScore ?? row.score ?? "—");
        const intTxt = row.hasInternals
          ? row.absent
            ? "AB"
            : String(row.internalScore ?? 0)
          : "—";
        const totalTxt = row.absent ? "AB" : `${row.score ?? "—"} / ${row.maxMarks}`;
        return `<tr>
          <td><strong>${escapeHtml(row.subject)}</strong></td>
          <td style="text-align:right">${escapeHtml(examTxt)} <span style="color:#64748b;font-size:11px">/ ${row.examMax}</span></td>
          <td style="text-align:right">${escapeHtml(intTxt)}${row.hasInternals ? ` <span style="color:#64748b;font-size:11px">/ ${row.internalMax}</span>` : ""}</td>
          <td style="text-align:right"><strong>${escapeHtml(totalTxt)}</strong></td>
          <td style="text-align:right">${row.absent ? "—" : `${row.percentage}%`}</td>
          <td style="text-align:center"><strong>${escapeHtml(row.grade)}</strong></td>
        </tr>`;
      }
      const scoreTxt = row.absent ? "AB" : String(row.score ?? "—");
      return `<tr>
        <td><strong>${escapeHtml(row.subject)}</strong></td>
        <td style="text-align:right"><strong>${escapeHtml(scoreTxt)}</strong></td>
        <td style="text-align:right">${row.maxMarks}</td>
        <td style="text-align:right">${row.absent ? "—" : `${row.percentage}%`}</td>
        <td style="text-align:center"><strong>${escapeHtml(row.grade)}</strong></td>
      </tr>`;
    })
    .join("");

  const theadHtml = isSa
    ? `<tr>
        <th>Subject</th>
        <th style="text-align:right">Exam</th>
        <th style="text-align:right">Int.</th>
        <th style="text-align:right">Total</th>
        <th style="text-align:right">%</th>
        <th style="text-align:center">Grade</th>
      </tr>`
    : `<tr>
        <th>Subject</th>
        <th style="text-align:right">Score</th>
        <th style="text-align:right">Max</th>
        <th style="text-align:right">%</th>
        <th style="text-align:center">Grade</th>
      </tr>`;

  const htmlBody = `
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;background:#FDF6EC;border:1px solid #fde68a;border-radius:10px;padding:12px;font-size:13px;">
      <div><strong>Student:</strong> ${escapeHtml(student.studentName)}<br/><strong>Class:</strong> ${escapeHtml(student.grade)} - Section ${escapeHtml(student.section)}</div>
      <div style="text-align:right"><strong>Admission No:</strong> ${escapeHtml(student.admissionNo)}<br/><strong>Examination:</strong> ${escapeHtml(examCard.examName)}</div>
    </div>
    <table>
      <thead>${theadHtml}</thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="summary-grid">
      <div class="summary-box"><div class="summary-label">Total</div><div class="summary-value">${examCard.totalObtained} / ${examCard.totalMax}</div></div>
      <div class="summary-box"><div class="summary-label">Percentage</div><div class="summary-value">${examCard.percentage}%</div></div>
      <div class="summary-box"><div class="summary-label">Overall Grade</div><div class="summary-value">${escapeHtml(examCard.overallGrade)}</div></div>
      <div class="summary-box"><div class="summary-label">Result</div><div class="summary-value">${escapeHtml(examCard.resultStatus)}</div></div>
    </div>
  `;

  const plainLines = [
    "==================================================",
    "   VIJAYA BHARATHI ENGLISH MEDIUM HIGH SCHOOL",
    "           Madanapalle, Andhra Pradesh",
    "             STUDENT PROGRESS CARD",
    "==================================================",
    `Student Name  : ${student.studentName}`,
    `Admission No. : ${student.admissionNo}`,
    `Class & Sec   : ${student.grade} - Section ${student.section}`,
    `Roll No.      : ${student.rollNo || "—"}`,
    `Examination   : ${examCard.examName}`,
    "--------------------------------------------------",
    ...(isSa
      ? [
          "Subject              Exam     Int.   Total      %  Grade",
          ...examCard.subjects.map((s) => {
            const ex = s.absent ? "AB" : `${s.examScore ?? s.score ?? 0}/${s.examMax}`;
            const it = s.hasInternals
              ? s.absent
                ? "AB"
                : `${s.internalScore ?? 0}/${s.internalMax}`
              : "—";
            const tot = s.absent ? "AB" : `${s.score ?? 0}/${s.maxMarks}`;
            const pct = s.absent ? "-" : `${s.percentage}%`;
            return `${s.subject.padEnd(18)} ${ex.padStart(6)}  ${it.padStart(5)}  ${tot.padStart(7)}  ${pct.padStart(5)}  ${s.grade}`;
          }),
        ]
      : [
          "Subject                  Score    Max      %   Grade",
          ...examCard.subjects.map((s) => {
            const sc = s.absent ? "AB" : String(s.score ?? "");
            const pct = s.absent ? "-" : `${s.percentage}%`;
            return `${s.subject.padEnd(24)} ${sc.padStart(5)}  ${String(s.maxMarks).padStart(5)}  ${pct.padStart(5)}   ${s.grade}`;
          }),
        ]),
    "--------------------------------------------------",
    `Total Marks   : ${examCard.totalObtained} / ${examCard.totalMax}`,
    `Percentage    : ${examCard.percentage}%`,
    `Overall Grade : ${examCard.overallGrade}`,
    `Result Status : ${examCard.resultStatus}`,
    "==================================================",
  ];

  return {
    filename,
    title,
    htmlBody,
    plainText: plainLines.join("\n"),
  };
}

interface ProgressCardViewProps {
  student: ErpStudentProgressResponse["student"];
  examCard: ErpProgressExamCard;
  compactHeaderActionOnly?: boolean;
  onExportMessage?: (msg: string) => void;
}

export function ProgressCardView({
  student,
  examCard,
  compactHeaderActionOnly = false,
  onExportMessage,
}: ProgressCardViewProps) {
  const isSa = isSummativeExamCard(examCard);

  const handlePrint = async () => {
    const res = await printFormattedDocument(
      buildProgressCardExport(student, examCard)
    );
    if (res.method === "share") {
      onExportMessage?.("Opened share / save sheet for Progress Card.");
    } else if (res.method === "modal") {
      onExportMessage?.("Progress Card ready to copy or save.");
    }
  };

  const handleDownload = async () => {
    const res = await downloadFormattedDocument(
      buildProgressCardExport(student, examCard)
    );
    if (res.method === "share") {
      onExportMessage?.("Progress Card shared / saved.");
    } else if (res.method === "download") {
      onExportMessage?.("Downloaded Progress Card HTML.");
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Official Header with Crest */}
      <div className="bg-[#FDF6EC] px-4 py-4 border-b-2 border-[#244B3C]/20 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={schoolLogo}
              alt="VBHS Crest"
              className="w-11 h-11 rounded-full object-cover border-2 border-[#244B3C] shrink-0"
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
          {compactHeaderActionOnly && (
            <button
              type="button"
              onClick={handlePrint}
              className="p-2 rounded-xl bg-white border border-amber-300 text-[#244B3C] print:hidden shrink-0"
              aria-label="Print Progress Card"
            >
              <Printer className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="bg-white border border-amber-200/80 rounded-xl p-3 grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-semibold">
              Student Name
            </p>
            <p className="font-bold text-slate-900 mt-0.5 truncate">
              {student.studentName}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-500 uppercase font-semibold">
              Admission No.
            </p>
            <p className="font-mono font-bold text-[#244B3C] mt-0.5">
              {student.admissionNo}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-semibold">
              Class &amp; Section
            </p>
            <p className="font-semibold text-slate-800 mt-0.5">
              {student.grade} – Section {student.section}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-500 uppercase font-semibold">
              Examination
            </p>
            <p className="font-extrabold text-[#244B3C] mt-0.5">
              {examCard.examName}
            </p>
          </div>
        </div>
      </div>

      {/* Marks Table (FA vs SA layout) */}
      <div className="p-4 space-y-4">
        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#244B3C] text-white text-[11px] uppercase">
              {isSa ? (
                <tr>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-2 text-right">Exam</th>
                  <th className="py-2.5 px-2 text-right">Int.</th>
                  <th className="py-2.5 px-2 text-right">Total</th>
                  <th className="py-2.5 px-2 text-right">%</th>
                  <th className="py-2.5 px-2.5 text-center">Grade</th>
                </tr>
              ) : (
                <tr>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-2 text-right">Score</th>
                  <th className="py-2.5 px-2 text-right">Max</th>
                  <th className="py-2.5 px-2 text-right">%</th>
                  <th className="py-2.5 px-3 text-center">Grade</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {examCard.subjects.map((row) => (
                <tr key={row.subject} className="bg-white">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                    {row.subject}
                  </td>
                  {isSa ? (
                    <>
                      <td className="py-2.5 px-2 text-right font-semibold text-slate-800 whitespace-nowrap">
                        {row.absent ? (
                          "AB"
                        ) : (
                          <>
                            {row.examScore ?? row.score}
                            <span className="text-[10px] text-slate-400">
                              /{row.examMax}
                            </span>
                          </>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-slate-700 whitespace-nowrap">
                        {!row.hasInternals ? (
                          "—"
                        ) : row.absent ? (
                          "AB"
                        ) : (
                          <>
                            {row.internalScore ?? 0}
                            <span className="text-[10px] text-slate-400">
                              /{row.internalMax}
                            </span>
                          </>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold text-slate-900 whitespace-nowrap">
                        {row.absent ? (
                          "AB"
                        ) : (
                          <>
                            {row.score}
                            <span className="text-[10px] text-slate-400 font-normal">
                              /{row.maxMarks}
                            </span>
                          </>
                        )}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 px-2 text-right font-bold text-slate-900">
                        {row.absent ? "AB" : row.score}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-500">
                        {row.maxMarks}
                      </td>
                    </>
                  )}
                  <td className="py-2.5 px-2 text-right text-slate-700">
                    {row.absent ? "—" : `${row.percentage}%`}
                  </td>
                  <td className="py-2.5 px-2.5 text-center">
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

        {/* Summary Footer */}
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-500">
              Total
            </p>
            <p className="font-extrabold text-slate-900 mt-0.5">
              {examCard.totalObtained} / {examCard.totalMax}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-500">
              Percentage
            </p>
            <p className="font-extrabold text-[#244B3C] mt-0.5">
              {examCard.percentage}%
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-500">
              Overall Grade
            </p>
            <p className="font-extrabold text-[#244B3C] mt-0.5">
              {examCard.overallGrade}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-500">
              Result Status
            </p>
            <span
              className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                examCard.resultStatus === "PASS"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {examCard.resultStatus}
            </span>
          </div>
        </div>

        {!compactHeaderActionOnly && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1 print:hidden">
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#244B3C] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print Progress Card</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#FDF6EC] border border-amber-300 text-[#244B3C] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-amber-50"
            >
              <Download className="w-4 h-4" />
              <span>Download Summary</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
