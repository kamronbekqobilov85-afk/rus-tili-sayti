"use client";

import SectionRating from "../components/SectionRating";
import { useState, useMemo, useEffect } from "react";
import Header from "../components/Header";
import Flashcard from "../components/Flashcard";
import WordTest from "../components/WordTest";
import PageHero, { HeroChip, SessionBar } from "../components/PageHero";
import { card, pageShell, btnPrimary, btnSecondary, btnDanger } from "../components/ui";
import { words, Word } from "../data/words";
import { recordActivity, syncXp } from "../data/stats";
import { getCategoryLabel } from "../data/categories";
import { recordResult, getDueWordIds, getSrsStats } from "../data/srs";
import { getMistakeIds, addMistake, removeMistake } from "../data/mistakes";

type Mode = "srs" | "mistakes" | "all" | "test" | string; // string = category slug

// Mavzuni o'qib chiqqani uchun +10 ball (har mavzudan bir marta; server ham tekshiradi)
const SECTION_XP = 10;
const SECTIONS_KEY = "rus-tili-sozlar-sections";

function loadSections(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SECTIONS_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}

export default function SozlarPage() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [srsWords, setSrsWords] = useState<Word[]>([]);
  const [srsStats, setSrsStats] = useState<{
    dueCount: number;
    newCount: number;
    learnedCount: number;
  } | null>(null);
  const [mistakeWords, setMistakeWords] = useState<Word[]>([]);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [index, setIndex] = useState(0);
  const [knownCount, setKnownCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [doneSections, setDoneSections] = useState<string[]>([]);
  const [sectionBonus, setSectionBonus] = useState(0);

  useEffect(() => {
    setDoneSections(loadSections());
  }, []);

  const allWordIds = useMemo(() => words.map((w) => w.id), []);

  useEffect(() => {
    setSrsStats(getSrsStats(allWordIds));
    setMistakeCount(getMistakeIds().length);
  }, [allWordIds]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const w of words) {
      counts[w.category] = (counts[w.category] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, []);

  const activeWords = useMemo(() => {
    if (mode === "srs") return srsWords;
    if (mode === "mistakes") return mistakeWords;
    if (mode === "all" || mode === null) return words;
    return words.filter((w) => w.category === mode);
  }, [mode, srsWords, mistakeWords]);

  const isFirst = index === 0;

  const checkpoints: number[] = [];
  for (let i = 0; i * 100 < activeWords.length; i++) {
    checkpoints.push(i * 100);
  }

  const handleAnswer = (known: boolean) => {
    if (known) setKnownCount((prev) => prev + 1);
    recordActivity("word", { noXp: true }); // kartochka uchun ball yo'q: faqat statistika

    const word = activeWords[index];
    if (known) {
      removeMistake(word.id);
    } else {
      addMistake(word.id);
    }
    if (mode === "srs") {
      recordResult(word.id, known);
    }

    if (index + 1 < activeWords.length) {
      setIndex((prev) => prev + 1);
    } else {
      setFinished(true);
      // Mavzuni oxirigacha o'qib chiqdi: +10 ball (har mavzudan faqat bir marta)
      const isTopic = mode !== null && !["srs", "mistakes", "all", "test"].includes(mode);
      if (isTopic && !loadSections().includes(mode as string)) {
        syncXp({ type: "section", key: mode as string });
        const next = [...loadSections(), mode as string];
        try {
          localStorage.setItem(SECTIONS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        setDoneSections(next);
        setSectionBonus(SECTION_XP);
      } else {
        setSectionBonus(0);
      }
    }
  };

  const handlePrev = () => {
    if (!isFirst) {
      setIndex((prev) => prev - 1);
    }
  };

  const handleJump = (targetIndex: number) => {
    setIndex(targetIndex);
    setFinished(false);
  };

  const restart = () => {
    setIndex(0);
    setKnownCount(0);
    setFinished(false);
  };

  const selectMode = (m: Mode | null) => {
    if (m === "srs") {
      const { dueIds, newIds } = getDueWordIds(allWordIds);
      const idsToStudy = [...dueIds, ...newIds];
      const wordsToStudy = words.filter((w) => idsToStudy.includes(w.id));
      setSrsWords(wordsToStudy);
    }
    if (m === "mistakes") {
      const ids = getMistakeIds();
      setMistakeWords(words.filter((w) => ids.includes(w.id)));
    }
    if (m === null) {
      setMistakeCount(getMistakeIds().length);
    }
    setMode(m);
    setIndex(0);
    setKnownCount(0);
    setFinished(false);
  };

  // Mode tanlanmagan bo'lsa, tanlash ekranini ko'rsatamiz
  if (mode === null) {
    const srsTotal = srsStats ? srsStats.dueCount + srsStats.newCount : 0;
    const modes = [
      {
        key: "srs" as Mode,
        icon: "🔥",
        title: "Bugungi takrorlash",
        count: srsStats ? srsTotal : null,
        hint: srsStats
          ? `${srsStats.dueCount} ta takrorlash va ${srsStats.newCount} ta yangi so'z`
          : "Unutilayotgan so'zlar o'z vaqtida qayta chiqadi",
        disabled: srsTotal === 0,
        tint: "bg-orange-50 ring-orange-200",
        accent: "text-orange-600",
      },
      {
        key: "mistakes" as Mode,
        icon: "❌",
        title: "Xatolarim",
        count: mistakeCount,
        hint: "«Bilmadim» bosgan so'zlar. «Bilaman» desangiz, ro'yxatdan chiqadi",
        disabled: mistakeCount === 0,
        tint: "bg-rose-50 ring-rose-200",
        accent: "text-rose-600",
      },
      {
        key: "all" as Mode,
        icon: "📚",
        title: "Barcha so'zlar",
        count: words.length,
        hint: "Hammasini tartib bilan, 100 tadan bo'lib ko'rib chiqing",
        disabled: false,
        tint: "bg-indigo-50 ring-indigo-200",
        accent: "text-indigo-600",
      },
    ];

    return (
      <div className={pageShell}>
        <Header />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:py-8">
          <PageHero
            icon="📚"
            title="So'zlarni yodlash"
            desc="Kartochkadagi so'zni o'qing, tarjimasini eslang va tekshiring. Har kuni ozgina — eng samarali usul."
          >
            <HeroChip>{words.length.toLocaleString("ru-RU")} ta so'z</HeroChip>
            {srsStats && <HeroChip>✅ {srsStats.learnedCount} ta o'rganilgan</HeroChip>}
          </PageHero>
        <SectionRating section="sozlar" />

          <button
            onClick={() => selectMode("test")}
            className="relative mt-6 block w-full overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-800 p-5 text-left text-white shadow-xl transition active:scale-[0.99] sm:p-6"
          >
            <div aria-hidden className="pointer-events-none absolute -right-4 -top-6 text-[110px] opacity-15">🧪</div>
            <span className="inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-950">
              ⭐ Yangi · ball yig&apos;ing
            </span>
            <span className="mt-3 block text-2xl font-extrabold sm:text-3xl">So&apos;z testi</span>
            <span className="mt-1 block max-w-md text-sm text-indigo-100">
              5 ta variantdan to&apos;g&apos;risini toping. Har bir to&apos;g&apos;ri javob <strong className="text-amber-300">+0,5 ball</strong>.
              3 xil test: 🇷🇺 ruscha → o&apos;zbekcha, 🇺🇿 o&apos;zbekcha → ruscha va 🎧 eshitib top.
            </span>
            <span className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">10–30 savol</span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">🔥 seriya</span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">mavzu tanlash</span>
            </span>
            <span className="mt-4 block rounded-2xl border-b-4 border-fuchsia-900 bg-gradient-to-r from-fuchsia-500 to-violet-500 py-3 text-center text-base font-extrabold uppercase tracking-wide shadow-lg">
              Testni boshlash →
            </span>
          </button>

          <h2 className="mt-8 text-lg font-extrabold text-slate-800">Qanday mashq qilasiz?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {modes.map((m) => (
              <button
                key={m.key}
                onClick={() => selectMode(m.key)}
                disabled={m.disabled}
                className={`${card} flex flex-col p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm`}
              >
                <span className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl ring-1 ${m.tint}`}>
                    {m.icon}
                  </span>
                  <span className="font-extrabold text-slate-800">{m.title}</span>
                </span>
                <span className={`mt-3 text-3xl font-extrabold ${m.accent}`}>
                  {m.key === "test" ? "Yangi" : (m.count ?? "–")}
                  {m.key !== "test" && <span className="ml-1 text-sm font-semibold text-slate-400">ta so'z</span>}
                </span>
                <span className="mt-1 text-sm leading-snug text-slate-500">{m.hint}</span>
              </button>
            ))}
          </div>

          <h2 className="mt-8 text-lg font-extrabold text-slate-800">Mavzu bo'yicha</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categoryCounts.map(([cat, count]) => (
              <button
                key={cat}
                onClick={() => selectMode(cat)}
                className={`${card} group flex items-center justify-between gap-2 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-extrabold text-slate-700">{getCategoryLabel(cat)}</span>
                  <span className="block text-xs font-bold text-slate-400">{count} ta so'z</span>
                  {doneSections.includes(cat) ? (
                    <span className="mt-1 inline-block rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-extrabold text-green-700">
                      ✓ +10 olingan
                    </span>
                  ) : (
                    <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-700">
                      ⭐ +10 ball
                    </span>
                  )}
                </span>
                <span className="text-slate-300 transition group-hover:text-emerald-500">→</span>
              </button>
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (mode === "test") {
    return (
      <div className={pageShell}>
        <Header />
        <WordTest onExit={() => selectMode(null)} />
      </div>
    );
  }

  if (activeWords.length === 0) {
    return (
      <div className={pageShell}>
        <Header />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-8">
          <div className={`${card} w-full p-8 text-center`}>
            <div className="mb-3 text-6xl">🎉</div>
            <p className="mb-6 text-xl font-bold text-slate-600">Hozircha bu bo'limda so'z yo'q.</p>
            <button onClick={() => selectMode(null)} className={btnPrimary}>
              Orqaga
            </button>
          </div>
        </main>
      </div>
    );
  }

  const word = activeWords[index];
  const displayTitle =
    mode === "srs"
      ? "Bugungi takrorlash"
      : mode === "mistakes"
      ? "Xatolarim"
      : mode === "all"
      ? "Barcha so'zlar"
      : getCategoryLabel(mode as string);

  return (
    <div className={pageShell}>
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-6">
        {finished ? (
          <div className={`${card} mt-6 w-full p-8 text-center`}>
            <div className="mb-3 text-7xl">🎉</div>
            <h1 className="mb-2 text-3xl font-extrabold text-slate-800">Tugatdingiz!</h1>
            <p className="mb-8 text-lg font-bold text-slate-500">
              {activeWords.length} ta so'zdan{" "}
              <span className="text-emerald-600">{knownCount}</span> tasini bilasiz
            </p>
            {sectionBonus > 0 && (
              <p className="mb-6 inline-block rounded-full bg-amber-100 px-4 py-1.5 text-sm font-extrabold text-amber-700">
                ⭐ Mavzuni o&apos;qib chiqqaningiz uchun +{sectionBonus} ball!
              </p>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button onClick={restart} className={btnPrimary}>
                Qaytadan
              </button>
              <button onClick={() => selectMode(null)} className={btnSecondary}>
                Boshqa mashq
              </button>
            </div>
          </div>
        ) : (
          <>
            <SessionBar
              current={index + 1}
              total={activeWords.length}
              onExit={() => selectMode(null)}
            />

            <p className="mt-4 text-sm font-extrabold uppercase tracking-wide text-slate-400">
              {displayTitle}
            </p>

            {checkpoints.length > 1 && (
              <div className="mt-3 flex max-w-xl flex-wrap justify-center gap-1.5">
                {checkpoints.map((cp) => (
                  <button
                    key={cp}
                    onClick={() => handleJump(cp)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ring-1 transition ${
                      index >= cp && index < cp + 100
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-300"
                        : "bg-white text-slate-400 ring-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {cp + 1}–{Math.min(cp + 100, activeWords.length)}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-5 flex w-full justify-center">
              <Flashcard key={word.id} word={word} />
            </div>

            <div className="mt-6 grid w-full grid-cols-2 gap-3">
              <button onClick={() => handleAnswer(false)} className={`${btnDanger} py-4 text-lg`}>
                Bilmadim
              </button>
              <button onClick={() => handleAnswer(true)} className={`${btnPrimary} py-4 text-lg`}>
                Bilaman
              </button>
            </div>
            <button onClick={handlePrev} disabled={isFirst} className={`${btnSecondary} mt-3 w-full`}>
              ← Oldingi so'z
            </button>
          </>
        )}
      </main>
    </div>
  );
}
