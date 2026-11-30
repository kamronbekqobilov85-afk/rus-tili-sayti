"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Header from "../components/Header";
import { card, pageShell } from "../components/ui";
import {
  CHALLENGE_END_MS,
  CHALLENGE_START_MS,
  INVITE_CHALLENGE,
  challengeStatus,
  timeLeft,
} from "../data/inviteChallenge";

type Row = { id: string; name: string | null; image: string | null; app: number; channel: number; eligible: boolean };
type Data = {
  me: { id: string; app: number; channel: number; rank: number | null; referralCode: string; channelLink: string | null };
  top: Row[];
};

const SITE = "https://rus-tili-sayti.vercel.app";
const MEDAL = ["🥇", "🥈", "🥉"];

function fmtDate(ms: number): string {
  const d = new Date(ms + 5 * 60 * 60 * 1000); // Toshkent
  return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function ShareBlock({ link, text }: { link: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Havolani nusxalang:", link);
    }
  };
  return (
    <>
      <p className="mt-2 break-all rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">{link}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          onClick={copy}
          className="rounded-xl border-2 border-b-4 border-slate-200 bg-white py-2.5 text-sm font-extrabold text-slate-700 active:translate-y-0.5 active:border-b-2"
        >
          {copied ? "✅ Nusxalandi" : "🔗 Nusxalash"}
        </button>
        <a
          href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl border-b-4 border-blue-800 bg-blue-600 py-2.5 text-center text-sm font-extrabold text-white active:translate-y-0.5 active:border-b-2"
        >
          ✈️ Telegramda yuborish
        </a>
      </div>
    </>
  );
}

