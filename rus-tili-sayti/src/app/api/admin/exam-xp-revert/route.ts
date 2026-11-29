import { auth } from "../../../../auth";
import { previewExamXpRevert, revertExamXp } from "../../../../lib/imtihon";

// Admin: Daraja imtihoni uchun qo'shilgan ballni qaytarib olish.
// GET — kimdan qancha olinishini ko'rsatadi, POST — bajaradi.

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "admin";
}

export async function GET() {
  if (!(await requireAdmin())) return Response.json({ ok: false }, { status: 401 });
  return Response.json({ ok: true, ...(await previewExamXpRevert()) });
}

export async function POST() {
  if (!(await requireAdmin())) return Response.json({ ok: false }, { status: 401 });
  return Response.json({ ok: true, ...(await revertExamXp()) });
}
