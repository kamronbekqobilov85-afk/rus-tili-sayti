"use client";

import { useState } from "react";

type Preview = { users: number; totalXp: number; items: { name: string | null; xp: number }[] };

// Admin: Daraja imtihoni uchun qo'shilgan ballni qaytarib olish. Ikki bosqichli tasdiqlash.
export default function ExamXpRevertButton() {
  const [state, setState] = useState<"idle" | "loading" | "confirm" | "running" | "done" | "error">("idle");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState("");

  const load = async () => {
    setState("loading");
    try {
      const res = await fetch("/api/admin/exam-xp-revert");
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.ok) throw new Error("fail");
      setPreview(d);
      setState("confirm");
    } catch {
      setMessage("Ma'lumotni yuklab bo'lmadi");
      setState("error");
    }
  };

  const run = async () => {
    setState("running");
    try {
      const res = await fetch("/api/admin/exam-xp-revert", { method: "POST" });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.ok) throw new Error("fail");
      setMessage(`${d.users} ta foydalanuvchidan jami ${d.totalXp} ball qaytarib olindi.`);
      setState("done");
    } catch {
      setMessage("Xatolik yuz berdi");
      setState("error");
    }
  };

  if (state === "confirm" && preview) {
    return (
      <div className="mt-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
        {preview.users === 0 ? (
          <>
            <p className="text-sm font-bold text-amber-900">Qaytariladigan imtihon balli yo&apos;q.</p>
            <button
              onClick={() => setState("idle")}
              className="mt-2 rounded-xl border-b-4 border-slate-300 bg-white px-4 py-2 text-sm font-extrabold uppercase text-slate-600"
            >
              Yopish
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-bold text-amber-900">
              {preview.users} ta foydalanuvchidan jami <b>{preview.totalXp}</b> ball olinadi (umumiy va haftalik reytingdan).
              Imtihon natijasi va darajasi saqlanadi.
            </p>
            <ul className="mt-2 space-y-0.5 text-sm font-semibold text-amber-900/80">
              {preview.items.map((i, k) => (
                <li key={k}>
                  {i.name ?? "Foydalanuvchi"}: −{i.xp} ball
                </li>
              ))}
              {preview.users > preview.items.length && <li>… va yana {preview.users - preview.items.length} ta</li>}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={run}
                className="rounded-xl border-b-4 border-rose-700 bg-rose-500 px-4 py-2 text-sm font-extrabold uppercase tracking-wide text-white active:translate-y-0.5 active:border-b-2"
              >
                Ha, ballni qaytar
              </button>
              <button
                onClick={() => setState("idle")}
                className="rounded-xl border-b-4 border-slate-300 bg-white px-4 py-2 text-sm font-extrabold uppercase tracking-wide text-slate-600 active:translate-y-0.5 active:border-b-2"
              >
                Bekor qilish
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button
        onClick={load}
        disabled={state === "loading" || state === "running" || state === "done"}
        className="rounded-xl border-b-4 border-amber-700 bg-amber-500 px-4 py-2 text-sm font-extrabold uppercase tracking-wide text-white active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
      >
        {state === "loading" ? "Yuklanmoqda..." : state === "running" ? "Bajarilmoqda..." : "↩️ Imtihon ballini qaytarish"}
      </button>
      {state === "done" && <span className="text-sm font-bold text-emerald-600">✅ {message}</span>}
      {state === "error" && <span className="text-sm font-bold text-rose-600">{message}</span>}
    </div>
  );
}
