import { prisma } from "./prisma";
import { CHALLENGE_END_MS, CHALLENGE_START_MS, INVITE_CHALLENGE } from "../app/data/inviteChallenge";

export type Standing = {
  userId: string;
  name: string | null;
  email: string | null;
  image: string | null;
  app: number; // challenge davrida havola orqali ro'yxatdan o'tgan yangi foydalanuvchilar
  activeApp: number; // ulardan kamida bitta mashq qilganlari (soxta hisoblarni aniqlash uchun)
  channel: number; // shaxsiy havola orqali kanalga qo'shilib, hozir ham kanalda turganlar
  eligible: boolean;
};

type Tally = { app: number; activeApp: number; channel: number; lastAt: number };

// Reyting: avval ilovaga taklif soni, tenglikda shu songa oldinroq yetgan odam yuqorida
export async function challengeStandings(): Promise<Standing[]> {
  const range = { gte: new Date(CHALLENGE_START_MS), lt: new Date(CHALLENGE_END_MS) };

  const [invited, joins] = await Promise.all([
    prisma.user.findMany({
      where: { referredBy: { not: null }, createdAt: range },
      select: { referredBy: true, createdAt: true, xp: true },
    }),
    prisma.channelJoin.findMany({
      where: { joinedAt: range, leftAt: null },
      select: { inviterId: true },
    }),
  ]);

  const map = new Map<string, Tally>();
  const get = (id: string): Tally => {
    let v = map.get(id);
    if (!v) {
      v = { app: 0, activeApp: 0, channel: 0, lastAt: 0 };
      map.set(id, v);
    }
    return v;
  };
  for (const u of invited) {
    const v = get(u.referredBy as string);
    v.app += 1;
    if (u.xp > 0) v.activeApp += 1;
    v.lastAt = Math.max(v.lastAt, u.createdAt.getTime());
  }
  for (const j of joins) get(j.inviterId).channel += 1;

  const users = await prisma.user.findMany({
    where: { id: { in: Array.from(map.keys()) } },
    select: { id: true, name: true, email: true, image: true },
  });

  const rows = users.map((u) => ({ user: u, tally: map.get(u.id) as Tally }));
  rows.sort(
    (a, b) => b.tally.app - a.tally.app || a.tally.lastAt - b.tally.lastAt || b.tally.channel - a.tally.channel
  );

  return rows.map(({ user, tally }) => ({
    userId: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    app: tally.app,
    activeApp: tally.activeApp,
    channel: tally.channel,
    eligible: tally.app >= INVITE_CHALLENGE.minInvites,
  }));
}
