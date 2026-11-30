import { auth } from "../../../auth";
import { prisma } from "../../../lib/prisma";
import { ensureReferralCode } from "../../../lib/gamification";
import { challengeStandings } from "../../../lib/inviteChallenge";

export const dynamic = "force-dynamic";

// Challenge sahifasi uchun: mening natijam, havolalarim va reyting (boshqalarning emaili yuborilmaydi)
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const userId = session.user.id;

  const [standings, referralCode, channelInvite] = await Promise.all([
    challengeStandings(),
    ensureReferralCode(userId),
    prisma.channelInvite.findUnique({ where: { userId }, select: { link: true } }),
  ]);

  const myIndex = standings.findIndex((s) => s.userId === userId);
  const mine = myIndex >= 0 ? standings[myIndex] : null;

  return Response.json({
    ok: true,
    me: {
      id: userId,
      app: mine?.app ?? 0,
      channel: mine?.channel ?? 0,
      rank: myIndex >= 0 ? myIndex + 1 : null,
      referralCode,
      channelLink: channelInvite?.link ?? null,
    },
    top: standings.slice(0, 20).map((s) => ({
      id: s.userId,
      name: s.name,
      image: s.image,
      app: s.app,
      channel: s.channel,
      eligible: s.eligible,
    })),
  });
}
