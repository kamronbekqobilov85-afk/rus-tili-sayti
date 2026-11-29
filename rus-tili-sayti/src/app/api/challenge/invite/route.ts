import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { countValidInvites, getOrCreateInviteLink, inviteStandings } from "../../../../lib/channelChallenge";
import { CHALLENGE_MIN_INVITES, CHALLENGE_START_ISO } from "../../../data/challenge";

// Foydalanuvchining shaxsiy kanal havolasi va hisobi
async function mine(userId: string) {
  const [link, count, standings] = await Promise.all([
    prisma.inviteLink.findUnique({ where: { userId }, select: { url: true } }),
    countValidInvites(userId),
    inviteStandings(),
  ]);
  const idx = standings.findIndex((s) => s.userId === userId);
  return {
    ok: true,
    url: link?.url ?? null,
    count,
    min: CHALLENGE_MIN_INVITES,
    start: CHALLENGE_START_ISO,
    rank: idx >= 0 ? idx + 1 : null,
  };
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  return Response.json(await mine(session.user.id));
}

// "Havolamni olish": bir foydalanuvchiga faqat bitta havola beriladi
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  const made = await getOrCreateInviteLink(session.user.id, session.user.name ?? "user");
  if (!made.url) return Response.json({ ok: false, error: made.error ?? "failed" }, { status: 503 });
  return Response.json(await mine(session.user.id));
}
