import React from "react";
import { Link, useLocation } from "wouter";
import { Capacitor } from "@capacitor/core";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  IndianRupee,
  Award,
  LogOut,
  Globe,
  Shield,
  GraduationCap,
} from "lucide-react";
import { ErpUser, erpLogout, useScopedErpManifest } from "@/lib/erpApi";
import { InstallAppBanner } from "@/components/InstallAppBanner";
import schoolLogo from "@assets/VBHS_IX-_D_2025-26_20260520_111509_1779255931201.jpg";

interface ErpLayoutProps {
  user: ErpUser;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
  principal: "Principal",
  teacher: "Class Teacher",
  parent: "Parent / Student",
};

export function ErpLayout({ user, children }: ErpLayoutProps) {
  useScopedErpManifest();
  const [location, setLocation] = useLocation();
  const isNative = Capacitor.isNativePlatform();
  const isStaff = user.role === "principal" || user.role === "teacher";

  const handleLogout = () => {
    erpLogout();
    setLocation("/erp/login");
  };

  const activeNav = isStaff
    ? [
        { label: "Overview", path: "/erp", icon: LayoutDashboard },
        { label: "Student Directory", path: "/erp/students", icon: Users },
      ]
    : [{ label: "Student Portal", path: "/erp", icon: GraduationCap }];

  const roadmapNav = isStaff
    ? [
        { label: "Attendance", badge: "Phase 2", icon: CalendarCheck },
        { label: "Fees", badge: "Phase 3", icon: IndianRupee },
        { label: "Leap Marks Entry", badge: "Phase 3", icon: Award },
      ]
    : [
        { label: "Attendance", badge: "Soon", icon: CalendarCheck },
        { label: "Fee Ledger", badge: "Soon", icon: IndianRupee },
        { label: "Progress Card", badge: "Soon", icon: Award },
      ];

  const normalizedLoc = location.replace(/\/+$/, "") || "/erp";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row font-sans antialiased">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 flex-col bg-white border-r border-slate-200 p-5 gap-6 shrink-0">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
          <img
            src={schoolLogo}
            alt="Vijaya Bharathi ERP"
            className="w-10 h-10 rounded-xl object-contain border border-slate-200 bg-white p-0.5"
          />
          <div className="min-w-0">
            <p className="font-serif font-bold text-base text-slate-900 leading-tight truncate">
              Vijaya Bharathi ERP
            </p>
            <p className="text-[11px] font-semibold text-primary truncate">
              {ROLE_LABELS[user.role] || user.role}
            </p>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5 flex-grow">
          {activeNav.map((item) => {
            const Icon = item.icon;
            const isActive = normalizedLoc === item.path;
            return (
              <Link key={item.path} href={item.path}>
                <div
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-all ${
                    isActive
                      ? "bg-primary text-white shadow-sm"
                      : "text-slate-600 hover:text-primary hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}

          <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col gap-1">
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Upcoming Modules
            </span>
            {roadmapNav.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-slate-400 cursor-not-allowed select-none"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                    {item.badge}
                  </span>
                </div>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-slate-200 pt-4 flex flex-col gap-2">
          <Link href="/">
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-primary hover:bg-slate-100 cursor-pointer transition-colors">
              {isNative ? (
                <>
                  <Shield className="w-4 h-4 text-primary" />
                  <span>Admin Portal</span>
                </>
              ) : (
                <>
                  <Globe className="w-4 h-4 text-primary" />
                  <span>School Website</span>
                </>
              )}
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 md:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={schoolLogo}
              alt="Vijaya Bharathi ERP"
              className="md:hidden w-8 h-8 rounded-lg object-contain border border-slate-200"
            />
            <div className="min-w-0">
              <p className="font-serif font-bold text-slate-900 text-sm sm:text-base truncate">
                Vijaya Bharathi ERP
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {user.title || ROLE_LABELS[user.role] || user.role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-semibold text-slate-900">{user.name}</span>
              <span className="text-[11px] text-slate-500">
                {user.role === "parent" ? user.admissionNo : user.username}
              </span>
            </div>

            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              {ROLE_LABELS[user.role] || user.role}
            </span>

            <Link href="/">
              <span className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer">
                {isNative ? "Admin" : "Site"}
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-grow p-4 md:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          <InstallAppBanner />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-200 flex justify-around items-center z-40 px-2">
        {activeNav.map((item) => {
          const Icon = item.icon;
          const isActive = normalizedLoc === item.path;
          return (
            <Link key={item.path} href={item.path} className="flex-1">
              <div
                className={`flex flex-col items-center justify-center gap-1 py-1 cursor-pointer ${
                  isActive ? "text-primary font-semibold" : "text-slate-500"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px]">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
