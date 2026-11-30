"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CHALLENGE_END_MS,
  CHALLENGE_START_MS,
  INVITE_CHALLENGE,
  challengeStatus,
  timeLeft,
} from "../data/inviteChallenge";

// Challenge davom etayotgan paytda ko'rinadigan banner (tugagach yana 3 kun g'olibni ko'rish uchun)
export default function InviteBanner() {
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  if (!now || now > CHALLENGE_END_MS + 3 * 24 * 60 * 60 * 1000) return null;
  const status = challengeStatus(now);

  return (
    <Link
      href="/taklif"
      className="mt-3 block overflow-hidden rounded-2xl p-4 shadow-lg transition active:scale-[0.98]"
      style={{ background: "linear-gradient(110deg,#f59e0b,#f97316 45%,#db2777)", color: "#fff" }}
    >
      <span className="flex items-center gap-3">
        <span className="text-4xl">🎁</span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-extrabold leading-tight">
            {status === "ended" ? "Challenge g'olibini ko'ring" : `${INVITE_CHALLENGE.prize} yutib oling!`}
          </span>
          <span className="block text-sm font-semibold opacity-95">
            {status === "ended"
              ? "10 kunlik challenge tugadi"
              : `Kanalga ${INVITE_CHALLENGE.minInvites}+ odam taklif qiling`}
          </span>
          {status !== "ended" && (
            <span className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold" style={{ background: "rgba(0,0,0,.25)" }}>
              ⏳{" "}
              {status === "soon"
                ? `Boshlanishiga ${timeLeft(CHALLENGE_START_MS - now)}`
                : `${timeLeft(CHALLENGE_END_MS - now)} qoldi`}
            </span>
          )}
        </span>
        <span className="shrink-0 text-2xl font-extrabold">→</span>
      </span>
    </Link>
  );
}
