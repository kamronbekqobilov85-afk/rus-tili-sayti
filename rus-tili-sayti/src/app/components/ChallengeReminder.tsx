"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CHALLENGE_END_MS,
  CHALLENGE_START_MS,
  INVITE_CHALLENGE,
  challengeStatus,
  tashkentDay,
  timeLeft,
} from "../data/inviteChallenge";
import PushSubscribeButton from "./PushSubscribeButton";

const SEEN_KEY = "rus-tili-invite-popup-day";

// Premium challenge eslatmasi: kuniga bir marta chiqadi, challenge tugagach chiqmaydi
export default function ChallengeReminder() {
  const pathname = usePathname() || "/";
  const [left, setLeft] = useState("");
  const [soon, setSoon] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const now = Date.now();
    const status = challengeStatus(now);
    if (status === "ended") return;
    const today = tashkentDay(now);
    try {
      if (localStorage.getItem(SEEN_KEY) === today) return;
      localStorage.setItem(SEEN_KEY, today);
    } catch {
      // localStorage mavjud emas
    }
    setSoon(status === "soon");
    setLeft(timeLeft((status === "soon" ? CHALLENGE_START_MS : CHALLENGE_END_MS) - now));
    setShow(true);
  }, []);

  if (!show || pathname.startsWith("/taklif") || pathname.startsWith("/admin")) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={() => setShow(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl"
        style={{ background: "linear-gradient(135deg,#f59e0b,#f97316 45%,#db2777)", color: "#fff" }}
      >
        <button
          onClick={() => setShow(false)}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-lg opacity-80"
          aria-label="Yopish"
        >
          ✕
        </button>
        <p className="text-5xl">🎁</p>
        <p className="mt-3 text-xl font-extrabold">{INVITE_CHALLENGE.prize} yutib oling!</p>
        <p className="mt-1 text-sm">
          {tashkentDay(CHALLENGE_START_MS)} – {tashkentDay(CHALLENGE_END_MS - 1)} kunlari Telegram kanalimizga kamida{" "}
          <strong>{INVITE_CHALLENGE.minInvites} ta odam</strong> taklif qiling. Eng ko&apos;p taklif qilgan g&apos;olib
          bo&apos;ladi!
        </p>
        <p className="mt-2 text-sm font-extrabold">
          ⏳ {soon ? `Boshlanishiga ${left}` : `${left} qoldi`}
        </p>
        <Link
          href="/taklif"
          onClick={() => setShow(false)}
          className="mt-4 block rounded-xl py-3 text-center font-extrabold uppercase tracking-wide"
          style={{ background: "#fff", color: "#c2410c" }}
        >
          Qatnashish →
        </Link>
        <PushSubscribeButton className="mt-2 block w-full rounded-xl bg-white/15 py-2.5 text-center text-sm font-extrabold uppercase tracking-wide ring-1 ring-white/30 disabled:opacity-60" />
      </div>
    </div>
  );
}
