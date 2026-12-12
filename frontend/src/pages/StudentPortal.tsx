import React, { useEffect, useState } from "react";
import { Smartphone, Download, ShieldCheck, CheckCircle2, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ErpLoginCard } from "@/components/ErpLoginCard";
import { useScopedErpManifest } from "@/lib/erpApi";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const APK_DOWNLOAD_URL =
  "https://raw.githubusercontent.com/jyothishy94-bot/VijayaBharathiERP/main/apk/VijayaBharathiERP.apk";

export default function StudentPortal() {
  useScopedErpManifest();

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installInstructions, setInstallInstructions] = useState<string>("");

  const isIos =
    typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleAddToHomeScreen = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setInstallInstructions(
            "Vijaya Bharathi ERP added to your Home Screen! Launching it opens /erp directly."
          );
        }
        setDeferredPrompt(null);
        return;
      } catch {
        // Fallback to manual instructions
      }
    }

    if (isIos) {
      setInstallInstructions(
        "On iPhone/iPad Safari: Step 1 — Tap the Share icon at the bottom. Step 2 — Tap 'Add to Home Screen' (saves only the /erp portal)."
      );
    } else {
      setInstallInstructions(
        "On Android/Chrome: Step 1 — Tap the browser menu (⋮) or visit /erp/login. Step 2 — Tap 'Install app' or 'Add to Home screen' to save only the ERP Portal."
      );
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-5rem)]">
      {/* Light-friendly Hero Header */}
      <section className="bg-white border-b border-slate-200 py-10 md:py-12">
        <div className="container mx-auto px-4 md:px-6 max-w-6xl">
          <div className="flex flex-col gap-3 max-w-3xl">
            <span className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              Vijaya Bharathi ERP • Phase 1
            </span>
            <h1 className="font-serif text-3xl md:text-4xl font-bold text-slate-900">
              Student, Parent &amp; Staff Portal
            </h1>
            <p className="text-slate-600 text-base leading-relaxed">
              Sign in directly to Vijaya Bharathi ERP from this page using Parent/Student credentials (Admission No. + Date of Birth) or Department/Staff access, add the scoped ERP app to your Home Screen, or download the Android APK.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="py-10 container mx-auto px-4 md:px-6 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left / Main Column: Direct Dual Login */}
          <div className="lg:col-span-7">
            <ErpLoginCard />
          </div>

          {/* Right / Side Column: Scoped Add to Home Screen & APK Download */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* 1. Scoped Add ERP App to Home Screen */}
            <Card className="bg-white border-slate-200 shadow-sm rounded-2xl">
              <CardContent className="p-6 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-slate-900">
                      Add ERP App to Home Screen (Android &amp; iPhone)
                    </h2>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Installing adds <strong>only the ERP Portal and all its sub-pages</strong> (Attendance, Fees, Progress Card, Student Directory) directly to your phone&apos;s home screen with zero App Store fees—never the public school website.
                    </p>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Scoped exclusively to <code className="font-mono text-slate-800">/erp</code></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Instant standalone launch with offline shell</span>
                  </li>
                </ul>

                {installInstructions && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                    <Share className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{installInstructions}</span>
                  </div>
                )}

                <Button
                  type="button"
                  onClick={handleAddToHomeScreen}
                  className="w-full bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl h-10"
                >
                  <Smartphone className="w-4 h-4 mr-2" />
                  Add to Home Screen
                </Button>
              </CardContent>
            </Card>

            {/* 2. Download Android ERP App (APK) */}
            <Card className="bg-white border-slate-200 shadow-sm rounded-2xl">
              <CardContent className="p-6 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Download className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-slate-900">
                      Download Android ERP App (APK)
                    </h2>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      For Android users and staff who prefer installing the standalone <code className="font-mono text-slate-800">.apk</code> file (includes both Admin and full ERP features).
                    </p>
                  </div>
                </div>

                <a
                  href={APK_DOWNLOAD_URL}
                  download="VijayaBharathiERP.apk"
                  className="inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download VijayaBharathiERP.apk</span>
                </a>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
