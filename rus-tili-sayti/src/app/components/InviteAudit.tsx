"use client";

import { useEffect, useState } from "react";

type Row = { id: string; name: string | null; email: string | null; total: number; valid: number; left: number; self: number; suspicious: boolean };
type Data = {
  bot: { tokenSet: boolean; isAdmin: boolean; canInvite: boolean; error?: string };
  start: string;
  rows: Row[];
};

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ring-1 ${ok ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200"}`}>
      {ok ? "✅" : "❌"} {label}
    </span>
  );
}

function fetchAudit(): Promise<Data | null> {
  return fetch("/api/admin/invite-audit")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (d?.ok ? (d as Data) : null))
    .catch(() => null);
}

// Admin: kanalga taklif Challenge'i nazorati va botni sozlash
export default function InviteAudit() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchAudit().then((d) => {
      if (!alive) return;
      if (d) setData(d);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const reload = async () => {
    setLoading(true);
    const d = await fetchAudit();
    if (d) setData(d);
    setLoading(false);
  };

  const setupWebhook = async () => {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/invite-audit", { method: "POST" });
      const d = await res.json().catch(() => null);
      setMsg(d?.ok ? "✅ Webhook yangilandi" : `❌ Xatolik: ${d?.result?.description ?? "noma'lum"}`);
    } catch {
      setMsg("❌ Tarmoq xatosi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3">
      {loading && <p className="text-sm text-slate-400">Yuklanmoqda...</p>}
      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Check ok={data.bot.tokenSet} label="Bot tokeni" />
            <Check ok={data.bot.isAdmin} label="Bot kanalda admin" />
            <Check ok={data.bot.canInvite} label="Havola yaratish huquqi" />
            <button
              onClick={setupWebhook}
              disabled={busy}
              className="rounded-lg border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              {busy ? "..." : "Webhook'ni yangilash"}
            </button>
            <button onClick={reload} className="rounded-lg border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-600 hover:bg-slate-50">
              Yangilash
            </button>
          </div>
          {data.bot.error && <p className="mt-2 text-xs font-bold text-rose-600">Bot: {data.bot.error}</p>}
          {msg && <p className="mt-2 text-sm font-bold text-slate-600">{msg}</p>}
          <p className="mt-3 text-xs font-semibold text-slate-400">
            Hisob boshlanishi: {new Date(data.start).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" })}
          </p>

          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs font-extrabold uppercase text-slate-400">
                  <th className="py-1.5 pr-3">Taklifchi</th>
                  <th className="pr-3">Haqiqiy</th>
                  <th className="pr-3">Chiqib ketgan</th>
                  <th className="pr-3">O&apos;zi</th>
                  <th>Belgi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-3 text-slate-400">
                      Hali hech kim taklif qilmagan.
                    </td>
                  </tr>
                )}
                {data.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-1.5 pr-3 font-bold text-slate-700">
                      {r.name ?? "Noma'lum"}
                      <span className="block text-xs font-medium text-slate-400">{r.email}</span>
                    </td>
                    <td className="pr-3 font-extrabold text-emerald-600">{r.valid}</td>
                    <td className="pr-3 text-slate-500">{r.left}</td>
                    <td className="pr-3 text-slate-500">{r.self}</td>
                    <td>{r.suspicious && <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">⚠️ tez qo&apos;shilgan</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
