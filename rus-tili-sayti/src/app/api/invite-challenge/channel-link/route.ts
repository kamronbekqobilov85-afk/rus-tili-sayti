import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { tgCreateInviteLink } from "../../../../lib/telegram";

// Foydalanuvchi uchun kanalga shaxsiy taklif havolasi (bir marta yaratiladi)
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const userId = session.user.id;

  const existing = await prisma.channelInvite.findUnique({ where: { userId } });
  if (existing) return Response.json({ ok: true, link: existing.link });

  const link = await tgCreateInviteLink(`rt-${userId.slice(-20)}`);
  if (!link) {
    return Response.json({ ok: false, error: "bot" }, { status: 503 });
  }

  const saved = await prisma.channelInvite.upsert({
    where: { userId },
    create: { userId, link },
    update: {},
  });
  return Response.json({ ok: true, link: saved.link });
}
