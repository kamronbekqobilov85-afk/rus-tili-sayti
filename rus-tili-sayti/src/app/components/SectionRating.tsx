"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CHALLENGE_END_MS, CHALLENGE_START_MS, challengeStatus, tashkentDay } from "../data/inviteChallenge";
import LeaderCard from "./LeaderCard";
import { SECTIONS, SECTION_MIN_XP, SectionKey } from "../data/sections";

type Info = {
  top: { name: string | null; image: string | null; xp: number; me: boolean }[];
  me: { rank: number; xp: number } | null;
};

const MEDAL = ["🥇", "🥈", "🥉"];

function useSectionData() {
  const [data, setData] = useState<Record<string, Info> | null>(null);
  const [visible, setVisible] = useState(false);
  const [ended, setEnded] = useState(false);
  const [soon, setSoon] = useState(false);

  useEffect(() => {
    const now = Date.now();
    // Challenge tugagach yana 3 kun natijalar ko'rinib turadi
    if (now > CHALLENGE_END_MS + 3 * 24 * 60 * 60 * 1000) return;
    setVisible(true);
    // 1-o'rin almashsa o'zi yangilanadi
    const load = () => {
      const status = challengeStatus();
      setEnded(status === "ended");
      setSoon(status === "soon");
      if (document.visibilityState !== "visible") return;
      fetch("/api/section-leaders", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d?.ok && setData(d.sections))
        .catch(() => {});
    };
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  return { data, visible, ended, soon };
}

function Top({ info }: { info: Info | undefined }) {
  if (!info || info.top.length === 0) {
    return <p className="py-2 text-sm font-semibold text-slate-400">Hali hech kim ball olmagan. Birinchi bo&apos;ling!</p>;
  }
  return (
    <ul className="space-y-1">
      {info.top.map((r, i) => (
        <li key={i} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm ${r.me ? "bg-indigo-50" : ""}`}>
          <span className="w-6 text-center">{MEDAL[i]}</span>
          <span className="min-w-0 flex-1 truncate font-bold text-slate-700">
            {r.name || "Noma'lum"} {r.me && <span className="text-indigo-600">(siz)</span>}
          </span>
          <span className="shrink-0 font-extrabold text-indigo-600">{r.xp} ball</span>
        </li>
      ))}
      {info.me && info.me.rank > 3 && (
        <li className="px-2 pt-1 text-xs font-bold text-slate-500">
          Siz: #{info.me.rank} · {info.me.xp} ball
        </li>
      )}
    </ul>
  );
}

// Bo'lim sahifasidagi ixcham reyting (bosilganda ochiladi)
export default function SectionRating({ section }: { section: SectionKey }) {
  const { data, visible, ended, soon } = useSectionData();
  if (!visible) return null;
  const s = SECTIONS.find((x) => x.key === section)!;
  const info = data?.[section];
  const leader = info?.top[0];

  return (
    <div className="mt-3 w-full text-left">
      {leader && !soon && (
        <div className="mb-2">
          <LeaderCard
            storageKey={section}
            name={leader.name}
            image={leader.image}
            value={`${leader.xp} ball`}
            isMe={leader.me}
          />
        </div>
      )}
      <details className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-amber-200">
        <summary className="flex cursor-pointer list-none items-center gap-3">
          <span className="text-2xl">🏆</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold text-slate-800">{s.title}: challenge reytingi</span>
            <span className="block truncate text-xs font-semibold text-slate-500">
              {soon
                ? `${tashkentDay(CHALLENGE_START_MS)} dan boshlanadi`
                : !leader
                  ? "Birinchi bo'ling"
                  : info?.me
                    ? `Siz: #${info.me.rank} · ${info.me.xp} ball`
                    : "Top-3 ni ko'rish uchun bosing"}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800">
            1-o&apos;ringa +1
          </span>
        </summary>
        <div className="mt-2 border-t border-slate-100 pt-2">
          <Top info={info} />
          <p className="mt-2 text-xs text-slate-500">
            {ended ? "Challenge tugadi." : "Challenge oxirida"} 1-o&apos;rin egasiga (kamida {SECTION_MIN_XP} ball) +1
            taklif qo&apos;shiladi.{" "}
            <Link href="/taklif" className="font-bold text-indigo-600">
              Premium challenge →
            </Link>
          </p>
        </div>
      </details>
    </div>
  );
}

// Challenge sahifasidagi barcha bo'limlar yetakchilari
export function SectionBoard() {
  const { data, visible, ended } = useSectionData();
  const [open, setOpen] = useState<SectionKey | null>(null);
  if (!visible) return null;

  return (
    <>
      <h2 className="mt-6 text-lg font-extrabold text-slate-800">⭐ Bo&apos;lim yetakchilari</h2>
      <p className="mt-1 text-sm text-slate-500">
        Har bo&apos;limda 1-o&apos;rin (kamida {SECTION_MIN_XP} ball) {ended ? "" : "challenge oxirida"}{" "}
        <strong>+1 taklif</strong> oladi — xuddi kanalga bitta odam qo&apos;shgandek.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {SECTIONS.map((s) => {
          const leader = data?.[s.key]?.top[0];
          return (
            <button
              key={s.key}
              onClick={() => setOpen(open === s.key ? null : s.key)}
              className={`rounded-2xl bg-white p-3 text-left shadow-sm ring-1 transition active:scale-[0.98] ${
                open === s.key ? "ring-indigo-500" : leader?.me ? "ring-amber-400" : "ring-slate-200"
              }`}
            >
              <span className="block text-sm font-extrabold text-slate-800">
                {s.icon} {s.title}
              </span>
              <span className="mt-1 block truncate text-xs font-semibold text-slate-500">
                {leader ? `🥇 ${leader.me ? "Siz" : leader.name || "Noma'lum"} · ${leader.xp}` : "Hali bo'sh"}
              </span>
            </button>
          );
        })}
      </div>
      {open && (
        <div className="mt-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <Top info={data?.[open]} />
          <Link
            href={SECTIONS.find((s) => s.key === open)!.href}
            className="mt-2 block rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-extrabold text-white"
          >
            Bo&apos;limga o&apos;tish →
          </Link>
        </div>
      )}
    </>
  );
}
