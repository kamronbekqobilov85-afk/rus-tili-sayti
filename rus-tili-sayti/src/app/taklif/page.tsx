"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Header from "../components/Header";
import TelegramVerifyButton from "../components/TelegramVerifyButton";
import { SectionBoard } from "../components/SectionRating";
import LeaderCard from "../components/LeaderCard";
import { card, pageShell } from "../components/ui";
import {
  CHALLENGE_END_MS,
  CHALLENGE_START_MS,
  INVITE_CHALLENGE,
  challengeStatus,
  tashkentDay,
  timeLeft,
} from "../data/inviteChallenge";

type Row = {
  id: string;
  name: string | null;
  image: string | null;
  channel: number;
  bonus: number;
  total: number;
  eligible: boolean;
};
type Data = {
  me: { id: string; isAdmin: boolean; channel: number; bonus: number; rank: number | null; channelLink: string | null };
  winner: { name: string | null; image: string | null; count: number } | null;
  top: Row[];
};

const MEDAL = ["🥇", "🥈", "🥉"];

export default function TaklifPage() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const createLink = async () => {
    setBusy(true);
    setLinkError(false);
    try {
      const r = await fetch("/api/invite-challenge/channel-link", { method: "POST" });
      if (!r.ok) throw new Error();
      load();
    } catch {
      setLinkError(true);
    } finally {
      setBusy(false);
    }
  };

  const link = data?.me.channelLink ?? "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Havolani nusxalang:", link);
    }
  };

  const status = now ? challengeStatus(now) : "soon";
  const mine = data?.me.channel ?? 0;
  const leader = data?.top.find((r) => r.eligible);
  const myTotal = mine + (data?.me.bonus ?? 0);
  const progress = leader ? Math.min(100, Math.round((myTotal / leader.total) * 100)) : 0;
  const canGetLink = status === "active" || !!data?.me.isAdmin;
  const period = `${tashkentDay(CHALLENGE_START_MS)} – ${tashkentDay(CHALLENGE_END_MS - 1)}`;

  return (
    <div className={pageShell}>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-fuchsia-800 p-6 text-white shadow-xl">
          <div aria-hidden className="pointer-events-none absolute -right-6 -top-8 text-[130px] opacity-15">🎁</div>
          <span className="inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-950">
            {INVITE_CHALLENGE.days} kunlik challenge · {period}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold">Kanalga taklif qiling — {INVITE_CHALLENGE.prize} yuting!</h1>
          <p className="mt-2 max-w-md text-sm text-indigo-100">
            Telegram kanalimizga odam taklif qiling.{" "}
            <strong className="text-amber-300">Eng ko&apos;p qo&apos;shgan</strong> g&apos;olib bo&apos;ladi.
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

        {data?.winner && (
          <div className="mt-4 rounded-3xl bg-gradient-to-r from-amber-400 to-orange-500 p-5 text-center text-white shadow-lg">
            <p className="text-5xl">🏆</p>
            <p className="mt-1 text-sm font-extrabold uppercase tracking-wide">G&apos;olib</p>
            <p className="text-2xl font-extrabold">{data.winner.name || "Noma'lum"}</p>
            <p className="font-bold">{data.winner.count} ta taklif</p>
          </div>
        )}
        {status === "ended" && data && !data.winner && (
          <p className={`${card} mt-4 p-4 text-center font-bold text-slate-600`}>
            {data.top.some((r) => r.eligible)
              ? "Natijalar tekshirilmoqda. G'olib tez orada e'lon qilinadi."
              : "Bu safar hech kim kanalga odam qo'shmadi."}
          </p>
        )}

        {failed && !data && (
          <p className="mt-4 rounded-2xl bg-red-50 p-4 text-center text-sm font-bold text-red-700">
            Ma&apos;lumot yuklanmadi. Sahifani yangilab ko&apos;ring.
          </p>
        )}

        {status === "active" && leader && data && (
          <div className="mt-4">
            <LeaderCard
              storageKey="challenge"
              name={leader.name}
              image={leader.image}
              value={`${leader.total} ta`}
              isMe={leader.id === data.me.id}
            />
          </div>
        )}

        {/* Shaxsiy havola */}
        <div className={`${card} mt-4 p-5`}>
          <p className="font-extrabold text-slate-800">📢 Mening shaxsiy havolam</p>
          <p className="mt-1 text-sm text-slate-500">
            Faqat <strong>shu havola orqali</strong> kanalga yangi qo&apos;shilganlar sizga hisoblanadi.
          </p>
          {link ? (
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
                  href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(
                    "Rus tilini bepul o'rganamiz! Kanalga qo'shiling:"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border-b-4 border-blue-800 bg-blue-600 py-2.5 text-center text-sm font-extrabold text-white active:translate-y-0.5 active:border-b-2"
                >
                  ✈️ Yuborish
                </a>
              </div>
            </>
          ) : canGetLink ? (
            <button
              onClick={createLink}
              disabled={busy || !data}
              className="mt-3 w-full rounded-2xl border-b-4 border-sky-800 bg-sky-600 py-3.5 text-lg font-extrabold text-white active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
            >
              {busy ? "Yaratilmoqda…" : "🔗 Havolamni olish"}
            </button>
          ) : (
            <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-center text-sm font-bold text-indigo-800">
              {status === "soon"
                ? `Havola ${tashkentDay(CHALLENGE_START_MS)} kuni challenge boshlanganda ochiladi.`
                : "Challenge tugagan."}
            </p>
          )}
          {linkError && (
            <p className="mt-2 rounded-xl bg-amber-100 p-2.5 text-sm font-bold text-amber-900">
              Havola hozircha yaratilmadi. Birozdan keyin qayta urinib ko&apos;ring.
            </p>
          )}
        </div>

        {/* Mening natijam */}
        <div className={`${card} mt-4 p-5`}>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-2xl bg-sky-50 p-3">
              <p className="text-4xl font-extrabold text-sky-700">{mine}</p>
              <p className="text-xs font-bold text-slate-500">men taklif qilganlar</p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3">
              <p className="text-4xl font-extrabold text-amber-700">{data?.me.rank ? `#${data.me.rank}` : "–"}</p>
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
            {!leader
              ? "Birinchi odamni qo'shib, 1-o'ringa chiqing!"
              : leader.id === data?.me.id
                ? "👑 Siz 1-o'rindasiz! O'rningizni saqlab qoling."
                : `1-o'ringa chiqish uchun yana ${Math.max(1, leader.total - myTotal + 1)} ta kerak.`}
          </p>
          {(data?.me.bonus ?? 0) > 0 && (
            <p className="mt-1 text-sm font-bold text-amber-700">
              ⭐ Bo&apos;lim yetakchiligi: +{data?.me.bonus} (hozircha, oxirida aniqlanadi)
            </p>
          )}
        </div>

        <SectionBoard />

        {/* Reyting */}
        <h2 className="mt-6 text-lg font-extrabold text-slate-800">🏅 Reyting</h2>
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
                  📢 {r.channel}
                  {r.bonus > 0 && <span className="text-amber-600"> · ⭐ +{r.bonus} bonus</span>}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-sky-100 px-3 py-1 text-sm font-extrabold text-sky-700">
                {r.total}
              </span>
            </div>
          ))}
        </div>

        <div className={`${card} mt-4 p-5 text-sm text-slate-600`}>
          <p className="font-extrabold text-slate-800">📜 Qoidalar</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Muddat: {period} (Toshkent vaqti).</li>
            <li>
              G&apos;olib: muddat oxirida kanalga eng ko&apos;p odam qo&apos;shgan kishi (kamida 1 ta haqiqiy qo&apos;shilish).
              Teng bo&apos;lsa, shu natijaga oldinroq yetgan yutadi.
            </li>
            <li>Faqat shaxsiy havola orqali yangi qo&apos;shilgan odam sanaladi, har bir odam bir marta.</li>
            <li>
              Avvaldan obuna bo&apos;lganlar, o&apos;zingiz va kanalga havolasiz (qidiruv orqali) kirganlar sanalmaydi.
            </li>
            <li>
              Har bir bo&apos;limda 1-o&apos;rin egasiga challenge oxirida +1 taklif qo&apos;shiladi.
            </li>
            <li>Kanaldan chiqib ketgan odam hisobdan olinadi. Muddat oxirida hammasi qayta tekshiriladi.</li>
            <li>Soxta hisoblar aniqlansa, ishtirokchi chetlatiladi. G&apos;olibni admin tasdiqlaydi.</li>
          </ul>
        </div>

        {/* Kanalga o'zi obuna bo'lganlik uchun bonus */}
        <div className={`${card} mt-4 p-5`}>
          <p className="font-extrabold text-slate-800">⭐ Bonus: kanalga obuna bo&apos;ling, +500 ball oling</p>
          <a
            href={INVITE_CHALLENGE.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 block rounded-xl bg-indigo-600 py-3 text-center text-sm font-extrabold uppercase tracking-wide text-white"
          >
            📢 Kanalni ochish
          </a>
          <TelegramVerifyButton className="mt-2 block w-full rounded-xl bg-amber-500 py-3 text-center text-sm font-extrabold uppercase tracking-wide text-white disabled:opacity-60" />
        </div>
      </main>
    </div>
  );
}
