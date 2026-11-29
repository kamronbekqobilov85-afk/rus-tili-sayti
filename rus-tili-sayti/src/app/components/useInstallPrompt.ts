"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

// Brauzer "o'rnatish mumkin" hodisasini sahifa yuklanishi bilanoq bir marta yuboradi.
// Komponent hali ochilmagan bo'lsa ham yo'qolmasligi uchun shu yerda saqlab qo'yamiz.
let savedPrompt: BeforeInstallPromptEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    savedPrompt = e as BeforeInstallPromptEvent;
  });
  window.addEventListener("appinstalled", () => {
    savedPrompt = null;
  });
}

// PWA sifatida o'rnatish imkoniyatini kuzatadi (Android/Chrome real prompt,
// iOS Safari uchun "Bosh ekranga qo'shish" yo'riqnomasi kerakligini bildiradi)
export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [available, setAvailable] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;

    if (savedPrompt) {
      setDeferred(savedPrompt);
      setAvailable(true);
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setAvailable(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const onInstalled = () => {
      setAvailable(false);
      setDeferred(null);
    };
    window.addEventListener("appinstalled", onInstalled);

    if (isIos()) {
      setIos(true);
      setAvailable(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async (): Promise<"native" | "ios" | null> => {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      savedPrompt = null; // bir marta ishlatiladi
      setDeferred(null);
      setAvailable(false);
      return "native";
    }
    if (ios) return "ios";
    return null;
  };

  return { available, install };
}
