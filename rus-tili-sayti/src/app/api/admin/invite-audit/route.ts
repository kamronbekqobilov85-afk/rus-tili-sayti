import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { CHALLENGE_START } from "../../../../lib/channelChallenge";
import { tgBotChannelStatus, tgSetWebhook } from "../../../../lib/telegram";

// Admin: kanalga taklif Challenge'i nazorati (kim nechta odam qo'shdi, shubhali holatlar)
// va botni sozlash (webhook, kanaldagi huquqlar).

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "admin";
}

const BURST_WINDOW_MS = 10 * 60 * 1000;
const BURST_COUNT = 8;

export async function GET() {
  if (!(await requireAdmin())) return Response.json({ ok: false }, { status: 401 });

  const [bot, joins] = await Promise.all([
    tgBotChannelStatus(),
    prisma.channelJoin.findMany({
      where: { joinedAt: { gte: CHALLENGE_START } },
      select: { inviterId: true, joinedAt: true, leftAt: true, status: true },
      orderBy: { joinedAt: "asc" },
      take: 20000,
    }),
  ]);

  const per = new Map<string, { total: number; valid: number; left: number; self: number; times: number[] }>();
  for (const j of joins) {
    const r = per.get(j.inviterId) ?? { total: 0, valid: 0, left: 0, self: 0, times: [] };
    r.total++;
    if (j.status === "self") r.self++;
    else if (j.leftAt) r.left++;
    else {
      r.valid++;
      r.times.push(j.joinedAt.getTime());
    }
    per.set(j.inviterId, r);
  }

  // Shubhali: 10 daqiqa ichida 8 va undan ko'p qo'shilish
  const suspicious = (times: number[]) => {
    let lo = 0;
    for (let hi = 0; hi < times.length; hi++) {
      while (times[hi] - times[lo] > BURST_WINDOW_MS) lo++;
      if (hi - lo + 1 >= BURST_COUNT) return true;
    }
    return false;
  };

  const ids = [...per.keys()];
  const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, email: true } });
  const byId = new Map(users.map((u) => [u.id, u]));

  const rows = ids
    .map((id) => {
      const r = per.get(id)!;
      const u = byId.get(id);
      return {
        id,
        name: u?.name ?? null,
        email: u?.email ?? null,
        total: r.total,
        valid: r.valid,
        left: r.left,
        self: r.self,
        suspicious: suspicious(r.times),
      };
    })
    .sort((a, b) => b.valid - a.valid)
    .slice(0, 100);

  return Response.json({ ok: true, bot, start: CHALLENGE_START.toISOString(), rows });
}

// Webhook'ni kanal a'zolari o'zgarishi (chat_member) kelishi uchun yangilash
export async function POST(req: Request) {
  if (!(await requireAdmin())) return Response.json({ ok: false }, { status: 401 });
  const origin = new URL(req.url).origin;
  const result = await tgSetWebhook(`${origin}/api/telegram/webhook`, process.env.TELEGRAM_WEBHOOK_SECRET ?? "");
  return Response.json({ ok: !!result?.ok, result });
}
