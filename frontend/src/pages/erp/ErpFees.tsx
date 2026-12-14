import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  IndianRupee,
  Loader2,
  Plus,
  Receipt,
  Search,
  Settings2,
  Users,
  X,
} from "lucide-react";
import { ErpLayout } from "@/components/ErpLayout";
import { FeeReceiptModal, ReceiptStudentInfo } from "@/components/FeeReceiptModal";
import { useToast } from "@/hooks/use-toast";
import {
  ErpFeePayment,
  ErpStudentFeeLedger,
  ErpUser,
  fetchClassFees,
  getStoredErpToken,
  getStoredErpUser,
  recordFeePayment,
  saveFeeStructure,
} from "@/lib/erpApi";

const CLASS_OPTIONS = [
  "All",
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

const FEE_HEAD_OPTIONS = [
  "Tuition Fee",
  "Term 1 Fee",
  "Term 2 Fee",
  "Term 3 Fee",
  "Transport Fee",
  "Exam Fee",
  "Books & Uniform",
  "Other",
];

const PAYMENT_MODE_OPTIONS = ["Cash", "UPI", "Bank Transfer", "Cheque"];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatINR(val: number): string {
  return `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function ErpFees() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [user] = useState<ErpUser | null>(() => getStoredErpUser());

  const [grade, setGrade] = useState<string>("All");
  const [section, setSection] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [students, setStudents] = useState<ErpStudentFeeLedger[]>([]);
  const [totals, setTotals] = useState({
    totalExpected: 0,
    totalCollected: 0,
    totalPending: 0,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Set Fee Structure modal state (Principal)
  const [showStructureModal, setShowStructureModal] = useState<boolean>(false);
  const [structureMode, setStructureMode] = useState<"class" | "student">("class");
  const [structureGrade, setStructureGrade] = useState<string>("Class 9");
  const [structureSection, setStructureSection] = useState<string>("All");
  const [structureAdmNo, setStructureAdmNo] = useState<string>("");
  const [structureStudentName, setStructureStudentName] = useState<string>("");
  const [structureTotalFee, setStructureTotalFee] = useState<string>("");
  const [structureConcession, setStructureConcession] = useState<string>("0");
  const [savingStructure, setSavingStructure] = useState<boolean>(false);

  // Collect Fee modal state (Principal)
  const [collectTarget, setCollectTarget] = useState<ErpStudentFeeLedger | null>(null);
  const [payAmount, setPayAmount] = useState<string>("");
  const [payFeeHead, setPayFeeHead] = useState<string>("Tuition Fee");
  const [payMode, setPayMode] = useState<string>("Cash");
  const [payDate, setPayDate] = useState<string>(() => getTodayIso());
  const [payRemarks, setPayRemarks] = useState<string>("");
  const [savingPayment, setSavingPayment] = useState<boolean>(false);

  // Student Receipts list modal
  const [receiptsListTarget, setReceiptsListTarget] =
    useState<ErpStudentFeeLedger | null>(null);

  // Printable Receipt Modal
  const [receiptModalState, setReceiptModalState] = useState<{
    isOpen: boolean;
    payment: ErpFeePayment | null;
    student: ReceiptStudentInfo | null;
    totalFee: number;
    concession: number;
    paidAmount: number;
    balanceDue: number;
  }>({
    isOpen: false,
    payment: null,
    student: null,
    totalFee: 0,
    concession: 0,
    paidAmount: 0,
    balanceDue: 0,
  });

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/");
      return;
    }
    if (user.role === "parent") {
      setLocation("/fees-view");
    }
  }, [user, setLocation]);

  const loadFees = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const data = await fetchClassFees(grade, section, searchQuery);
      setStudents(data.students);
      setTotals(data.totals);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load fee ledgers."
      );
    } finally {
      setIsLoading(false);
    }
  }, [grade, section, searchQuery]);

  useEffect(() => {
    if (user && user.role !== "parent") {
      loadFees();
    }
  }, [user, loadFees]);

  if (!user || user.role === "parent") return null;

  const isPrincipal = user.role === "principal";
  const canCollectFees = user.role === "principal" || user.role === "teacher";

  const openClassStructureModal = () => {
    setStructureMode("class");
    setStructureGrade(grade !== "All" ? grade : "Class 9");
    setStructureSection(section);
    setStructureAdmNo("");
    setStructureStudentName("");
    setStructureTotalFee("");
    setStructureConcession("0");
    setShowStructureModal(true);
  };

  const openStudentStructureModal = (stu: ErpStudentFeeLedger) => {
    setStructureMode("student");
    setStructureAdmNo(stu.admissionNo);
    setStructureStudentName(stu.studentName);
    setStructureTotalFee(stu.totalFee > 0 ? String(stu.totalFee) : "");
    setStructureConcession(String(stu.concession || 0));
    setShowStructureModal(true);
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalNum = Number(structureTotalFee);
    const concessionNum = Number(structureConcession || 0);
    if (Number.isNaN(totalNum) || totalNum < 0) {
      toast({
        title: "Invalid Total Fee",
        description: "Enter a valid non-negative fee amount.",
        variant: "destructive",
      });
      return;
    }
    if (Number.isNaN(concessionNum) || concessionNum < 0) {
      toast({
        title: "Invalid Concession",
        description: "Enter a valid non-negative concession amount.",
        variant: "destructive",
      });
      return;
    }

    setSavingStructure(true);
    try {
      const res = await saveFeeStructure(
        structureMode === "class"
          ? {
              applyToClass: true,
              grade: structureGrade,
              section: structureSection,
              totalFee: totalNum,
              concession: concessionNum,
            }
          : {
              applyToClass: false,
              admissionNo: structureAdmNo,
              totalFee: totalNum,
              concession: concessionNum,
            }
      );
      setShowStructureModal(false);
      toast({
        title: "Fee Structure Updated",
        description: `Saved fee structure for ${res.updatedCount} student(s).`,
      });
      await loadFees();
    } catch (err) {
      toast({
        title: "Save Failed",
        description:
          err instanceof Error ? err.message : "Could not update fee structure.",
        variant: "destructive",
      });
    } finally {
      setSavingStructure(false);
    }
  };

  const openCollectModal = (stu: ErpStudentFeeLedger) => {
    setCollectTarget(stu);
    setPayAmount(stu.balanceDue > 0 ? String(stu.balanceDue) : "");
    setPayFeeHead("Tuition Fee");
    setPayMode("Cash");
    setPayDate(getTodayIso());
    setPayRemarks("");
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectTarget) return;
    const amt = Number(payAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Payment amount must be greater than ₹0.",
        variant: "destructive",
      });
      return;
    }
    if (!payDate) {
      toast({
        title: "Date Required",
        description: "Select a valid payment date.",
        variant: "destructive",
      });
      return;
    }

    setSavingPayment(true);
    try {
      const res = await recordFeePayment({
        admissionNo: collectTarget.admissionNo,
        amount: amt,
        feeHead: payFeeHead,
        paymentMode: payMode,
        date: payDate,
        remarks: payRemarks.trim(),
      });
      setCollectTarget(null);
      toast({
        title: "Fee Payment Recorded",
        description: `Receipt ${res.payment.receiptNo} generated for ${res.ledger.studentName}.`,
      });
      await loadFees();

      setReceiptModalState({
        isOpen: true,
        payment: res.payment,
        student: {
          admissionNo: res.ledger.admissionNo,
          studentName: res.ledger.studentName,
          grade: res.ledger.grade,
          section: res.ledger.section,
          rollNo: res.ledger.rollNo,
          guardianName: res.ledger.guardianName,
        },
        totalFee: res.ledger.totalFee,
        concession: res.ledger.concession,
        paidAmount: res.ledger.paidAmount,
        balanceDue: res.ledger.balanceDue,
      });
    } catch (err) {
      toast({
        title: "Payment Failed",
        description:
          err instanceof Error ? err.message : "Could not record fee payment.",
        variant: "destructive",
      });
    } finally {
      setSavingPayment(false);
    }
  };

  const openSingleReceipt = (stu: ErpStudentFeeLedger, payment: ErpFeePayment) => {
    setReceiptsListTarget(null);
    setReceiptModalState({
      isOpen: true,
      payment,
      student: {
        admissionNo: stu.admissionNo,
        studentName: stu.studentName,
        grade: stu.grade,
        section: stu.section,
        rollNo: stu.rollNo,
        guardianName: stu.guardianName,
      },
      totalFee: stu.totalFee,
      concession: stu.concession,
      paidAmount: stu.paidAmount,
      balanceDue: stu.balanceDue,
    });
  };

  return (
    <ErpLayout user={user} title="Fee Ledger & Receipts" showBack>
      {/* Top Totals Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Total Expected
          </p>
          <p className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
            {formatINR(totals.totalExpected)}
          </p>
        </div>
        <div className="border-x border-slate-200">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Collected
          </p>
          <p className="text-sm sm:text-base font-extrabold text-emerald-700 mt-0.5">
            {formatINR(totals.totalCollected)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
            Balance Due
          </p>
          <p className="text-sm sm:text-base font-extrabold text-rose-600 mt-0.5">
            {formatINR(totals.totalPending)}
          </p>
        </div>
      </div>

      {/* Filters + Set Fee Button */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Class
            </label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#244B3C]"
            >
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls === "All" ? "All Classes" : cls}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Section
            </label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#244B3C]"
            >
              {["All", "A", "B", "C", "D"].map((sec) => (
                <option key={sec} value={sec}>
                  {sec === "All" ? "All Sections" : `Section ${sec}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student name or admission no..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#244B3C]"
            />
          </div>
          {isPrincipal && (
            <button
              type="button"
              onClick={openClassStructureModal}
              className="px-3.5 py-2 rounded-xl bg-[#FDF6EC] border border-amber-300 text-[#244B3C] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-amber-50 shrink-0"
            >
              <Settings2 className="w-4 h-4" />
              <span>Set Class / Student Fee</span>
            </button>
          )}
        </div>
      </div>

      {/* Student Ledgers List */}
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-2 text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#244B3C]" />
          <span className="text-xs font-medium">Loading fee ledgers...</span>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 font-medium">
          {errorMsg}
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-900">No Active Students Found</p>
          <p className="text-xs text-slate-500">
            Add students in the Student Directory or adjust your class filters.
          </p>
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          {students.map((stu) => {
            const netFee = Math.max(0, stu.totalFee - stu.concession);
            return (
              <div
                key={stu.admissionNo}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-[#E8E5EC] text-[#244B3C] font-mono text-[11px] font-bold">
                        {stu.admissionNo}
                      </span>
                      <p className="font-bold text-sm text-slate-900 truncate">
                        {stu.studentName}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {stu.grade} – Section {stu.section}
                      {stu.rollNo ? ` • Roll #${stu.rollNo}` : ""}
                      {stu.concession > 0
                        ? ` • Concession: ${formatINR(stu.concession)}`
                        : ""}
                    </p>
                  </div>
                  {isPrincipal && (
                    <button
                      type="button"
                      onClick={() => openStudentStructureModal(stu)}
                      className="text-[11px] font-bold text-[#244B3C] px-2.5 py-1 rounded-lg bg-[#FDF6EC] border border-amber-200 hover:bg-amber-50 shrink-0"
                    >
                      Edit Fee
                    </button>
                  )}
                </div>

                {/* Amounts Row */}
                <div className="grid grid-cols-3 gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-center text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500 font-semibold">Total</p>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {formatINR(netFee)}
                    </p>
                  </div>
                  <div className="border-x border-slate-200">
                    <p className="text-[10px] text-emerald-700 font-semibold">Paid</p>
                    <p className="font-bold text-emerald-700 mt-0.5">
                      {formatINR(stu.paidAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-rose-600 font-semibold">Due</p>
                    <p
                      className={`font-bold mt-0.5 ${
                        stu.balanceDue > 0 ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {formatINR(stu.balanceDue)}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  {canCollectFees && (
                    <button
                      type="button"
                      onClick={() => openCollectModal(stu)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#244B3C] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Collect Fee</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReceiptsListTarget(stu)}
                    className="flex-1 py-2 px-3 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-slate-50"
                  >
                    <Receipt className="w-3.5 h-3.5 text-[#244B3C]" />
                    <span>Receipts ({stu.payments.length})</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal 1: Set Class / Student Fee Structure */}
      {showStructureModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="bg-[#244B3C] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-serif font-bold text-sm">
                {structureMode === "class"
                  ? "Set Class Fee Structure"
                  : `Set Fee: ${structureStudentName}`}
              </h3>
              <button
                type="button"
                onClick={() => setShowStructureModal(false)}
                className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveStructure} className="p-4 space-y-3 text-xs">
              {structureMode === "class" ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Class
                    </label>
                    <select
                      value={structureGrade}
                      onChange={(e) => setStructureGrade(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none"
                    >
                      {CLASS_OPTIONS.filter((c) => c !== "All").map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Section
                    </label>
                    <select
                      value={structureSection}
                      onChange={(e) => setStructureSection(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none"
                    >
                      {["All", "A", "B", "C", "D"].map((sec) => (
                        <option key={sec} value={sec}>
                          {sec === "All" ? "All Sections" : `Section ${sec}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#FDF6EC] border border-amber-200">
                  <p className="font-bold text-slate-900">{structureStudentName}</p>
                  <p className="text-[11px] font-mono text-slate-600">
                    Admission No: {structureAdmNo}
                  </p>
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Annual / Total Fee (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={structureTotalFee}
                  onChange={(e) => setStructureTotalFee(e.target.value)}
                  placeholder="e.g. 25000"
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 outline-none focus:border-[#244B3C]"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Concession / Scholarship (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={structureConcession}
                  onChange={(e) => setStructureConcession(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 outline-none focus:border-[#244B3C]"
                />
              </div>

              <button
                type="submit"
                disabled={savingStructure}
                className="w-full py-3 rounded-xl bg-[#244B3C] text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {savingStructure ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <IndianRupee className="w-4 h-4" />
                )}
                <span>{savingStructure ? "Saving..." : "Save Fee Structure"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Collect Fee Payment */}
      {collectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden my-auto">
            <div className="bg-[#244B3C] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-serif font-bold text-sm">Collect Fee Payment</h3>
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-4 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FDF6EC] border border-amber-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">
                    {collectTarget.studentName}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {collectTarget.admissionNo} • {collectTarget.grade}-
                    {collectTarget.section}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-500 uppercase">Current Due</p>
                  <p className="font-bold text-rose-600">
                    {formatINR(collectTarget.balanceDue)}
                  </p>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="Enter amount collected"
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-[#244B3C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Fee Head
                  </label>
                  <select
                    value={payFeeHead}
                    onChange={(e) => setPayFeeHead(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none"
                  >
                    {FEE_HEAD_OPTIONS.map((head) => (
                      <option key={head} value={head}>
                        {head}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none"
                  >
                    {PAYMENT_MODE_OPTIONS.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={payRemarks}
                  onChange={(e) => setPayRemarks(e.target.value)}
                  placeholder="e.g. Paid via PhonePe / Receipt #..."
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-slate-900 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPayment}
                className="w-full py-3 rounded-xl bg-[#244B3C] text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {savingPayment ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Receipt className="w-4 h-4" />
                )}
                <span>
                  {savingPayment
                    ? "Recording Payment..."
                    : "Save Payment & Generate Receipt"}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Student Payment Receipts List */}
      {receiptsListTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden my-auto">
            <div className="bg-[#244B3C] text-white px-4 py-3 flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="font-serif font-bold text-sm truncate">
                  Receipts: {receiptsListTarget.studentName}
                </h3>
                <p className="text-[11px] text-emerald-100">
                  {receiptsListTarget.admissionNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptsListTarget(null)}
                className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 max-h-[65vh] overflow-y-auto">
              {receiptsListTarget.payments.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  No payments recorded yet for this student.
                </div>
              ) : (
                receiptsListTarget.payments.map((pay) => (
                  <div
                    key={pay.receiptNo}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-[#244B3C]">
                        {pay.receiptNo}
                      </p>
                      <p className="text-slate-700 font-semibold mt-0.5">
                        {pay.feeHead} • {pay.paymentMode}
                      </p>
                      <p className="text-[11px] text-slate-500">{pay.date}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="font-extrabold text-emerald-700 text-sm">
                        {formatINR(pay.amount)}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          openSingleReceipt(receiptsListTarget, pay)
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#244B3C] text-white text-[11px] font-bold"
                      >
                        View Receipt
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable Digital Receipt Modal */}
      <FeeReceiptModal
        isOpen={receiptModalState.isOpen}
        onClose={() =>
          setReceiptModalState((prev) => ({ ...prev, isOpen: false }))
        }
        payment={receiptModalState.payment}
        student={receiptModalState.student}
        totalFee={receiptModalState.totalFee}
        concession={receiptModalState.concession}
        paidAmount={receiptModalState.paidAmount}
        balanceDue={receiptModalState.balanceDue}
      />
    </ErpLayout>
  );
}
