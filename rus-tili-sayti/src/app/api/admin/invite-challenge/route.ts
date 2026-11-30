import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { challengeStandings, verifyJoins } from "../../../../lib/inviteChallenge";
import { INVITE_CHALLENGE, challengeStatus } from "../../../data/inviteChallenge";

// Admin amallari: obunalarni qayta tekshirish, g'olibni tasdiqlash yoki bekor qilish
export async function POST(req: Request) {
  const session = await auth();
  if (session?.user?.role !== "admin") {
    return Response.json({ ok: false }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const action = body?.action;

  if (action === "verify") {
    const r = await verifyJoins();
    return Response.json({
      ok: true,
      message: `Tekshirildi: ${r.checked}. Chiqib ketgan: ${r.left}. Qaytgan: ${r.returned}.${
        r.unknown ? ` Javob olinmadi: ${r.unknown} (qayta urinib ko'ring).` : ""
      }`,
    });
  }

  if (action === "confirm") {
    if (challengeStatus() !== "ended") {
      return Response.json({ ok: false, message: "Challenge hali tugamagan." }, { status: 409 });
    }
    const check = await verifyJoins();
    if (check.unknown > 0) {
      return Response.json(
        { ok: false, message: "Ba'zi obunalarni tekshirib bo'lmadi. Birozdan keyin qayta urinib ko'ring." },
        { status: 503 }
      );
    }
    const top = (await challengeStandings()).find((s) => s.eligible);
    // Tugmada ko'rsatilgan odam hali ham birinchi bo'lsagina tasdiqlaymiz
    if (!top || top.userId !== body?.userId) {
      return Response.json(
        { ok: false, message: "Reyting o'zgardi. Sahifani yangilab, qayta tekshiring." },
        { status: 409 }
      );
    }
    const data = { userId: top.userId, name: top.name, image: top.image, count: top.channel };
    await prisma.challengeWinner.upsert({
      where: { id: INVITE_CHALLENGE.id },
      create: { id: INVITE_CHALLENGE.id, ...data },
      update: data,
    });
    return Response.json({ ok: true, message: "✅ G'olib tasdiqlandi va ilovada e'lon qilindi." });
  }

  if (action === "unconfirm") {
    await prisma.challengeWinner.deleteMany({ where: { id: INVITE_CHALLENGE.id } });
    return Response.json({ ok: true, message: "E'lon bekor qilindi." });
  }

  return Response.json({ ok: false }, { status: 400 });
}
