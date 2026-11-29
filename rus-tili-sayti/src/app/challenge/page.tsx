"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Header from "../components/Header";
import PageHero, { HeroChip } from "../components/PageHero";
import { card, pageShell } from "../components/ui";
import {
  CHALLENGE_MIN_INVITES,
  CHALLENGE_START_ISO,
  formatCountdown,
  nextMondayTashkent,
} from "../data/challenge";
import TelegramVerifyButton from "../components/TelegramVerifyButton";

type Row = { id: string; name: string | null; image: string | null; count: number; qualified: boolean };
type Mine = { url: string | null; count: number; min: number; rank: number | null };

const MEDAL = ["🥇", "🥈", "🥉"];
const PODIUM_BG = [
  "bg-gradient-to-r from-amber-50 to-amber-50/40 ring-1 ring-amber-200",
  "bg-gradient-to-r from-slate-50 to-slate-50/40 ring-1 ring-slate-200",
  "bg-gradient-to-r from-orange-50 to-orange-50/40 ring-1 ring-orange-200",
];

const RULES = [
  {
    icon: "🔗",
    title: "Shaxsiy havolangizni oling",
    desc: "Har bir foydalanuvchiga kanalga qo'shilish uchun faqat o'ziga tegishli havola beriladi.",
  },
  {
    icon: "👥",
    title: "Do'stlaringizni kanalga taklif qiling",
    desc: "Shu havola orqali @rustili24soat kanaliga qo'shilgan har bir yangi odam sizga hisoblanadi.",
  },
  {
    icon: "🎯",
    title: `Kamida ${CHALLENGE_MIN_INVITES} ta taklif — sovrin uchun shart`,
    desc: `${CHALLENGE_MIN_INVITES} va undan ko'p taklif qilganlar orasida eng ko'pini qo'shgan 1-o'rin Telegram Premium yutadi. Teng bo'lsa, o'sha songa birinchi yetgan yutadi.`,
  },
  {
    icon: "⏳",
    title: "Hech kim yetmasa, Challenge davom etadi",
    desc: `Hafta oxirigacha hech kim ${CHALLENGE_MIN_INVITES} taga yetmasa, g'olib e'lon qilinmaydi: Challenge yana 1 hafta davom etadi, hisob saqlanadi.`,
  },
  {
    icon: "🚫",
    title: "Nimalar sanalmaydi",
    desc: "O'zingiz, kanaldan chiqib ketganlar, soxta yoki avtomatik akkauntlar. Admin qarori yakuniy.",
  },
];

