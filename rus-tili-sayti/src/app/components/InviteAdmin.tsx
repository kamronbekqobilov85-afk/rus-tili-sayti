import { challengeStandings } from "../../lib/inviteChallenge";
import { INVITE_CHALLENGE, CHALLENGE_END_MS, challengeStatus, timeLeft } from "../data/inviteChallenge";
import TelegramBotPanel from "./TelegramBotPanel";
import { card } from "./ui";

// Admin uchun: 10 kunlik challenge natijalari va Telegram botni sozlash
export default async function InviteAdmin() {
  const rows = await challengeStandings();
  const status = challengeStatus();
  const eligible = rows.filter((r) => r.eligible).length;

  return (
    <section className={`${card} mt-6 p-5`}>
      <h2 className="text-lg font-extrabold text-slate-800">🎁 10 kunlik taklif challenge</h2>
      <p className="mt-1 text-sm text-slate-500">
        {status === "active"
          ? `Davom etmoqda, tugashiga ${timeLeft(CHALLENGE_END_MS - Date.now())}.`
          : status === "ended"
            ? "Challenge tugagan."
            : "Hali boshlanmagan."}{" "}
        Shartni ({INVITE_CHALLENGE.minInvites}+) bajarganlar: <strong>{eligible}</strong>.
      </p>

      <TelegramBotPanel />

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">Hali taklif yo&apos;q.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-extrabold uppercase text-slate-400">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Kim</th>
                <th className="py-2 pr-2">Taklif</th>
                <th className="py-2 pr-2">Mashq qilgan</th>
                <th className="py-2">Kanal</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 30).map((r, i) => {
                const suspicious = r.app >= 5 && r.activeApp / r.app < 0.4;
                return (
                  <tr key={r.userId} className="border-t border-slate-100">
                    <td className="py-2 pr-2 font-bold text-slate-400">{i + 1}</td>
                    <td className="py-2 pr-2">
                      <span className="font-bold text-slate-800">
                        {r.eligible && "✅ "}
                        {r.name || "Noma'lum"}
                      </span>
                      <span className="block text-xs text-slate-400">{r.email}</span>
                    </td>
                    <td className="py-2 pr-2 text-base font-extrabold text-indigo-700">{r.app}</td>
                    <td className={`py-2 pr-2 font-bold ${suspicious ? "text-red-600" : "text-slate-600"}`}>
                      {r.activeApp}
                      {suspicious && " ⚠️"}
                    </td>
                    <td className="py-2 font-bold text-sky-700">{r.channel}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-400">
            ⚠️ — taklif qilinganlarning ko&apos;pi bitta ham mashq qilmagan: soxta hisob bo&apos;lishi mumkin, sovrinni berishdan
            oldin tekshiring.
          </p>
        </div>
      )}
    </section>
  );
}
