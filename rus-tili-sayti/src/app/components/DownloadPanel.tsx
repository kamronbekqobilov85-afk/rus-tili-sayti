"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import InstallFlow from "./InstallFlow";
import { card } from "./ui";

const SITE = "https://rus-tili-sayti.vercel.app";
const APK = `${SITE}/rus-tili.apk`;

// «Yuklab olish» bo'limi: Android fayli, o'rnatish yo'riqnomasi va do'stlarga yuborish
export default function DownloadPanel() {
  const [copied, setCopied] = useState(false);
  const [isInstalledApp, setIsInstalledApp] = useState(true);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      document.referrer.includes("android-app://");
    setIsInstalledApp(standalone);
  }, []);

  const shareTarget = isInstalledApp ? SITE : APK;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareTarget);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Havolani nusxalang:", shareTarget);
    }
  };

  const telegramShare = `https://t.me/share/url?url=${encodeURIComponent(shareTarget)}&text=${encodeURIComponent(
    isInstalledApp
      ? "Rus tili ilovasi — bepul o'rganing! Kirib ko'ring:"
      : "Rus tili ilovasi — bepul o'rganing! Android uchun yuklab oling:"
  )}`;

  return (
    <>
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-center text-white shadow-xl">
        <Image src="/logo.png" alt="" width={88} height={88} className="mx-auto drop-shadow-lg" priority />

        {isInstalledApp ? (
          <>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Ilova o&apos;rnatilgan ✅</h1>
            <p className="mt-2 text-sm text-white/90">
              Siz allaqachon «Rus tili» rasmiy ilovasidan foydalanmoqdasiz. Barcha darslar va hisobingiz faol!
            </p>
            <div className="mt-5">
              <Link
                href="/"
                className="inline-block rounded-2xl bg-white px-6 py-3 text-sm font-extrabold text-indigo-700 shadow-md transition active:scale-95"
              >
                ← Darslarga qaytish
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Ilovani yuklab oling</h1>
            <p className="mt-1 text-sm text-white/90">Bepul · bir bosishda ochiladi · hisobingiz va ballaringiz saqlanadi</p>

            <div className="mt-5 flex justify-center">
              <InstallFlow />
            </div>
          </>
        )}
      </div>

      <div className={`${card} mt-4 p-5`}>
        <p className="font-extrabold text-slate-800">📤 Do&apos;stlaringizga yuboring</p>
        <p className="mt-1 text-sm text-slate-500">
          {isInstalledApp
            ? "Rus tilini birga o'rganish uchun sayt havolasini ulashing:"
            : "Android uchun to'g'ridan-to'g'ri yuklab olish havolasi:"}
        </p>
        <p className="mt-2 break-all rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">
          {shareTarget}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            onClick={copy}
            className="rounded-xl border-2 border-b-4 border-slate-200 bg-white py-2.5 text-sm font-extrabold text-slate-700 transition active:translate-y-0.5 active:border-b-2"
          >
            {copied ? "✅ Nusxalandi" : "🔗 Nusxalash"}
          </button>
          <a
            href={telegramShare}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border-b-4 border-blue-800 bg-blue-600 py-2.5 text-center text-sm font-extrabold text-white transition active:translate-y-0.5 active:border-b-2"
          >
            ✈️ Telegram
          </a>
        </div>
      </div>
    </>
  );
}
