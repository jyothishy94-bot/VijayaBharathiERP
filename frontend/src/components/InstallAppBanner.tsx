import React, { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Smartphone, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const isInstalledOrNative =
    Capacitor.isNativePlatform() ||
    (typeof window !== "undefined" &&
      (window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true));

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

  if (isInstalledOrNative || dismissed) {
    return null;
  }

  const handleInstall = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setDismissed(true);
        }
        setDeferredPrompt(null);
        return;
      } catch {
        // Fallback to instructions
      }
    }
    setShowGuide((prev) => !prev);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Install Vijaya Bharathi ERP App
            </p>
            <p className="text-xs text-slate-600">
              Adds only <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">/erp</code> to your Home Screen (never the public website).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleInstall}
            className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors"
          >
            Add ERP App to Home Screen
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Dismiss install banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="mt-1 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
          <Share className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          {isIos ? (
            <span>
              <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> in the bottom bar &rarr; select <strong>&quot;Add to Home Screen&quot;</strong>.
            </span>
          ) : (
            <span>
              <strong>Android / Chrome:</strong> Open browser menu (&vellip;) &rarr; tap <strong>&quot;Install app&quot;</strong> or <strong>&quot;Add to Home screen&quot;</strong> while on <code className="font-mono">/erp</code>.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
