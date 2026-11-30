import { prisma } from "../../lib/prisma";
import { challengeStandings } from "../../lib/inviteChallenge";
import {
  CHALLENGE_END_MS,
  CHALLENGE_START_MS,
  INVITE_CHALLENGE,
  challengeStatus,
  tashkentDay,
  timeLeft,
} from "../data/inviteChallenge";
import TelegramBotPanel from "./TelegramBotPanel";
import InviteAdminActions from "./InviteAdminActions";
import { card } from "./ui";

// Admin uchun: Premium challenge natijalari, tekshiruv va Telegram botni sozlash
export default async function InviteAdmin() {
  const [rows, winner, recent] = await Promise.all([
    challengeStandings(),
    prisma.challengeWinner.findUnique({ where: { id: INVITE_CHALLENGE.id } }),
    prisma.channelJoin.findMany({ orderBy: { joinedAt: "desc" }, take: 5 }),
  ]);
  const inviters = await prisma.user.findMany({
    where: { id: { in: recent.map((r) => r.inviterId) } },
    select: { id: true, name: true },
  });
  const nameOf = new Map(inviters.map((u) => [u.id, u.name || "Noma'lum"]));
  const status = challengeStatus();
  const eligible = rows.filter((r) => r.eligible);
  const top = eligible[0];

  return (
    <section className={`${card} mt-6 p-5`}>
      <h2 className="text-lg font-extrabold text-slate-800">
        🎁 Premium challenge ({tashkentDay(CHALLENGE_START_MS)} – {tashkentDay(CHALLENGE_END_MS - 1)})
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        {status === "active"
          ? `Davom etmoqda, tugashiga ${timeLeft(CHALLENGE_END_MS - Date.now())}.`
          : status === "ended"
            ? "Challenge tugagan."
            : `Boshlanishiga ${timeLeft(CHALLENGE_START_MS - Date.now())}.`}{" "}
        Shartni ({INVITE_CHALLENGE.minInvites}+) bajarganlar: <strong>{eligible.length}</strong>.
        {winner && (
          <>
            {" "}
            Tasdiqlangan g&apos;olib: <strong>{winner.name}</strong> ({winner.count}).
          </>
        )}
      </p>

      <TelegramBotPanel />

      <InviteAdminActions
        ended={status === "ended"}
        candidate={top ? { userId: top.userId, name: top.name || "Noma'lum", count: top.total } : null}
        confirmed={!!winner}
      />

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">Challenge davrida hali hech kim kanalga odam qo&apos;shmagan.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-extrabold uppercase text-slate-400">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Kim</th>
                <th className="py-2 pr-2">Jami</th>
                <th className="py-2 pr-2">Kanalda</th>
                <th className="py-2 pr-2">Bonus</th>
                <th className="py-2">Chiqib ketgan</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 30).map((r, i) => {
                const manyLeft = r.left >= 5 && r.left > r.channel;
                return (
                  <tr key={r.userId} className="border-t border-slate-100">
                    <td className="py-2 pr-2 font-bold text-slate-400">{i + 1}</td>
                    <td className="py-2 pr-2">
                      <span className="font-bold text-slate-800">
                        {r.eligible && "✅ "}
                        {r.name || "Noma'lum"}
                        {(r.burst || manyLeft) && " ⚠️"}
                      </span>
                      <span className="block text-xs text-slate-400">{r.email}</span>
                    </td>
                    <td className="py-2 pr-2 text-base font-extrabold text-indigo-700">{r.total}</td>
                    <td className="py-2 pr-2 font-bold text-sky-700">{r.channel}</td>
                    <td className="py-2 pr-2 font-bold text-amber-700">+{r.bonus}</td>
                    <td className={`py-2 font-bold ${manyLeft ? "text-red-600" : "text-slate-500"}`}>{r.left}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-400">
            ⚠️ — 10 daqiqada 10+ odam qo&apos;shilgan yoki ko&apos;pchiligi chiqib ketgan: sovrinni berishdan oldin tekshiring.
          </p>
        </div>
      )}

      <div className="mt-4 rounded-2xl bg-slate-50 p-3">
        <p className="text-sm font-extrabold text-slate-700">🧪 So&apos;nggi qo&apos;shilganlar (sinov uchun, barcha vaqt)</p>
        {recent.length === 0 ? (
          <p className="mt-1 text-sm text-slate-500">Hali hech kim shaxsiy havola orqali qo&apos;shilmagan.</p>
        ) : (
          <ul className="mt-1 space-y-0.5 text-sm text-slate-600">
            {recent.map((j) => (
              <li key={j.telegramId}>
                {new Intl.DateTimeFormat("ru-RU", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Tashkent",
                }).format(j.joinedAt)}{" "}
                — <strong>{nameOf.get(j.inviterId) ?? "Noma'lum"}</strong> havolasi orqali
                {j.leftAt ? " (chiqib ketgan)" : " ✅"}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
