import { auth } from "../../../auth";
import { prisma } from "../../../lib/prisma";
import { challengeStandings } from "../../../lib/inviteChallenge";
import { INVITE_CHALLENGE } from "../../data/inviteChallenge";

export const dynamic = "force-dynamic";

// Challenge sahifasi uchun: mening natijam, havolam, reyting va tasdiqlangan g'olib (emaillar yuborilmaydi)
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const userId = session.user.id;

  const [standings, channelInvite, winner] = await Promise.all([
    challengeStandings(),
    prisma.channelInvite.findUnique({ where: { userId }, select: { link: true } }),
    prisma.challengeWinner.findUnique({
      where: { id: INVITE_CHALLENGE.id },
      select: { name: true, image: true, count: true },
    }),
  ]);

  const myIndex = standings.findIndex((s) => s.userId === userId);
  const mine = myIndex >= 0 ? standings[myIndex] : null;

  return Response.json({
    ok: true,
    me: {
      id: userId,
      isAdmin: session.user.role === "admin",
      channel: mine?.channel ?? 0,
      bonus: mine?.bonus ?? 0,
      rank: myIndex >= 0 ? myIndex + 1 : null,
      channelLink: channelInvite?.link ?? null,
    },
    winner,
    top: standings.slice(0, 20).map((s) => ({
      id: s.userId,
      name: s.name,
      image: s.image,
      channel: s.channel,
      bonus: s.bonus,
      total: s.total,
      eligible: s.eligible,
    })),
  });
}
