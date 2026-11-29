"use client";

import { useState } from "react";
import Image from "next/image";
import InstallGuide from "./InstallGuide";
import { useInstallPrompt } from "./useInstallPrompt";
import { card } from "./ui";

const SITE = "https://rus-tili-sayti.vercel.app";
const APK = `${SITE}/rus-tili.apk`;

// «Yuklab olish» bo'limi: Android fayli, o'rnatish yo'riqnomasi va do'stlarga yuborish
export default function DownloadPanel() {
  const { available, install } = useInstallPrompt();
  const [copied, setCopied] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(APK);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Havolani nusxalang:", APK);
    }
  };

  const telegramShare = `https://t.me/share/url?url=${encodeURIComponent(APK)}&text=${encodeURIComponent(
    "Rus tili ilovasi — bepul o'rganing! Android uchun yuklab oling:"
  )}`;

  return (
    <>
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-center text-white shadow-xl">
        <Image src="/logo.png" alt="" width={88} height={88} className="mx-auto drop-shadow-lg" priority />
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Ilovani yuklab oling</h1>
        <p className="mt-1 text-sm text-white/90">Bepul · bir bosishda ochiladi · hisobingiz va ballaringiz saqlanadi</p>

        <a
          href="/rus-tili.apk"
          download="Rus-tili.apk"
          className="mx-auto mt-5 flex max-w-sm items-center justify-center gap-2 rounded-2xl border-b-4 border-slate-300 bg-white px-6 py-3.5 text-base font-extrabold text-indigo-700 shadow-lg transition active:translate-y-0.5 active:border-b-2"
        >
          🤖 Android ilovasini yuklab olish
        </a>
        <p className="mt-2 text-xs text-white/75">APK fayl · 2,5 MB · Android 7 va undan yuqori</p>

        {available && (
          <button
            onClick={async () => setIosHint((await install()) === "ios")}
            className="mx-auto mt-3 flex w-full max-w-sm items-center justify-center gap-2 rounded-2xl bg-white/15 px-6 py-3 text-base font-extrabold ring-1 ring-white/40 transition active:scale-[0.98]"
          >
            📲 Shu qurilmaga o&apos;rnatish
          </button>
        )}

        {iosHint && (
          <p className="mt-2 text-sm font-bold">👇 iPhone uchun pastdagi qadamlarni bajaring.</p>
        )}

        <div className="flex justify-center">
          <InstallGuide />
        </div>
      </div>

      <div className={`${card} mt-4 p-5`}>
        <p className="font-extrabold text-slate-800">📤 Do&apos;stlaringizga yuboring</p>
        <p className="mt-1 text-sm text-slate-500">Android uchun to&apos;g&apos;ridan-to&apos;g&apos;ri yuklab olish havolasi:</p>
        <p className="mt-2 break-all rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">{APK}</p>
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
