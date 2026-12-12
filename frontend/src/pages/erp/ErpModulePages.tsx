import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  CalendarCheck,
  Award,
  IndianRupee,
  User,
  Hash,
  Calendar,
  GraduationCap,
  Phone,
  MapPin,
  Bell,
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
import { fetchNotices, SchoolNotice } from "@/lib/firebase";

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

export function ErpAttendanceModule() {
  const user = useErpAuthGuard();
  if (!user) return null;

  return (
    <ErpLayout user={user} title="Daily Attendance" showBack>
      <div className="bg-[#FDE8E8] border border-rose-200/80 rounded-2xl p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-[#E11D48] text-white flex items-center justify-center shrink-0">
          <CalendarCheck className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#E11D48]">
            Phase 2 Module
          </span>
          <h2 className="font-serif font-bold text-lg text-slate-900 mt-1.5">
            Class &amp; Section Attendance
          </h2>
          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
            Ready for daily roll-call marking by Class Teachers across LKG–Class 10. Add students in Student Directory first to populate class rosters.
          </p>
        </div>
      </div>
    </ErpLayout>
  );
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

  return (
    <ErpLayout user={user} title="Fee Ledger" showBack>
      <div className="bg-[#E8E5EC] border border-violet-200/80 rounded-2xl p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shrink-0">
          <IndianRupee className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#6D28D9]">
            Phase 3 Module
          </span>
          <h2 className="font-serif font-bold text-lg text-slate-900 mt-1.5">
            School Fee Ledger
          </h2>
          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
            Tuition, transport, and receipt ledger tracking scheduled for Phase 3.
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

export function ErpStudentAttendanceView() {
  const user = useErpAuthGuard();
  const [periodMode, setPeriodMode] = useState<"year" | "month">("year");
  if (!user) return null;

  return (
    <ErpLayout user={user} title="View Attendance" showBack>
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setPeriodMode("year")}
            className={`py-2 rounded-lg text-xs font-bold ${
              periodMode === "year" ? "bg-[#244B3C] text-white" : "text-slate-600"
            }`}
          >
            Academic Year 2026-27
          </button>
          <button
            type="button"
            onClick={() => setPeriodMode("month")}
            className={`py-2 rounded-lg text-xs font-bold ${
              periodMode === "month" ? "bg-[#244B3C] text-white" : "text-slate-600"
            }`}
          >
            Current Month
          </button>
        </div>

        {/* Circular Progress Ring (0% until Phase 2 attendance is recorded) */}
        <div className="flex items-center justify-around py-2">
          <div className="relative w-24 h-24 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="#e2e8f0" strokeWidth="8" />
              <circle cx="40" cy="40" r="34" fill="none" stroke="#244B3C" strokeWidth="8" strokeDasharray="213.6" strokeDashoffset="213.6" />
            </svg>
            <span className="absolute text-sm font-bold text-[#244B3C]">0%</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-600">Working Days</span>
              <span className="font-bold text-slate-900">0</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-emerald-700">Present Days</span>
              <span className="font-bold text-emerald-700">0</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-rose-600">Absent Days</span>
              <span className="font-bold text-rose-600">0</span>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-center text-slate-500 pt-2 border-t border-slate-100">
          Live {periodMode === "year" ? "annual" : "monthly"} attendance analytics activate in Phase 2.
        </p>
      </div>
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

export function ErpStudentNoticesFees() {
  const user = useErpAuthGuard();
  const [notices, setNotices] = useState<SchoolNotice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchNotices()
      .then((list) => setNotices(list))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return null;

  return (
    <ErpLayout user={user} title="Notices & Fees" showBack noticeCount={notices.length}>
      <div className="bg-[#F3E2EE] border border-pink-200 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase text-[#BE185D]">Fee Summary (Phase 3)</p>
          <p className="text-xs text-slate-700 mt-0.5">
            Fee ledger receipts &amp; term breakdown will appear here in Phase 3.
          </p>
        </div>
        <IndianRupee className="w-6 h-6 text-[#BE185D] shrink-0" />
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <Bell className="w-4 h-4 text-[#244B3C]" />
          <h2 className="font-serif font-bold text-base text-slate-900">Live School Notices</h2>
        </div>

        {loading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#244B3C]" />
          </div>
        ) : notices.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">No notices available.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {notices.map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#244B3C]/10 text-[#244B3C]">
                    {n.category}
                  </span>
                  <span className="text-[11px] text-slate-500">{n.date}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-1">{n.title}</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {n.content || n.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </ErpLayout>
  );
}