export default function ChallengePage() {
  const { data: session } = useSession();
  const [items, setItems] = useState<Row[]>([]);
  const [participants, setParticipants] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mine, setMine] = useState<Mine | null>(null);
  const [mineLoading, setMineLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const loadBoard = useCallback(() => {
    fetch("/api/challenge/invite-leaderboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) {
          setItems(d.items);
          setParticipants(d.participants);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadBoard();
    fetch("/api/challenge/invite")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.ok && setMine({ url: d.url, count: d.count, min: d.min, rank: d.rank }))
      .catch(() => {})
      .finally(() => setMineLoading(false));
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [loadBoard]);

  const getLink = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/challenge/invite", { method: "POST" });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.ok) throw new Error("fail");
      setMine({ url: d.url, count: d.count, min: d.min, rank: d.rank });
    } catch {
      setError("Hozir havola yaratib bo'lmadi. Birozdan keyin qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!mine?.url) return;
    try {
      await navigator.clipboard.writeText(mine.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // nusxalab bo'lmasa, foydalanuvchi matnni qo'lda belgilaydi
    }
  };

  const startMs = new Date(CHALLENGE_START_ISO).getTime();
  const started = now >= startMs;
  const countdown = started ? formatCountdown(nextMondayTashkent().getTime() - now) : formatCountdown(startMs - now);
  const count = mine?.count ?? 0;
  const pct = Math.min(100, Math.round((count / CHALLENGE_MIN_INVITES) * 100));
  const shareText = "Rus tilini birga o'rganamiz! Telegram kanalimizga qo'shiling:";
  const shareUrl = mine?.url
    ? `https://t.me/share/url?url=${encodeURIComponent(mine.url)}&text=${encodeURIComponent(shareText)}`
    : "";

  return (
    <div className={pageShell}>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-8">
        <PageHero
          icon="🏆"
          title="Haftalik Challenge"
          desc="Telegram kanalga eng ko'p odam taklif qiling, 1-o'rin Telegram Premium yutadi!"
        >
          <HeroChip>{started ? "✅ Hozir faol" : "⏰ Dushanba kuni boshlanadi"}</HeroChip>
          <HeroChip>{started ? `⏳ Tugashiga ${countdown} qoldi` : `⏳ Boshlanishiga ${countdown} qoldi`}</HeroChip>
        </PageHero>

        {/* Sovrin banneri */}
        <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-amber-400 via-orange-400 to-rose-500 p-5 text-center text-white shadow-lg">
          <div className="pointer-events-none absolute -right-6 -top-6 text-8xl opacity-20">🎁</div>
          <p className="text-4xl">🎁</p>
          <p className="mt-2 text-sm font-bold uppercase tracking-wide text-white/80">Sovrin</p>
          <p className="mt-1 text-2xl font-extrabold">Telegram Premium</p>
          <p className="mt-1 text-sm text-white/90">
            Kanalga kamida {CHALLENGE_MIN_INVITES} ta odam taklif qilganlar orasida eng ko&apos;pini qo&apos;shgan 1-o&apos;rin egasiga.
          </p>
        </div>

        {/* Shaxsiy havola */}
        <div className={`${card} mt-4 p-5`}>
          <p className="font-extrabold text-slate-800">🔗 Sizning shaxsiy havolangiz</p>
          {mineLoading ? (
            <div className="mt-3 h-24 animate-pulse rounded-2xl bg-slate-100" />
          ) : (
            <>
              <div className="mt-3">
                <div className="flex items-baseline justify-between text-sm font-extrabold">
                  <span className="text-slate-700">
                    Takliflaringiz: <span className="text-indigo-600">{count}</span> / {CHALLENGE_MIN_INVITES}
                  </span>
                  {mine?.rank && <span className="text-xs text-slate-400">Reytingda {mine.rank}-o&apos;rin</span>}
                </div>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${count >= CHALLENGE_MIN_INVITES ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-indigo-400 to-violet-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-semibold text-slate-500">
                  {count >= CHALLENGE_MIN_INVITES
                    ? "✅ Sovrin uchun shart bajarildi! Endi eng ko'pini to'plang."
                    : `Sovrin uchun yana ${CHALLENGE_MIN_INVITES - count} ta taklif kerak.`}
                </p>
              </div>

              {mine?.url ? (
                <div className="mt-4">
                  <div className="flex items-center gap-2 rounded-xl border-2 border-indigo-200 bg-indigo-50 p-2">
                    <input
                      readOnly
                      value={mine.url}
                      onFocus={(e) => e.currentTarget.select()}
                      className="min-w-0 flex-1 bg-transparent px-2 text-sm font-bold text-indigo-900 outline-none"
                    />
                    <button
                      onClick={copy}
                      className="shrink-0 rounded-lg bg-indigo-500 px-3 py-2 text-xs font-extrabold uppercase text-white active:scale-95"
                    >
                      {copied ? "✓ Nusxalandi" : "Nusxalash"}
                    </button>
                  </div>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border-b-4 border-sky-700 bg-sky-500 py-3 text-center text-sm font-extrabold uppercase tracking-wide text-white transition hover:bg-sky-400 active:translate-y-0.5 active:border-b-2"
                  >
                    ✈️ Telegram orqali ulashish
                  </a>
                  <p className="mt-2 text-center text-xs text-slate-500">
                    Faqat shu havola orqali qo&apos;shilganlar sizga hisoblanadi. Kanal nomi orqali kirganlar sanalmaydi.
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  <button
                    onClick={getLink}
                    disabled={busy || !session?.user}
                    className="w-full rounded-xl border-b-4 border-indigo-700 bg-indigo-500 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition hover:bg-indigo-400 active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
                  >
                    {busy ? "Yaratilmoqda..." : "🔗 Havolamni olish"}
                  </button>
                  {error && <p className="mt-2 text-center text-sm font-bold text-rose-600">{error}</p>}
                </div>
              )}
            </>
          )}
        </div>

        {/* Qoidalar */}
        <div className={`${card} mt-4 p-5`}>
          <p className="font-extrabold text-slate-800">📜 Qanday ishlaydi</p>
          <div className="mt-3 space-y-3">
            {RULES.map((r, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg ring-1 ring-emerald-200">
                  {r.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-800">{r.title}</p>
                  <p className="text-sm text-slate-500">{r.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <a
              href="https://t.me/rustili24soat"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl border-b-4 border-indigo-700 bg-indigo-500 py-3 text-center text-sm font-extrabold uppercase tracking-wide text-white transition hover:bg-indigo-400 active:translate-y-0.5 active:border-b-2"
            >
              📢 Telegram kanal
            </a>
            <TelegramVerifyButton className="block w-full rounded-xl border-b-4 border-amber-600 bg-amber-500 py-3 text-center text-sm font-extrabold uppercase tracking-wide text-white transition hover:bg-amber-400 active:translate-y-0.5 active:border-b-2" />
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            Telegram obunasini tasdiqlash +500 ballni umumiy hisobga beradi (Challenge natijasiga ta&apos;sir qilmaydi).
          </p>
        </div>

        {/* Reyting */}
        <h2 className="mt-6 text-lg font-extrabold text-slate-800">
          🏅 Taklifchilar reytingi
          {participants > 0 && <span className="ml-2 text-xs font-bold text-slate-400">{participants} ta ishtirokchi</span>}
        </h2>
        <div className={`${card} mt-3 divide-y divide-slate-100`}>
          {loading && <p className="p-4 text-sm text-slate-400">Yuklanmoqda...</p>}
          {!loading && items.length === 0 && (
            <div className="p-6 text-center">
              <p className="text-3xl">🤷</p>
              <p className="mt-2 text-sm font-bold text-slate-500">Hali hech kim taklif qilmagan.</p>
              <p className="mt-1 text-sm text-slate-400">Havolangizni oling va birinchi bo&apos;ling!</p>
            </div>
          )}
          {items.map((row, i) => {
            const isMe = session?.user?.id === row.id;
            return (
              <div
                key={row.id}
                className={`flex items-center gap-3 p-4 ${isMe ? "ring-2 ring-inset ring-indigo-400" : ""} ${PODIUM_BG[i] ?? ""}`}
              >
                <span className="w-8 shrink-0 text-center text-lg font-extrabold text-slate-400">
                  {MEDAL[i] ?? `#${i + 1}`}
                </span>
                {row.image ? (
                  <Image src={row.image} alt="" width={36} height={36} className="shrink-0 rounded-full" />
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-extrabold text-white">
                    {(row.name || "?").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate font-bold text-slate-700">
                  {row.name || "Noma'lum"} {isMe && <span className="text-indigo-600">(siz)</span>}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ring-1 ${
                    row.qualified ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-50 text-slate-500 ring-slate-200"
                  }`}
                >
                  {row.qualified ? "✅ " : ""}
                  {row.count} ta
                </span>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          G&apos;olib admin tekshiruvidan keyin e&apos;lon qilinadi va u bilan bog&apos;lanib, sovrin topshiriladi.
        </p>
      </main>
    </div>
  );
}
