"use client";

import { useEffect, useState } from "react";

type Status = {
  token: boolean;
  bot: string | null;
  channel: string;
  isAdmin: boolean;
  canInvite: boolean;
  webhookUrl: string | null;
  tracksMembers: boolean;
  lastError: string | null;
};

// Admin: Telegram bot tayyorligini ko'rsatadi va bir bosishda sozlaydi
export default function TelegramBotPanel() {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = () => {
    fetch("/api/admin/telegram-setup", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => d?.status && setStatus(d.status))
      .catch(() => setMessage("Holatni tekshirib bo'lmadi."));
  };

  useEffect(load, []);

  const setup = async () => {
    setBusy(true);
    setMessage("");
    try {
      const d = await (await fetch("/api/admin/telegram-setup", { method: "POST" })).json();
      if (d?.status) setStatus(d.status);
      setMessage(d?.ok ? "✅ Sozlandi." : `Sozlab bo'lmadi: ${d?.description ?? "noma'lum xato"}`);
    } catch {
      setMessage("Sozlab bo'lmadi. Qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  };

  const ready = !!status && status.isAdmin && status.canInvite && status.tracksMembers;

  const line = (ok: boolean, text: string) => (
    <li className={ok ? "text-green-700" : "text-red-600"}>
      {ok ? "✅" : "❌"} {text}
    </li>
  );

  return (
    <div className={`mt-3 rounded-2xl p-3 ring-1 ${ready ? "bg-green-50 ring-green-200" : "bg-amber-50 ring-amber-200"}`}>
      <p className="text-sm font-extrabold text-slate-800">📢 Telegram kanal hisobi</p>
      {!status ? (
        <p className="mt-1 text-sm text-slate-500">Tekshirilmoqda…</p>
      ) : (
        <ul className="mt-1 space-y-0.5 text-sm font-semibold">
          {line(!!status.bot, status.bot ? `Bot: @${status.bot}` : "Bot topilmadi (TELEGRAM_BOT_TOKEN yo'q yoki noto'g'ri)")}
          {line(status.isAdmin, `Bot ${status.channel} kanalida admin`)}
          {line(status.canInvite, "Botda «Taklif havolasi yaratish» huquqi bor")}
          {line(status.tracksMembers, "Kanalga qo'shilganlarni kuzatish yoqilgan")}
          {status.lastError && <li className="text-slate-500">Oxirgi xato: {status.lastError}</li>}
        </ul>
      )}
      {status && !status.isAdmin && (
        <p className="mt-2 text-sm text-slate-600">
          Telegramda: kanal → <strong>Administratorlar</strong> → <strong>Admin qo&apos;shish</strong> → botni tanlang va
          «Havola orqali taklif qilish» huquqini yoqing. Keyin pastdagi tugmani bosing.
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          onClick={setup}
          disabled={busy}
          className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-extrabold text-white disabled:opacity-60"
        >
          {busy ? "Sozlanmoqda…" : "⚙️ Botni sozlash"}
        </button>
        <button onClick={load} className="rounded-xl bg-white px-4 py-2 text-sm font-extrabold text-slate-700 ring-1 ring-slate-200">
          Qayta tekshirish
        </button>
        {message && <span className="text-sm font-bold text-slate-600">{message}</span>}
      </div>
    </div>
  );
}
