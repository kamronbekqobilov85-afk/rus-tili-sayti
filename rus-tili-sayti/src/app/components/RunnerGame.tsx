"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine, levelName } from "../yugur/engine";
import type { Bank, Engine, Hud, Question, RunResult, Sfx } from "../yugur/engine";
import RunnerLeaderboard from "./RunnerLeaderboard";
import { card } from "./ui";

const BEST_KEY = "yugur-best";
const MUTE_KEY = "yugur-mute";
const EMPTY_BANK: Bank = { words: [], gaps: () => [] };

// Tovush effektlari: tashqi fayllarsiz, Web Audio bilan hosil qilinadi
type Note = { f: number; t: number; d: number; type?: OscillatorType; v?: number; to?: number };
const SOUNDS: Record<Sfx, Note[]> = {
  jump: [{ f: 360, to: 720, t: 0, d: 0.14, type: "square", v: 0.05 }],
  slide: [{ f: 420, to: 160, t: 0, d: 0.16, type: "sawtooth", v: 0.04 }],
  lane: [{ f: 520, to: 600, t: 0, d: 0.05, type: "triangle", v: 0.04 }],
  hit: [{ f: 160, to: 50, t: 0, d: 0.28, type: "sawtooth", v: 0.1 }],
  ok: [
    { f: 660, t: 0, d: 0.1, type: "triangle", v: 0.09 },
    { f: 880, t: 0.1, d: 0.1, type: "triangle", v: 0.09 },
    { f: 1320, t: 0.2, d: 0.2, type: "triangle", v: 0.09 },
  ],
  bad: [
    { f: 220, t: 0, d: 0.16, type: "square", v: 0.07 },
    { f: 150, t: 0.16, d: 0.26, type: "square", v: 0.07 },
  ],
  gate: [
    { f: 520, t: 0, d: 0.1, type: "sine", v: 0.08 },
    { f: 520, t: 0.16, d: 0.1, type: "sine", v: 0.08 },
  ],
  over: [
    { f: 392, t: 0, d: 0.2, type: "triangle", v: 0.09 },
    { f: 330, t: 0.2, d: 0.2, type: "triangle", v: 0.09 },
    { f: 262, t: 0.4, d: 0.4, type: "triangle", v: 0.09 },
  ],
};

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

