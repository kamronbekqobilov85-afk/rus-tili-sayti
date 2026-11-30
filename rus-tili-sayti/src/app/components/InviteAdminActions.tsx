"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function InviteAdminActions({
  ended,
  candidate,
  confirmed,
}: {
  ended: boolean;
  candidate: { userId: string; name: string; count: number } | null;
  confirmed: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const run = async (action: "verify" | "confirm" | "unconfirm") => {
    if (
      action === "confirm" &&
      !window.confirm(`${candidate?.name} (${candidate?.count} ta taklif) g'olib deb hammaga e'lon qilinsinmi?`)
    )
      return;
    if (action === "unconfirm" && !window.confirm("G'olib e'loni bekor qilinsinmi?")) return;
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/admin/invite-challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, userId: candidate?.userId }),
      });
      const d = await r.json();
      setMessage(d?.message ?? (d?.ok ? "Bajarildi." : "Bajarilmadi."));
      router.refresh();
    } catch {
      setMessage("Bajarilmadi. Qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        onClick={() => run("verify")}
        disabled={busy}
        className="rounded-xl bg-white px-4 py-2 text-sm font-extrabold text-slate-700 ring-1 ring-slate-200 disabled:opacity-60"
      >
        🔄 Obunalarni qayta tekshirish
      </button>
      {ended && candidate && !confirmed && (
        <button
          onClick={() => run("confirm")}
          disabled={busy}
          className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-extrabold text-white disabled:opacity-60"
        >
          🏆 G&apos;olibni tasdiqlash: {candidate.name}
        </button>
      )}
      {confirmed && (
        <button
          onClick={() => run("unconfirm")}
          disabled={busy}
          className="rounded-xl bg-red-50 px-4 py-2 text-sm font-extrabold text-red-700 ring-1 ring-red-200 disabled:opacity-60"
        >
          E&apos;lonni bekor qilish
        </button>
      )}
      {busy && <span className="text-sm font-bold text-slate-500">Kuting…</span>}
      {message && <span className="text-sm font-bold text-slate-600">{message}</span>}
    </div>
  );
}
