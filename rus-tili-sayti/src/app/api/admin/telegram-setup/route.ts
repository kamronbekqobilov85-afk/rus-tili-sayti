import { auth } from "../../../../auth";
import { tgBotStatus, tgSetWebhook } from "../../../../lib/telegram";

// Admin uchun: botning holatini tekshiradi (GET) va webhook'ni kanal a'zolik xabarlari bilan sozlaydi (POST)
async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "admin";
}

export async function GET() {
  if (!(await requireAdmin())) return Response.json({ ok: false }, { status: 401 });
  return Response.json({ ok: true, status: await tgBotStatus() });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return Response.json({ ok: false }, { status: 401 });
  const url = `${new URL(req.url).origin}/api/telegram/webhook`;
  const result = await tgSetWebhook(url, process.env.TELEGRAM_WEBHOOK_SECRET);
  return Response.json({ ok: !!result?.ok, description: result?.description ?? null, status: await tgBotStatus() });
}
