import React, { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Capacitor } from "@capacitor/core";
import { ArrowLeft, Shield } from "lucide-react";
import { ErpLoginCard } from "@/components/ErpLoginCard";
import { InstallAppBanner } from "@/components/InstallAppBanner";
import { getStoredErpToken, getStoredErpUser, useScopedErpManifest } from "@/lib/erpApi";
import schoolLogo from "@assets/VBHS_IX-_D_2025-26_20260520_111509_1779255931201.jpg";

export default function ErpLogin() {
  useScopedErpManifest();
  const [, setLocation] = useLocation();
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    if (getStoredErpToken() && getStoredErpUser()) {
      setLocation("/erp");
    }
  }, [setLocation]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-xl flex flex-col gap-5">
        {/* Header Brand */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={schoolLogo}
              alt="Vijaya Bharathi ERP"
              className="w-11 h-11 rounded-xl object-contain bg-white border border-slate-200 p-1 shadow-sm"
            />
            <div>
              <h1 className="font-serif font-bold text-xl text-slate-900 leading-tight">
                Vijaya Bharathi ERP
              </h1>
              <p className="text-xs text-slate-600">
                Madanapalle • Student, Parent &amp; Staff Portal
              </p>
            </div>
          </div>

          <Link href={isNative ? "/" : "/student-portal"}>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
              {isNative ? (
                <>
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  <span>Admin Desk</span>
                </>
              ) : (
                <>
                  <ArrowLeft className="w-3.5 h-3.5 text-primary" />
                  <span>Student Portal</span>
                </>
              )}
            </span>
          </Link>
        </div>

        <InstallAppBanner />

        <ErpLoginCard />
      </div>
    </div>
  );
}