type Phase = "menu" | "loading" | "playing" | "over";

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export default function RunnerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const bankRef = useRef<Bank | null>(null);
  const gateBarRef = useRef<HTMLDivElement>(null);
  const askBarRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<Phase>("menu");
  const [runId, setRunId] = useState(0);
  const [hud, setHud] = useState<Hud>({ score: 0, lives: 3, gates: 0 });
  const [question, setQuestion] = useState<Question | null>(null);
  const [reveal, setReveal] = useState<{ chosen: number; correct: number } | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [xpGain, setXpGain] = useState<number | null>(null);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [rank, setRank] = useState<number | null>(null);
  const [boardKey, setBoardKey] = useState(0);
  const phaseRef = useRef<Phase>("menu");
  const audioRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  const [muted, setMuted] = useState(false);

  const playSfx = useCallback((name: Sfx) => {
    if (mutedRef.current) return;
    try {
      let ac = audioRef.current;
      if (!ac) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        ac = new Ctor();
        audioRef.current = ac;
      }
      if (ac.state === "suspended") void ac.resume();
      const t0 = ac.currentTime;
      for (const n of SOUNDS[name]) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = n.type ?? "sine";
        osc.frequency.setValueAtTime(n.f, t0 + n.t);
        if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t0 + n.t + n.d);
        g.gain.setValueAtTime(0.0001, t0 + n.t);
        g.gain.exponentialRampToValueAtTime(n.v ?? 0.06, t0 + n.t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.t + n.d);
        osc.connect(g).connect(ac.destination);
        osc.start(t0 + n.t);
        osc.stop(t0 + n.t + n.d + 0.02);
      }
    } catch {
      // tovush ishlamasa ham o'yin davom etadi
    }
  }, []);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    } catch {
      // saqlab bo'lmadi
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const m = readMuted();
      mutedRef.current = m;
      setMuted(m);
    }, 0);
    return () => {
      clearTimeout(t);
      void audioRef.current?.close();
    };
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Eng yaxshi natija
  useEffect(() => {
    const t = setTimeout(() => setBest(readBest()), 0);
    return () => clearTimeout(t);
  }, []);

  // O'yinni ishga tushirish (runId o'zgarganda)
  useEffect(() => {
    if (!canvasRef.current) return;
    const demo = runId === 0;
    if (!demo && !bankRef.current) return;
    const engine = createEngine(canvasRef.current, bankRef.current ?? EMPTY_BANK, {
      sfx: playSfx,
      onHud: setHud,
      onQuestion: (q) => setQuestion(q),
      onReveal: (r) => setReveal(r),
      onGateBar: (f) => {
        if (gateBarRef.current) gateBarRef.current.style.transform = `scaleX(${f})`;
      },
      onAskBar: (f) => {
        if (askBarRef.current) askBarRef.current.style.transform = `scaleX(${f})`;
      },
      onOver: (r) => {
        setResult(r);
        const prev = readBest();
        if (r.score > prev) {
          try {
            localStorage.setItem(BEST_KEY, String(r.score));
          } catch {
            // saqlab bo'lmadi
          }
          setBest(r.score);
          setNewBest(prev > 0);
        } else {
          setNewBest(false);
        }
        // O'yin tugaganini biroz kechiktirib ko'rsatamiz — to'qnashuv ko'rinib tursin
        setTimeout(() => setPhase("over"), 650);
        // Natijani reytingga yuboramiz (serverda eng yaxshisi saqlanadi)
        if (r.score > 0) {
          fetch("/api/yugur/score", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              distance: r.distance,
              gates: r.gates,
              level: r.level,
              seconds: r.seconds,
            }),
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((d) => {
              if (d?.ok && typeof d.rank === "number") setRank(d.rank);
            })
            .catch(() => {})
            .finally(() => setBoardKey((n) => n + 1));
        }
        if (r.gates > 0) {
          fetch("/api/xp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "run", gates: r.gates }),
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((d) => setXpGain(d?.ok ? d.gained ?? null : null))
            .catch(() => setXpGain(null));
        }
      },
    }, { demo });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [runId, playSfx]);

  // O'lcham o'zgarishi va sahifadan chiqib ketganda to'xtatish
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => engineRef.current?.resize());
    ro.observe(box);
    const onVis = () => engineRef.current?.setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Klaviatura
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== "playing") return;
      const eng = engineRef.current;
      if (!eng) return;
      const k = e.key;
      let handled = true;
      if (k === "ArrowLeft" || k === "a" || k === "A") eng.input("left");
      else if (k === "ArrowRight" || k === "d" || k === "D") eng.input("right");
      else if (k === "ArrowUp" || k === "w" || k === "W" || k === " ") eng.input("jump");
      else if (k === "ArrowDown" || k === "s" || k === "S") eng.input("slide");
      else if (k >= "1" && k <= "4") eng.answer(Number(k) - 1);
      else handled = false;
      if (handled) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Surish (swipe)
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let sx = 0;
    let sy = 0;
    let active = false;
    const TH = 26;
    const down = (e: PointerEvent) => {
      active = true;
      sx = e.clientX;
      sy = e.clientY;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // e'tiborsiz
      }
    };
    const move = (e: PointerEvent) => {
      if (!active) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.abs(dx) < TH && Math.abs(dy) < TH) return;
      const eng = engineRef.current;
      if (eng) {
        if (Math.abs(dx) > Math.abs(dy)) eng.input(dx > 0 ? "right" : "left");
        else eng.input(dy > 0 ? "slide" : "jump");
      }
      sx = e.clientX;
      sy = e.clientY;
    };
    const up = () => {
      active = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  const start = useCallback(async () => {
    setPhase("loading");
    playSfx("lane"); // brauzer tovushga ruxsat berishi uchun (bosish paytida yoqiladi)
    try {
      if (!bankRef.current) {
        // Katta ma'lumotlar faqat o'yin boshlanganda yuklanadi — sahifa tez ochiladi
        const [w, g] = await Promise.all([import("../data/words"), import("../data/gaplar")]);
        const cache = new Map<number, { ru: string; uz: string }[]>();
        bankRef.current = {
          words: w.words,
          gaps: (level: number) => {
            let list = cache.get(level);
            if (!list) {
              list = g.getLevelGaps(level).map((x) => ({ ru: x.ru, uz: x.uz }));
              cache.set(level, list);
            }
            return list;
          },
        };
      }
    } catch {
      setPhase("menu");
      return;
    }
    setQuestion(null);
    setReveal(null);
    setResult(null);
    setXpGain(null);
    setRank(null);
    setHud({ score: 0, lives: 3, gates: 0 });
    setPhase("playing");
    setRunId((n) => n + 1);
  }, [playSfx]);

  const playing = phase === "playing";
  const isGap = question?.kind === "gap";

  return (
    <div className="mx-auto w-full max-w-md select-none lg:grid lg:max-w-4xl lg:grid-cols-[28rem_minmax(0,1fr)] lg:items-start lg:gap-5">
      <style>{`@keyframes poygaPop{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}`}</style>

      {/* ───── Chap ustun: o'yin ───── */}
      <div>
        <div
          ref={boxRef}
          className="relative h-[clamp(300px,46dvh,520px)] w-full overflow-hidden rounded-3xl border-2 border-white bg-sky-200 shadow-lg ring-1 ring-slate-200 lg:h-[clamp(400px,66dvh,600px)]"
        >
          <canvas ref={canvasRef} className="block h-full w-full" style={{ touchAction: "none" }} />

          {/* Tovushni o'chirish/yoqish */}
          <button
            onClick={toggleMute}
            aria-label={muted ? "Tovushni yoqish" : "Tovushni o'chirish"}
            className="absolute bottom-2 right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-base text-white backdrop-blur-sm active:scale-95"
          >
            {muted ? "🔇" : "🔊"}
          </button>

          {/* HUD */}
          {playing && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
              <div className="rounded-xl bg-black/35 px-2.5 py-1 text-base leading-none text-white backdrop-blur-sm">
                {Array.from({ length: 3 }, (_, i) => (
                  <span key={i} className={i < hud.lives ? "" : "opacity-25 grayscale"}>
                    ❤️
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <div className="rounded-xl bg-black/35 px-2.5 py-1 text-sm font-extrabold text-white backdrop-blur-sm">
                  🚪 {hud.gates}
                </div>
                <div className="min-w-[4.5rem] rounded-xl bg-black/35 px-2.5 py-1 text-right text-sm font-extrabold tabular-nums text-white backdrop-blur-sm">
                  {hud.score}
                </div>
              </div>
            </div>
          )}

          {/* Menyu */}
          {phase !== "playing" && phase !== "over" && (
            <div className="absolute inset-0 flex flex-col items-center justify-between bg-gradient-to-b from-indigo-950/80 via-slate-900/20 to-slate-950/85 p-4 text-center text-white">
              <div className="mt-1">
                <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-200 ring-1 ring-white/20 backdrop-blur-sm">
                  yugur · o&apos;rgan · g&apos;olib bo&apos;l
                </span>
                <h2 className="mt-2 text-4xl font-black leading-[0.95] tracking-tight drop-shadow-lg sm:text-5xl">
                  So&apos;z
                  <br />
                  <span className="bg-gradient-to-r from-amber-300 via-orange-300 to-rose-300 bg-clip-text text-transparent">
                    Poygasi
                  </span>
                </h2>
              </div>

              <p className="max-w-[17rem] text-sm font-bold leading-snug text-white/90 drop-shadow">
                Yuguring, eshikda ruscha tarjimani toping va hamma bilan bellashing!
              </p>

              <div className="w-full pb-1">
                <button
                  onClick={start}
                  disabled={phase === "loading"}
                  className="rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-300 to-emerald-500 px-14 py-3.5 text-lg font-black uppercase tracking-wide text-emerald-950 shadow-xl transition active:translate-y-0.5 active:border-b-2 disabled:opacity-70"
                  style={{ animation: phase === "loading" ? undefined : "poygaPop 1.8s ease-in-out infinite" }}
                >
                  {phase === "loading" ? "Yuklanmoqda..." : "▶ Boshlash"}
                </button>
                <p className="mt-2 text-[11px] font-semibold text-white/60">Kompyuterda: strelkalar yoki WASD · javob: 1–4</p>
                {best > 0 && (
                  <p className="mt-1 inline-block rounded-full bg-black/30 px-3 py-1 text-xs font-extrabold text-amber-300">
                    🏅 Rekordingiz: {best}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Natija */}
          {phase === "over" && result && (
            <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-slate-900/80 to-indigo-950/90 p-4 text-white backdrop-blur-[2px]">
              <div className="mx-auto flex min-h-full max-w-xs flex-col items-center justify-center gap-2 text-center">
                <p className="text-5xl drop-shadow">{newBest ? "🏆" : "🏁"}</p>
                <h2 className="text-xl font-black">{newBest ? "Yangi rekord!" : "Poyga tugadi"}</h2>
                <p className="text-5xl font-black tabular-nums text-amber-300 drop-shadow">{result.score}</p>
                <p className="-mt-1 text-[10px] font-bold uppercase tracking-[0.25em] text-white/50">ball</p>

                <div className="mt-1 grid w-full grid-cols-3 gap-2 text-center">
                  {[
                    [`${result.distance} m`, "masofa"],
                    [`${result.gates}`, "eshik ochildi"],
                    [`${result.level}`, "daraja"],
                  ].map(([v, l]) => (
                    <div key={l} className="rounded-xl bg-white/12 px-1 py-2 ring-1 ring-white/15">
                      <p className="text-base font-black tabular-nums">{v}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-white/55">{l}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs font-bold text-sky-200">{levelName(result.level)}</p>

                {rank !== null && (
                  <p className="rounded-full bg-amber-400/20 px-3 py-1 text-sm font-extrabold text-amber-200 ring-1 ring-amber-300/30">
                    🏅 Reytingda {rank}-o&apos;rin
                  </p>
                )}
                {xpGain !== null && xpGain > 0 && <p className="text-base font-extrabold text-emerald-300">+{xpGain} ball hisobingizga</p>}

                {result.mistakes.length > 0 && (
                  <div className="mt-1 w-full rounded-xl bg-white/10 p-2.5 text-left text-sm ring-1 ring-white/10">
                    <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-white/55">Xatolar: eslab qoling</p>
                    <ul className="space-y-1.5">
                      {result.mistakes.slice(0, 4).map((m, i) => (
                        <li key={i}>
                          <span className="font-bold">{m.prompt}</span>
                          <span className="text-white/50"> → </span>
                          <span className="font-semibold text-emerald-300">{m.correct}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <button
                  onClick={start}
                  className="mt-2 w-full rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-b from-emerald-300 to-emerald-500 py-3 text-base font-black uppercase tracking-wide text-emerald-950 shadow-lg transition active:translate-y-0.5 active:border-b-2"
                >
                  ↻ Yana o&apos;ynash
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Pastki panel: savol yoki ko'rsatma */}
        <div className={`${card} mt-3 p-3.5`} style={{ minHeight: 168 }}>
          {playing && question ? (
            <div>
              {question.bonus && (
                <div className="mb-2 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 px-3 py-1.5 text-center text-sm font-black text-amber-900 shadow-sm ring-1 ring-amber-400">
                  <span>🌟</span> BONUS ESHIK: bu javob uchun ball ×2! <span>🌟</span>
                </div>
              )}
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  ref={askBarRef}
                  className="h-full origin-left rounded-full bg-gradient-to-r from-amber-400 to-rose-400"
                  style={{ transform: "scaleX(1)" }}
                />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <p className={`break-words font-extrabold text-slate-800 ${isGap ? "text-lg leading-snug" : "text-2xl"}`}>
                  {question.prompt}
                </p>
                {question.hint && <span className="shrink-0 text-xs font-bold text-slate-400">[{question.hint}]</span>}
              </div>
              <div className={`mt-2.5 grid gap-2 ${isGap ? "grid-cols-1" : "grid-cols-2"}`}>
                {question.options.map((opt, i) => {
                  let cls = "border-slate-200 bg-white text-slate-700 active:bg-slate-100";
                  if (reveal) {
                    if (i === reveal.correct) cls = "border-emerald-500 bg-emerald-50 text-emerald-700";
                    else if (i === reveal.chosen) cls = "border-rose-500 bg-rose-50 text-rose-600";
                    else cls = "border-slate-200 bg-white text-slate-400";
                  }
                  return (
                    <button
                      key={i}
                      disabled={!!reveal}
                      onClick={() => engineRef.current?.answer(i)}
                      className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-sm font-bold transition ${cls}`}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-extrabold text-slate-500">
                        {i + 1}
                      </span>
                      <span className="min-w-0 break-words">{opt}</span>
                    </button>
                  );
                })}
              </div>
              {reveal && (
                <p className={`mt-2 text-sm font-extrabold ${reveal.chosen === reveal.correct ? "text-emerald-600" : "text-rose-600"}`}>
                  {reveal.chosen === reveal.correct
                    ? question.bonus
                      ? "✅ To'g'ri! Ball ×2: +100! Eshik ochilmoqda..."
                      : "✅ To'g'ri! Eshik ochilmoqda..."
                    : reveal.chosen < 0
                      ? "⏰ Vaqt tugadi: bitta jon ketdi"
                      : "❌ Xato: bitta jon ketdi"}
                </p>
              )}
            </div>
          ) : playing ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Keyingi eshik</p>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  ref={gateBarRef}
                  className="h-full origin-left rounded-full bg-gradient-to-r from-sky-400 to-indigo-500"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs font-bold text-slate-500">
                <div className="rounded-xl bg-slate-50 p-2">
                  <p className="text-xl">↔️</p>
                  <p>Yo&apos;lak</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <p className="text-xl">⬆️</p>
                  <p>Sakrash</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <p className="text-xl">⬇️</p>
                  <p>Egilish</p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-slate-400">Qanday o&apos;ynaladi</p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                {[
                  ["🏃", "Yuguring", "To'siqlardan sakrab, egilib, yo'lakni almashtirib o'ting", "bg-emerald-50 text-emerald-700"],
                  ["🚪", "Eshik oching", "Tarjimani toping. Har 5-eshikda ball ×2!", "bg-amber-50 text-amber-700"],
                  ["🏆", "G'olib bo'ling", "Ball yig'ing va peshqadamlar ro'yxatiga kiring", "bg-violet-50 text-violet-700"],
                ].map(([icon, title, text, tone]) => (
                  <div key={title} className={`rounded-xl p-2.5 ${tone}`}>
                    <p className="text-2xl">{icon}</p>
                    <p className="mt-0.5 text-xs font-black">{title}</p>
                    <p className="mt-0.5 text-[10.5px] font-semibold leading-snug opacity-80">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ───── O'ng ustun: reyting ───── */}
      <div className="lg:sticky lg:top-20">
        <RunnerLeaderboard refreshKey={boardKey} />
      </div>
    </div>
  );
}
