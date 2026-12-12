import React, { useState } from "react";
import { useLocation } from "wouter";
import {
  GraduationCap,
  Briefcase,
  Hash,
  Calendar,
  User,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { erpLoginParent, erpLoginStaff, ErpUser } from "@/lib/erpApi";

interface ErpLoginCardProps {
  onLoginSuccess?: (user: ErpUser) => void;
}

export function ErpLoginCard({ onLoginSuccess }: ErpLoginCardProps) {
  const [, setLocation] = useLocation();
  const [loginTab, setLoginTab] = useState<"parent" | "staff">("parent");

  // Parent / Student fields
  const [admissionNo, setAdmissionNo] = useState("");
  const [birthDate, setBirthDate] = useState("");

  // Department / Staff fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const completeLogin = (user: ErpUser) => {
    if (onLoginSuccess) {
      onLoginSuccess(user);
    }
    setLocation("/erp");
  };

  const handleParentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!admissionNo.trim() || !birthDate.trim()) {
      setErrorMsg("Please enter both Admission No. and Date of Birth.");
      return;
    }
    setIsLoading(true);
    try {
      const user = await erpLoginParent(admissionNo, birthDate);
      completeLogin(user);
    } catch (err: any) {
      setErrorMsg(err.message || "Admission Number and Date of Birth do not match our records.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!username.trim() || !password.trim()) {
      setErrorMsg("Please enter both Staff ID and Password.");
      return;
    }
    setIsLoading(true);
    try {
      const user = await erpLoginStaff(username, password);
      completeLogin(user);
    } catch (err: any) {
      setErrorMsg(err.message || "Invalid Staff ID or password.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (preset: "parent" | "teacher9d" | "principal") => {
    setErrorMsg("");
    setIsLoading(true);
    try {
      if (preset === "parent") {
        setLoginTab("parent");
        setAdmissionNo("VBHS-2601");
        setBirthDate("2012-05-14");
        const user = await erpLoginParent("VBHS-2601", "2012-05-14");
        completeLogin(user);
      } else if (preset === "teacher9d") {
        setLoginTab("staff");
        setUsername("teacher9d");
        setPassword("teach2026");
        const user = await erpLoginStaff("teacher9d", "teach2026");
        completeLogin(user);
      } else {
        setLoginTab("staff");
        setUsername("principal");
        setPassword("vbhs2026");
        const user = await erpLoginStaff("principal", "vbhs2026");
        completeLogin(user);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Demo sign-in failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-7">
      {/* Two-Tab Role Switcher */}
      <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-2 gap-1 mb-6">
        <button
          type="button"
          onClick={() => {
            setLoginTab("parent");
            setErrorMsg("");
          }}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
            loginTab === "parent"
              ? "bg-white text-primary shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Parent / Student Login</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setLoginTab("staff");
            setErrorMsg("");
          }}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
            loginTab === "staff"
              ? "bg-white text-primary shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Department / Staff Login</span>
        </button>
      </div>

      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loginTab === "parent" ? (
        <form onSubmit={handleParentSubmit} className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900">Parent &amp; Student Access</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Enter your child&apos;s Admission No. and Date of Birth to view live student records.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-primary" />
              Admission No.
            </label>
            <input
              type="text"
              required
              value={admissionNo}
              onChange={(e) => setAdmissionNo(e.target.value)}
              placeholder="e.g. VBHS-2601"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 rounded-xl text-sm text-slate-900 uppercase outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              Date of Birth (must match school records)
            </label>
            <input
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 rounded-xl text-sm text-slate-900 outline-none transition-all"
            />
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl shadow-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              "Login as Parent / Student"
            )}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleStaffSubmit} className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900">Department &amp; Staff Access</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Manage class &amp; section student directories and bulk CSV imports.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-primary" />
              Staff ID
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. principal or teacher9d"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 rounded-xl text-sm text-slate-900 outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-primary" />
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 rounded-xl text-sm text-slate-900 outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl shadow-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Signing In...
              </>
            ) : (
              "Login as Department / Staff"
            )}
          </Button>
        </form>
      )}

      {/* Quick Demo Access Bar */}
      <div className="mt-6 pt-5 border-t border-slate-200">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Quick Demo Access (Monday Demo)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleDemoLogin("parent")}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-primary/10 hover:text-primary border border-slate-200 text-xs font-medium text-slate-700 transition-colors"
          >
            Parent (VBHS-2601 • DOB 14-05-2012)
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleDemoLogin("teacher9d")}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-primary/10 hover:text-primary border border-slate-200 text-xs font-medium text-slate-700 transition-colors"
          >
            Class Teacher (9-D)
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleDemoLogin("principal")}
            className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-semibold text-amber-800 transition-colors"
          >
            Principal / Admin
          </button>
        </div>
      </div>
    </div>
  );
}
