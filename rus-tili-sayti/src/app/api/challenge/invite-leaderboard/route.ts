import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { inviteStandings } from "../../../../lib/channelChallenge";
import { CHALLENGE_MIN_INVITES, CHALLENGE_START_ISO } from "../../../data/challenge";

// Kanalga taklif Challenge'i reytingi. G'olib bu yerdan avtomatik e'lon qilinmaydi:
// 1-o'rin faqat ko'rsatiladi, e'lonni admin tekshiruvdan keyin o'zi qiladi.
export async function GET() {
  const session = await auth();
  const myId = session?.user?.id;

  const standings = await inviteStandings();
  const top = standings.slice(0, 30);
  const users = await prisma.user.findMany({
    where: { id: { in: top.map((t) => t.userId) } },
    select: { id: true, name: true, image: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));

  const items = top
    .map((t) => {
      const u = byId.get(t.userId);
      return u
        ? { id: u.id, name: u.name, image: u.image, count: t.count, qualified: t.count >= CHALLENGE_MIN_INVITES }
        : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return Response.json({
    ok: true,
    items,
    min: CHALLENGE_MIN_INVITES,
    start: CHALLENGE_START_ISO,
    anyQualified: standings.some((s) => s.count >= CHALLENGE_MIN_INVITES),
    participants: standings.length,
    myId: myId ?? null,
  });
}
