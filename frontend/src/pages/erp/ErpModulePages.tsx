import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Award,
  IndianRupee,
  User,
  Hash,
  Calendar,
  GraduationCap,
  Phone,
  MapPin,
  Loader2,
} from "lucide-react";
import { ErpLayout } from "@/components/ErpLayout";
import {
  ErpStudent,
  ErpUser,
  getErpMe,
  getStoredErpToken,
  getStoredErpUser,
} from "@/lib/erpApi";

function useErpAuthGuard() {
  const [, setLocation] = useLocation();
  const [user] = useState<ErpUser | null>(() => getStoredErpUser());

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  return user;
}

export function ErpMarksModule() {
  const user = useErpAuthGuard();
  if (!user) return null;

  return (
    <ErpLayout user={user} title="Marks Entry" showBack>
      <div className="bg-[#F5F7DC] border border-lime-300/80 rounded-2xl p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-[#65A30D] text-white flex items-center justify-center shrink-0">
          <Award className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#65A30D]">
            Phase 3 Module
          </span>
          <h2 className="font-serif font-bold text-lg text-slate-900 mt-1.5">
            LEAP Marks Entry
          </h2>
          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
            Unit test, terminal exam, and IIT Foundation marks entry workspace scheduled for Phase 3.
          </p>
        </div>
      </div>
    </ErpLayout>
  );
}

export function ErpFeesModule() {
  const user = useErpAuthGuard();
  if (!user) return null;

  const isParent = user.role === "parent";

  return (
    <ErpLayout user={user} title="Fee Ledger" showBack>
      <div className="bg-[#F3E2EE] border border-pink-200/80 rounded-2xl p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-[#BE185D] text-white flex items-center justify-center shrink-0">
          <IndianRupee className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#BE185D]">
            Phase 3 Module
          </span>
          <h2 className="font-serif font-bold text-lg text-slate-900 mt-1.5">
            {isParent ? "Student Fee Ledger" : "School Fee Ledger"}
          </h2>
          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
            {isParent
              ? `Tuition, transport, and fee receipts for ${user.name} (${user.admissionNo}) will appear here in Phase 3.`
              : "Tuition, transport, and receipt ledger tracking scheduled for Phase 3."}
          </p>
        </div>
      </div>
    </ErpLayout>
  );
}

export function ErpStudentProfilePage() {
  const user = useErpAuthGuard();
  const [student, setStudent] = useState<ErpStudent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getErpMe()
      .then((res) => setStudent(res.summary?.student || null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return null;

  return (
    <ErpLayout user={user} title="Student Profile" showBack>
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-2 text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#244B3C]" />
          <span className="text-xs">Loading profile...</span>
        </div>
      ) : !student ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
          Student profile details unavailable.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-[#244B3C] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                Student ID Card
              </p>
              <h2 className="font-serif text-xl font-bold">{student.studentName}</h2>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white">
              {student.status}
            </span>
          </div>

          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-[#244B3C]" /> Admission No.
              </span>
              <p className="font-mono font-bold text-slate-900 mt-1 text-sm">{student.admissionNo}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#244B3C]" /> Date of Birth
              </span>
              <p className="font-semibold text-slate-900 mt-1 text-sm">{student.birthDate}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-[#244B3C]" /> Class &amp; Section
              </span>
              <p className="font-semibold text-slate-900 mt-1 text-sm">
                {student.grade} – Section {student.section} (Roll #{student.rollNo || "—"})
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-[#244B3C]" /> Guardian &amp; Stream
              </span>
              <p className="font-semibold text-slate-900 mt-1 text-sm">
                {student.guardianName || "—"} • {student.stream === "IIT_FOUNDATION" ? "IIT Foundation" : "General"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#244B3C]" /> Registered Phone
              </span>
              <p className="font-semibold text-slate-900 mt-1 text-sm">{student.phone || "—"}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#244B3C]" /> Address
              </span>
              <p className="font-semibold text-slate-900 mt-1 text-sm">{student.address || "—"}</p>
            </div>
          </div>
        </div>
      )}
    </ErpLayout>
  );
}

export function ErpStudentMarksView() {
  const user = useErpAuthGuard();
  if (!user) return null;

  return (
    <ErpLayout user={user} title="View Marks" showBack>
      <div className="bg-[#E6E8CE] border border-lime-300/80 rounded-2xl p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-[#4D7C0F] text-white flex items-center justify-center shrink-0">
          <Award className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#4D7C0F]">
            Phase 3 Progress Card
          </span>
          <h2 className="font-serif font-bold text-lg text-slate-900 mt-1.5">
            Academic Progress Card
          </h2>
          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
            Subject-wise exam marks and grade sheets will appear here once Phase 3 marks entry is enabled.
          </p>
        </div>
      </div>
    </ErpLayout>
  );
}
