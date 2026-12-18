'use client';

import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Floating PWA install button that listens globally for beforeinstallprompt
 * (and supports iOS Safari instructions) while staying hidden in standalone mode.
 */
export function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

    if (isStandalone) {
      setShowInstallButton(false);
      return;
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('SW registration skipped:', err);
      });
    }

    const ua = window.navigator.userAgent;
    const isIosDevice = /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
    if (isIosDevice) {
      setIsIos(true);
      setShowInstallButton(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallButton(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowInstallButton(false);
      setShowIosGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setShowInstallButton(false);
      return;
    }
    if (isIos) {
      setShowIosGuide(true);
    }
  };

  if (!showInstallButton) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleInstallApp}
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-4 sm:left-6 z-[100] flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black uppercase italic text-xs px-5 py-3.5 rounded-full border-2 border-slate-950 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] active:scale-95 transition-all animate-bounce"
      >
        <Download className="h-4 w-4" />
        Instalar App
      </button>

      {showIosGuide && (
        <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black uppercase text-sm text-slate-900">
                Instalar Referee Elite
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="space-y-2 text-xs font-medium text-slate-700">
              <li className="flex items-center gap-2">
                <Share className="h-4 w-4 text-blue-600 shrink-0" />
                <span>1. Toca el botón <strong>Compartir</strong> en la barra del navegador.</span>
              </li>
              <li className="flex items-center gap-2">
                <PlusSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>2. Selecciona <strong>Agregar a inicio</strong>.</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
