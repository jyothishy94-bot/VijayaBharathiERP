import React, { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Users,
  BookOpen,
  Sparkles,
  GraduationCap,
  Upload,
  ArrowRight,
  Bell,
  Phone,
  MapPin,
  Calendar,
  Hash,
  UserCheck,
  Loader2,
} from "lucide-react";
import { ErpLayout } from "@/components/ErpLayout";
import {
  ErpSummary,
  ErpUser,
  getErpMe,
  getStoredErpToken,
  getStoredErpUser,
} from "@/lib/erpApi";
import { fetchNotices, SchoolNotice } from "@/lib/firebase";

export default function ErpHome() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<ErpUser | null>(() => getStoredErpUser());
  const [summary, setSummary] = useState<ErpSummary>({});
  const [notices, setNotices] = useState<SchoolNotice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const token = getStoredErpToken();
    if (!token) {
      setLocation("/erp/login");
      return;
    }

    let cancelled = false;
    const loadDashboard = async () => {
      setIsLoading(true);
      setErrorMsg("");
      try {
        const meData = await getErpMe();
        if (cancelled) return;
        setUser(meData.user);
        setSummary(meData.summary || {});

        if (meData.user.role === "parent") {
          try {
            const liveNotices = await fetchNotices();
            if (!cancelled) setNotices(liveNotices.slice(0, 6));
          } catch {
            // Notices fetch failure should not block student dashboard
          }
        }
      } catch (err: any) {
        if (cancelled) return;
        if (!getStoredErpToken()) {
          setLocation("/erp/login");
          return;
        }
        setErrorMsg(err.message || "Unable to load ERP overview.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [setLocation]);

  if (!user) {
    return null;
  }

  const assignedKey =
    user.assignedGrade && user.assignedSection
      ? `${user.assignedGrade} - ${user.assignedSection}`
      : "";
  const assignedCount = assignedKey
    ? summary.sectionCounts?.[assignedKey] ?? 0
    : summary.activeStudents ?? 0;

  return (
    <ErpLayout user={user}>
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading ERP workspace...</p>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-700 text-sm">
          {errorMsg}
        </div>
      ) : user.role === "parent" && summary.student ? (
        /* Parent / Student View: Digital Student ID Card + Live School Notices */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-primary text-white px-6 py-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                  Digital Student ID Card
                </p>
                <h2 className="font-serif text-2xl font-bold mt-0.5">
                  {summary.student.studentName}
                </h2>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  summary.student.status === "Active"
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-800"
                }`}
              >
                {summary.student.status}
              </span>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-primary" /> Admission No.
                </span>
                <p className="font-mono font-bold text-slate-900 mt-1">
                  {summary.student.admissionNo}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-primary" /> Date of Birth
                </span>
                <p className="font-semibold text-slate-900 mt-1">
                  {summary.student.birthDate}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-primary" /> Class &amp; Section
                </span>
                <p className="font-semibold text-slate-900 mt-1">
                  {summary.student.grade} – Section {summary.student.section}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-primary" /> Roll No. &amp; Stream
                </span>
                <p className="font-semibold text-slate-900 mt-1">
                  Roll #{summary.student.rollNo || "—"} •{" "}
                  <span className="text-amber-600">
                    {summary.student.stream === "IIT_FOUNDATION" ? "IIT Foundation" : "General"}
                  </span>
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-primary" /> Guardian Name
                </span>
                <p className="font-semibold text-slate-900 mt-1">
                  {summary.student.guardianName || "—"}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-primary" /> Registered Phone
                </span>
                <p className="font-semibold text-slate-900 mt-1">
                  {summary.student.phone || "—"}
                </p>
              </div>

              {summary.student.address && (
                <div className="sm:col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> Residential Address
                  </span>
                  <p className="font-medium text-slate-900 mt-1 text-sm">
                    {summary.student.address}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Live School Notices Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" />
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  Live School Notices
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">Circulars</span>
            </div>

            {notices.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No recent school notices posted.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {notices.map((notice) => (
                  <div
                    key={notice.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-primary/10 text-primary">
                        {notice.category}
                      </span>
                      <span className="text-[11px] text-slate-500">{notice.date}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1">{notice.title}</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {notice.content || notice.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : user.role === "teacher" ? (
        /* Class Teacher Overview */
        <div className="flex flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                Class Teacher Workspace
              </span>
              <h2 className="font-serif text-2xl font-bold text-slate-900 mt-2">
                {user.assignedGrade
                  ? `${user.assignedGrade} – Section ${user.assignedSection}`
                  : "Assigned Class Roster"}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Manage students, update profiles, or import class records via CSV.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="px-5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <p className="text-2xl font-bold text-primary">{assignedCount}</p>
                <p className="text-[11px] font-semibold text-slate-600">Class Students</p>
              </div>
              <Link href="/erp/students">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <span>Open Class Roster</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Total Active School Students</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {summary.activeStudents ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Classes Covered</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {summary.classesCovered ?? 0}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Principal / Admin Overview */
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="font-serif text-2xl font-bold text-slate-900">
              School ERP Overview
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Live student directory metrics across classes, sections, and academic streams.
            </p>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Total Active Students</span>
                <Users className="w-4 h-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {summary.activeStudents ?? 0}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Classes Covered</span>
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {summary.classesCovered ?? 0}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">IIT Foundation Students</span>
                <Sparkles className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {summary.streamCounts?.IIT_FOUNDATION ?? 0}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">General Stream Students</span>
                <GraduationCap className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {summary.streamCounts?.General ?? 0}
              </p>
            </div>
          </div>

          {/* Quick Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Link href="/erp/students">
              <div className="bg-white border border-slate-200 hover:border-primary/50 rounded-2xl p-6 shadow-sm cursor-pointer transition-all flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">
                    Open Student Directory
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Filter by class &amp; section, add students, or update existing records.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                  <ArrowRight className="w-5 h-5" />
                </div>
              </div>
            </Link>

            <Link href="/erp/students?import=1">
              <div className="bg-white border border-slate-200 hover:border-amber-400 rounded-2xl p-6 shadow-sm cursor-pointer transition-all flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">
                    Import Students via CSV
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Download the CSV template, preview rows, and bulk upsert into ERP.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
              </div>
            </Link>
          </div>

          {/* Class Strength Summary */}
          {summary.classCounts && Object.keys(summary.classCounts).length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h3 className="font-serif text-lg font-bold text-slate-900 mb-4">
                Class-Wise Active Strength
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {Object.entries(summary.classCounts).map(([grade, count]) => (
                  <div
                    key={grade}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <span className="text-xs font-semibold text-slate-700">{grade}</span>
                    <span className="text-sm font-bold text-primary">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </ErpLayout>
  );
}
