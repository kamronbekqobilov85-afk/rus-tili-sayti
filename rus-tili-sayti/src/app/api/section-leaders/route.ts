import { auth } from "../../../auth";
import { prisma } from "../../../lib/prisma";
import { sectionRankings } from "../../../lib/sectionLeaders";
import { SECTIONS } from "../../data/sections";

export const dynamic = "force-dynamic";

// Har bo'limning top-3 ligi va mening o'rnim
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const userId = session.user.id;
  const rankings = await sectionRankings();

  const ids = Array.from(new Set(SECTIONS.flatMap((s) => rankings[s.key].slice(0, 3).map((r) => r.userId))));
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, image: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));

  const sections = Object.fromEntries(
    SECTIONS.map((s) => {
      const list = rankings[s.key];
      const mine = list.findIndex((r) => r.userId === userId);
      return [
        s.key,
        {
          top: list.slice(0, 3).map((r) => ({
            name: byId.get(r.userId)?.name ?? null,
            image: byId.get(r.userId)?.image ?? null,
            xp: r.xp,
            me: r.userId === userId,
          })),
          me: mine >= 0 ? { rank: mine + 1, xp: list[mine].xp } : null,
        },
      ];
    })
  );

  return Response.json({ ok: true, sections });
}
