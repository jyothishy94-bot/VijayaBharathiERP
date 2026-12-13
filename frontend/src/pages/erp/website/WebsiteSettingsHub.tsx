import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowLeft,
  Armchair,
  Bot,
  ChevronRight,
  Globe,
  Mail,
  Settings,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { ErpLayout } from "@/components/ErpLayout";
import { ErpUser, getStoredErpToken, getStoredErpUser } from "@/lib/erpApi";

export default function WebsiteSettingsHub() {
  const [, setLocation] = useLocation();
  const [user] = useState<ErpUser | null>(() => getStoredErpUser());

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/");
      return;
    }
    if (user.role === "parent") {
      setLocation("/home");
    }
  }, [user, setLocation]);

  if (!user || user.role === "parent") return null;

  const subSettings = [
    {
      title: "Admissions",
      description: "Review applications, inspect documents, approve/reject, and moderate gallery memories",
      path: "/website-settings/admissions",
      bg: "bg-[#FFF5EB]",
      iconBg: "bg-[#EA580C]",
      icon: UserCheck,
    },
    {
      title: "Seat Count",
      description: "Update class-wise seat availability and IIT Foundation capacities",
      path: "/website-settings/seats",
      bg: "bg-[#E3F2FD]",
      iconBg: "bg-[#0284C7]",
      icon: Armchair,
    },
    {
      title: "Website Messages",
      description: "Read and manage contact form inquiries submitted on the public site",
      path: "/website-settings/messages",
      bg: "bg-[#FDE8E8]",
      iconBg: "bg-[#E11D48]",
      icon: Mail,
    },
    {
      title: "Chat Settings",
      description: "Configure the VBHS AI Guide Gemini key and website knowledge data",
      path: "/website-settings/chat",
      bg: "bg-[#E8E5EC]",
      iconBg: "bg-[#6D28D9]",
      icon: Bot,
    },
    {
      title: "App & Website Settings",
      description: "Toggle Admissions Open/Closed status, closed banner message, and gallery sharing",
      path: "/website-settings/app",
      bg: "bg-[#E6EBD8]",
      iconBg: "bg-[#244B3C]",
      icon: Settings,
    },
  ];

  return (
    <ErpLayout user={user} title="Website Settings" showBack backTo="/">
      {/* Top Bar with Back Link to / */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-[#E6EBD8] text-[#244B3C] flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-serif font-bold text-base text-slate-900 truncate">
              Website Settings Hub
            </h2>
            <p className="text-xs text-slate-600 truncate">
              Manage public website tools in real time
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLocation("/")}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#244B3C] shrink-0 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
      </div>

      {user.role !== "principal" && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold">Principal Access Required</p>
            <p className="text-amber-800 mt-0.5">
              Website Settings can only be modified when signed in as the Principal account.
            </p>
          </div>
        </div>
      )}

      {/* 5 Crisp Sub-Setting Cards */}
      <div className="flex flex-col gap-3">
        {subSettings.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => setLocation(item.path)}
              className="bg-white hover:bg-slate-50/80 border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3.5 active:scale-[0.99] transition-all text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl ${item.bg} flex items-center justify-center shrink-0`}
                >
                  <div
                    className={`w-8 h-8 rounded-full ${item.iconBg} text-white flex items-center justify-center shadow-sm`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
            </button>
          );
        })}
      </div>
    </ErpLayout>
  );
}
