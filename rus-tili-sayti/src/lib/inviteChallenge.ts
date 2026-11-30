import { prisma } from "./prisma";
import { tgMemberState } from "./telegram";
import { CHALLENGE_END_MS, CHALLENGE_START_MS, INVITE_CHALLENGE } from "../app/data/inviteChallenge";

export type Standing = {
  userId: string;
  name: string | null;
  email: string | null;
  image: string | null;
  channel: number; // shaxsiy havola orqali qo'shilib, hozir ham kanalda turganlar
  left: number; // qo'shilib, keyin chiqib ketganlar
  burst: boolean; // 10 daqiqada 10+ odam qo'shilgan (tekshirish kerak)
  eligible: boolean;
};

const window = () => ({ gte: new Date(CHALLENGE_START_MS), lt: new Date(CHALLENGE_END_MS) });

function hasBurst(times: number[]): boolean {
  const t = [...times].sort((a, b) => a - b);
  for (let i = 9; i < t.length; i++) if (t[i] - t[i - 9] <= 10 * 60_000) return true;
  return false;
}

// Reyting: kanalga eng ko'p taklif qilgan yuqorida; tenglikda shu songa oldinroq yetgan
export async function challengeStandings(): Promise<Standing[]> {
  const joins = await prisma.channelJoin.findMany({
    where: { joinedAt: window() },
    select: { inviterId: true, joinedAt: true, leftAt: true },
  });

  const map = new Map<string, { channel: number; left: number; lastAt: number; times: number[] }>();
  for (const j of joins) {
    let v = map.get(j.inviterId);
    if (!v) {
      v = { channel: 0, left: 0, lastAt: 0, times: [] };
      map.set(j.inviterId, v);
    }
    v.times.push(j.joinedAt.getTime());
    if (j.leftAt) {
      v.left += 1;
    } else {
      v.channel += 1;
      v.lastAt = Math.max(v.lastAt, j.joinedAt.getTime());
    }
  }

  const users = await prisma.user.findMany({
    where: { id: { in: Array.from(map.keys()) } },
    select: { id: true, name: true, email: true, image: true },
  });

  const rows = users.map((user) => ({ user, v: map.get(user.id)! }));
  rows.sort((a, b) => b.v.channel - a.v.channel || a.v.lastAt - b.v.lastAt);

  return rows.map(({ user, v }) => ({
    userId: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    channel: v.channel,
    left: v.left,
    burst: hasBurst(v.times),
    eligible: v.channel >= INVITE_CHALLENGE.minInvites,
  }));
}

// Har bir qo'shilgan odam hali ham kanaldami — Telegramdan qayta so'raymiz.
// Telegram javob bermagan holatda hech narsa o'zgartirilmaydi.
export async function verifyJoins(): Promise<{ checked: number; left: number; returned: number; unknown: number }> {
  const joins = await prisma.channelJoin.findMany({
    where: { joinedAt: window() },
    select: { telegramId: true, leftAt: true },
  });
  const res = { checked: 0, left: 0, returned: 0, unknown: 0 };
  for (let i = 0; i < joins.length; i += 15) {
    await Promise.all(
      joins.slice(i, i + 15).map(async (j) => {
        const state = await tgMemberState(j.telegramId);
        if (state === null) {
          res.unknown += 1;
          return;
        }
        res.checked += 1;
        if (!state && !j.leftAt) {
          res.left += 1;
          await prisma.channelJoin.update({ where: { telegramId: j.telegramId }, data: { leftAt: new Date() } });
        } else if (state && j.leftAt) {
          res.returned += 1;
          await prisma.channelJoin.update({ where: { telegramId: j.telegramId }, data: { leftAt: null } });
        }
      })
    );
  }
  return res;
}