export default function TaklifPage() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState(false);

  const load = useCallback(() => {
    fetch("/api/invite-challenge", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setData(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    setNow(Date.now());
    load();
    // Natija o'zi yangilanib turadi
    const t = setInterval(() => {
      setNow(Date.now());
      load();
    }, 30_000);
    return () => clearInterval(t);
  }, [load]);

  const createChannelLink = async () => {
    setLinkBusy(true);
    setLinkError(false);
    try {
      const r = await fetch("/api/invite-challenge/channel-link", { method: "POST" });
      if (!r.ok) throw new Error();
      load();
    } catch {
      setLinkError(true);
    } finally {
      setLinkBusy(false);
    }
  };

  const status = now ? challengeStatus(now) : "active";
  const min = INVITE_CHALLENGE.minInvites;
  const mine = data?.me.app ?? 0;
  const progress = Math.min(100, Math.round((mine / min) * 100));
  const appLink = data ? `${SITE}/?ref=${data.me.referralCode}` : "";
  const winner = status === "ended" ? data?.top.find((r) => r.eligible) : undefined;

  return (
    <div className={pageShell}>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-8">
        {/* Bosh banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-fuchsia-800 p-6 text-white shadow-xl">
          <div aria-hidden className="pointer-events-none absolute -right-6 -top-8 text-[130px] opacity-15">🎁</div>
          <span className="inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-950">
            {INVITE_CHALLENGE.days} kunlik challenge · {fmtDate(CHALLENGE_START_MS)} – {fmtDate(CHALLENGE_END_MS - 1)}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold">Taklif qiling — {INVITE_CHALLENGE.prize} yuting!</h1>
          <p className="mt-2 max-w-md text-sm text-indigo-100">
            Kamida <strong className="text-amber-300">{min} ta do&apos;st</strong> taklif qiling. Shu shartni bajarganlar
            ichida <strong className="text-amber-300">eng ko&apos;p taklif qilgan</strong> g&apos;olib bo&apos;ladi.
          </p>
          <p className="mt-4 inline-block rounded-2xl bg-white/15 px-4 py-2 text-lg font-extrabold ring-1 ring-white/30">
            {!now
              ? "⏳ …"
              : status === "soon"
                ? `⏳ Boshlanishiga ${timeLeft(CHALLENGE_START_MS - now)}`
                : status === "active"
                  ? `⏳ Tugashiga ${timeLeft(CHALLENGE_END_MS - now)}`
                  : "🏁 Challenge tugadi"}
          </p>
        </div>

        {winner && (
          <div className="mt-4 rounded-3xl bg-gradient-to-r from-amber-400 to-orange-500 p-5 text-center text-white shadow-lg">
            <p className="text-5xl">🏆</p>
            <p className="mt-1 text-sm font-extrabold uppercase tracking-wide">G&apos;olib</p>
            <p className="text-2xl font-extrabold">{winner.name || "Noma'lum"}</p>
            <p className="font-bold">{winner.app} ta taklif</p>
          </div>
        )}
        {status === "ended" && data && !winner && (
          <p className={`${card} mt-4 p-4 text-center font-bold text-slate-600`}>
            Bu safar hech kim {min} ta taklifga yetmadi.
          </p>
        )}

        {failed && !data && (
          <p className="mt-4 rounded-2xl bg-red-50 p-4 text-center text-sm font-bold text-red-700">
            Ma&apos;lumot yuklanmadi. Sahifani yangilab ko&apos;ring.
          </p>
        )}

        {/* Mening natijam */}
        <div className={`${card} mt-4 p-5`}>
          <p className="font-extrabold text-slate-800">📊 Mening natijam</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-indigo-50 p-3">
              <p className="text-3xl font-extrabold text-indigo-700">{mine}</p>
              <p className="text-xs font-bold text-slate-500">ilovaga taklif</p>
            </div>
            <div className="rounded-2xl bg-sky-50 p-3">
              <p className="text-3xl font-extrabold text-sky-700">{data?.me.channel ?? 0}</p>
              <p className="text-xs font-bold text-slate-500">kanalga qo&apos;shildi</p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3">
              <p className="text-3xl font-extrabold text-amber-700">{data?.me.rank ? `#${data.me.rank}` : "–"}</p>
              <p className="text-xs font-bold text-slate-500">o&apos;rnim</p>
            </div>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-sm font-bold text-slate-600">
            {mine >= min
              ? "✅ Shart bajarildi! Endi eng ko'p taklif qilgan bo'lish uchun davom eting."
              : `Shartgacha yana ${min - mine} ta taklif kerak (${mine}/${min}).`}
          </p>
        </div>

        {/* 1-havola: ilova */}
        <div className={`${card} mt-4 p-5`}>
          <p className="font-extrabold text-slate-800">1️⃣ Ilovaga taklif havolam</p>
          <p className="mt-1 text-sm text-slate-500">
            G&apos;olib shu hisob bo&apos;yicha aniqlanadi. Do&apos;stingiz havola orqali kirib, <strong>yangi</strong> hisob
            bilan ro&apos;yxatdan o&apos;tsa, sizga 1 ta taklif qo&apos;shiladi (+100 ball).
          </p>
          {data ? (
            <ShareBlock link={appLink} text="Rus tilini bepul o'rganamiz! Shu havola orqali kiring:" />
          ) : (
            <div className="mt-3 h-20 animate-pulse rounded-xl bg-slate-100" />
          )}
        </div>

        {/* 2-havola: Telegram kanal */}
        <div className={`${card} mt-4 p-5`}>
          <p className="font-extrabold text-slate-800">2️⃣ Telegram kanalga taklif havolam</p>
          <p className="mt-1 text-sm text-slate-500">
            Kanalga shaxsiy havolangiz orqali qo&apos;shilganlar <strong>alohida</strong> hisoblanadi. Kanaldan chiqib
            ketgan odam hisobdan olinadi.
          </p>
          {data?.me.channelLink ? (
            <ShareBlock link={data.me.channelLink} text="Rus tili kanaliga qo'shiling:" />
          ) : (
            <button
              onClick={createChannelLink}
              disabled={linkBusy || !data}
              className="mt-3 w-full rounded-xl border-b-4 border-sky-800 bg-sky-600 py-3 font-extrabold text-white active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
            >
              {linkBusy ? "Yaratilmoqda…" : "📢 Kanal havolamni yaratish"}
            </button>
          )}
          {linkError && (
            <p className="mt-2 rounded-xl bg-amber-100 p-2.5 text-sm font-bold text-amber-900">
              Kanal havolasi hozircha ishlamayapti. Birozdan keyin qayta urinib ko&apos;ring.
            </p>
          )}
        </div>

        {/* Reyting */}
        <h2 className="mt-6 text-lg font-extrabold text-slate-800">🏅 Challenge reytingi</h2>
        <div className={`${card} mt-3 divide-y divide-slate-100`}>
          {data && data.top.length === 0 && (
            <p className="p-6 text-center text-sm font-bold text-slate-500">
              Hali hech kim taklif qilmagan. Birinchi bo&apos;ling! 🚀
            </p>
          )}
          {data?.top.map((r, i) => (
            <div key={r.id} className={`flex items-center gap-3 p-3.5 ${r.id === data.me.id ? "bg-indigo-50" : ""}`}>
              <span className="w-8 shrink-0 text-center text-lg font-extrabold text-slate-400">{MEDAL[i] ?? i + 1}</span>
              {r.image ? (
                <Image src={r.image} alt="" width={36} height={36} className="shrink-0 rounded-full" />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-extrabold text-white">
                  {(r.name || "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-slate-700">
                  {r.name || "Noma'lum"} {r.id === data.me.id && <span className="text-indigo-600">(siz)</span>}
                </span>
                <span className="block text-xs font-bold text-slate-400">
                  📢 kanal: {r.channel} {r.eligible && <span className="text-green-600">· ✅ shart bajarilgan</span>}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-indigo-100 px-3 py-1 text-sm font-extrabold text-indigo-700">
                {r.app}
              </span>
            </div>
          ))}
        </div>

        <div className={`${card} mt-4 p-5 text-sm text-slate-600`}>
          <p className="font-extrabold text-slate-800">📜 Qoidalar</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>
              Muddat: {fmtDate(CHALLENGE_START_MS)} dan {fmtDate(CHALLENGE_END_MS - 1)} gacha (Toshkent vaqti).
            </li>
            <li>
              G&apos;olib: kamida {min} ta do&apos;st taklif qilganlar ichida eng ko&apos;p taklif qilgan kishi. Teng bo&apos;lsa,
              shu natijaga oldinroq yetgan yutadi.
            </li>
            <li>Faqat shu muddatda yangi ro&apos;yxatdan o&apos;tganlar sanaladi. O&apos;zingizni taklif qilib bo&apos;lmaydi.</li>
            <li>Kanalga qo&apos;shilganlar soni alohida ko&apos;rsatiladi va g&apos;olibni aniqlashda qo&apos;shilmaydi.</li>
            <li>Soxta hisoblar aniqlansa, ishtirokchi chetlatiladi. Yakuniy qarorni admin tasdiqlaydi.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
