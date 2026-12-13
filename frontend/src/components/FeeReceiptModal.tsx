import React from "react";
import { Download, Printer, X, CheckCircle2 } from "lucide-react";
import schoolLogo from "@assets/VBHS_IX-_D_2025-26_20260520_111509_1779255931201.jpg";
import { ErpFeePayment } from "@/lib/erpApi";
import {
  downloadFormattedDocument,
  escapeHtml,
  printFormattedDocument,
} from "@/lib/exportDoc";

export interface ReceiptStudentInfo {
  admissionNo: string;
  studentName: string;
  grade: string;
  section: string;
  rollNo?: string;
  guardianName?: string;
}

interface FeeReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: ErpFeePayment | null;
  student: ReceiptStudentInfo | null;
  totalFee: number;
  concession: number;
  paidAmount: number;
  balanceDue: number;
}

function formatINR(val: number): string {
  return `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function FeeReceiptModal({
  isOpen,
  onClose,
  payment,
  student,
  totalFee,
  concession,
  paidAmount,
  balanceDue,
}: FeeReceiptModalProps) {
  if (!isOpen || !payment || !student) return null;

  const netPayable = Math.max(0, totalFee - concession);

  const buildReceiptExportPayload = () => {
    const plainLines = [
      "==================================================",
      "   VIJAYA BHARATHI ENGLISH MEDIUM HIGH SCHOOL",
      "           Madanapalle, Andhra Pradesh",
      "              OFFICIAL FEE RECEIPT",
      "==================================================",
      `Receipt No.   : ${payment.receiptNo}`,
      `Payment Date  : ${payment.date}`,
      `Student Name  : ${student.studentName}`,
      `Admission No. : ${student.admissionNo}`,
      `Class & Sec   : ${student.grade} - Section ${student.section}`,
      student.guardianName ? `Parent/Guard. : ${student.guardianName}` : "",
      "--------------------------------------------------",
      `Fee Head      : ${payment.feeHead}`,
      `Payment Mode  : ${payment.paymentMode}`,
      `Amount Paid   : INR ${payment.amount.toLocaleString("en-IN")}`,
      payment.remarks ? `Remarks       : ${payment.remarks}` : "",
      "--------------------------------------------------",
      `Net Annual Fee: INR ${netPayable.toLocaleString("en-IN")} (Total: ${totalFee}, Conc: ${concession})`,
      `Total Paid    : INR ${paidAmount.toLocaleString("en-IN")}`,
      `Balance Due   : INR ${balanceDue.toLocaleString("en-IN")}`,
      "--------------------------------------------------",
      `Recorded By   : ${payment.recordedBy || "Principal Office"}`,
      "Status        : PAID & VERIFIED",
      "==================================================",
    ]
      .filter(Boolean)
      .join("\n");

    const htmlBody = `
      <div style="display:flex;justify-content:space-between;background:#FDF6EC;border:1px solid #fde68a;border-radius:10px;padding:12px;font-size:13px;">
        <div><strong>Receipt No.:</strong> ${escapeHtml(payment.receiptNo)}</div>
        <div><strong>Date:</strong> ${escapeHtml(payment.date)}</div>
      </div>
      <table>
        <tbody>
          <tr><th>Student Name</th><td><strong>${escapeHtml(student.studentName)}</strong></td></tr>
          <tr><th>Admission No.</th><td>${escapeHtml(student.admissionNo)}</td></tr>
          <tr><th>Class &amp; Section</th><td>${escapeHtml(student.grade)} - Section ${escapeHtml(student.section)}</td></tr>
          ${student.guardianName ? `<tr><th>Parent / Guardian</th><td>${escapeHtml(student.guardianName)}</td></tr>` : ""}
          <tr><th>Fee Head</th><td><strong>${escapeHtml(payment.feeHead)}</strong></td></tr>
          <tr><th>Payment Mode</th><td>${escapeHtml(payment.paymentMode)}</td></tr>
          ${payment.remarks ? `<tr><th>Remarks</th><td>${escapeHtml(payment.remarks)}</td></tr>` : ""}
          <tr><th>Amount Paid</th><td><strong style="color:#047857;font-size:16px;">${escapeHtml(formatINR(payment.amount))}</strong></td></tr>
        </tbody>
      </table>
      <div class="summary-grid">
        <div class="summary-box"><div class="summary-label">Net Fee</div><div class="summary-value">${escapeHtml(formatINR(netPayable))}</div></div>
        <div class="summary-box"><div class="summary-label">Total Paid</div><div class="summary-value">${escapeHtml(formatINR(paidAmount))}</div></div>
        <div class="summary-box"><div class="summary-label">Balance Due</div><div class="summary-value">${escapeHtml(formatINR(balanceDue))}</div></div>
      </div>
      <p style="margin-top:16px;font-size:12px;color:#475569;">Status: <strong>PAID &amp; VERIFIED</strong> &bull; Recorded By: ${escapeHtml(payment.recordedBy || "Principal Office")}</p>
    `;

    return {
      filename: `${payment.receiptNo}_${student.admissionNo}`,
      title: `Fee Receipt ${payment.receiptNo}`,
      htmlBody,
      plainText: plainLines,
    };
  };

  const handlePrint = async () => {
    await printFormattedDocument(buildReceiptExportPayload());
  };

  const handleDownloadSummary = async () => {
    await downloadFormattedDocument(buildReceiptExportPayload());
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:static print:bg-white print:p-0">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto print:shadow-none print:border-slate-400">
        {/* Top Action Bar (Hidden on Print) */}
        <div className="bg-[#244B3C] text-white px-4 py-3 flex items-center justify-between print:hidden">
          <span className="text-xs font-bold tracking-wide uppercase">
            Digital Fee Receipt
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
            aria-label="Close receipt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-5 bg-[#FDF6EC]/50 space-y-4">
          {/* School Header */}
          <div className="flex items-center gap-3 pb-3 border-b-2 border-[#244B3C]/20">
            <img
              src={schoolLogo}
              alt="VBHS Crest"
              className="w-12 h-12 rounded-full object-cover border-2 border-[#244B3C] shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-serif font-bold text-sm sm:text-base text-[#244B3C] leading-tight">
                Vijaya Bharathi English Medium High School
              </h2>
              <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                Madanapalle • Official Fee Payment Receipt
              </p>
            </div>
          </div>

          {/* Receipt Number & Date Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Receipt No.
              </p>
              <p className="font-mono font-bold text-[#244B3C] mt-0.5">
                {payment.receiptNo}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Date
              </p>
              <p className="font-bold text-slate-900 mt-0.5">{payment.date}</p>
            </div>
          </div>

          {/* Student Details */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Student Name</span>
              <span className="font-bold text-slate-900 text-right">
                {student.studentName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Admission No.</span>
              <span className="font-mono font-bold text-slate-900">
                {student.admissionNo}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Class &amp; Section</span>
              <span className="font-semibold text-slate-800">
                {student.grade} – Section {student.section}
              </span>
            </div>
            {student.guardianName && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Parent / Guardian</span>
                <span className="font-medium text-slate-800 text-right">
                  {student.guardianName}
                </span>
              </div>
            )}
          </div>

          {/* Payment Details Table */}
          <div className="bg-white border border-emerald-200 rounded-xl overflow-hidden">
            <div className="bg-emerald-50 px-3.5 py-2 border-b border-emerald-100 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Payment Details
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                <CheckCircle2 className="w-3 h-3" /> PAID
              </span>
            </div>
            <div className="p-3.5 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Fee Head</span>
                <span className="font-bold text-slate-900">{payment.feeHead}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Payment Mode</span>
                <span className="font-semibold text-slate-800">
                  {payment.paymentMode}
                </span>
              </div>
              {payment.remarks && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Remarks</span>
                  <span className="text-slate-700 text-right">{payment.remarks}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-800">Amount Paid</span>
                <span className="text-lg font-extrabold text-emerald-700">
                  {formatINR(payment.amount)}
                </span>
              </div>
            </div>
          </div>

          {/* Ledger Balance Snapshot */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div>
              <p className="text-slate-500">Net Fee</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {formatINR(netPayable)}
              </p>
            </div>
            <div className="border-x border-slate-200">
              <p className="text-slate-500">Total Paid</p>
              <p className="font-bold text-emerald-700 mt-0.5">
                {formatINR(paidAmount)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Balance Due</p>
              <p
                className={`font-bold mt-0.5 ${
                  balanceDue > 0 ? "text-rose-600" : "text-emerald-700"
                }`}
              >
                {formatINR(balanceDue)}
              </p>
            </div>
          </div>

          {/* Authorized Signature */}
          <div className="pt-3 flex items-end justify-between text-[11px] text-slate-600 border-t border-dashed border-slate-300">
            <div>
              <p className="font-semibold text-slate-700">System Verified Receipt</p>
              <p className="text-[10px] text-slate-500">
                Recorded by: {payment.recordedBy || "Principal Office"}
              </p>
            </div>
            <div className="text-right">
              <div className="w-28 border-b border-slate-400 mb-1" />
              <p className="font-bold text-[#244B3C] text-[10px] uppercase tracking-wider">
                Authorized Signatory
              </p>
            </div>
          </div>
        </div>

        {/* Print & Download Controls */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row gap-2 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#244B3C] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF Receipt</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#FDF6EC] border border-amber-300 text-[#244B3C] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-amber-50"
          >
            <Download className="w-4 h-4" />
            <span>Download Receipt Summary</span>
          </button>
        </div>
      </div>
    </div>
  );
}
