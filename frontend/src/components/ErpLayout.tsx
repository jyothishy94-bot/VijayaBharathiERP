import React from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Bell, Power } from "lucide-react";
import { ErpUser, erpLogout } from "@/lib/erpApi";
import schoolLogo from "@assets/VBHS_IX-_D_2025-26_20260520_111509_1779255931201.jpg";

interface ErpLayoutProps {
  user: ErpUser;
  title?: string;
  showBack?: boolean;
  noticeCount?: number;
  children: React.ReactNode;
}

export function ErpLayout({
  user,
  title,
  showBack = false,
  noticeCount = 0,
  children,
}: ErpLayoutProps) {
  const [location, setLocation] = useLocation();
  const isHome = location === "/home" || location === "/";

  const handleLogout = () => {
    erpLogout();
    setLocation("/");
  };

  const handleBellClick = () => {
    if (user.role === "parent") {
      setLocation("/notices-fees");
    } else {
      setLocation("/admin/notices");
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex flex-col font-sans antialiased">
      {/* Top Chalkboard-Green App Bar */}
      <header className="sticky top-0 z-30 bg-[#244B3C] text-white px-4 py-3 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {(showBack || !isHome) && (
              <button
                type="button"
                onClick={() => setLocation("/home")}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition-colors"
                aria-label="Back to home"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <img
              src={schoolLogo}
              alt="Vijaya Bharathi ERP"
              className="w-9 h-9 rounded-xl object-contain bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-serif font-bold text-base leading-tight truncate">
                {title || "Vijaya Bharathi ERP"}
              </h1>
              <p className="text-[11px] text-amber-300 font-medium truncate">
                Madanapalle
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleBellClick}
              className="relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              aria-label="School notices"
            >
              <Bell className="w-4 h-4" />
              {noticeCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center">
                  {noticeCount > 9 ? "9+" : noticeCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="w-9 h-9 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 flex items-center justify-center transition-colors"
              aria-label="Logout"
              title="Logout"
            >
              <Power className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Mobile Content */}
      <main className="flex-grow max-w-2xl w-full mx-auto px-4 py-4 flex flex-col gap-4">
        {children}
      </main>

      {/* Bottom Pinned Chalkboard-Green Footer */}
      <footer className="sticky bottom-0 z-20 bg-[#244B3C] text-white text-center py-2.5 px-4 shadow-inner">
        <p className="text-[11px] font-semibold tracking-wide">
          Vijaya Bharathi English Medium High School
        </p>
      </footer>
    </div>
  );
}
