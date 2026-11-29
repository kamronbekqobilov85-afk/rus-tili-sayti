import { prisma } from "../../../../lib/prisma";
import { tgSendMessage, tgIsChannelMember } from "../../../../lib/telegram";
import { awardXp } from "../../../../lib/gamification";
import { XP_TELEGRAM_BONUS } from "../../../data/achievements";
import { getOrCreateInviteLink, parseChatMember, recordJoin, recordLeave } from "../../../../lib/channelChallenge";
import type { TgChatMember } from "../../../../lib/channelChallenge";

type TgUpdate = {
  chat_member?: TgChatMember;
  message?: {
    text?: string;
    chat?: { id: number };
    from?: { id: number };
  };
};

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const update = (await req.json().catch(() => null)) as TgUpdate | null;

  // Kanalga qo'shilish/chiqish: kim kimning havolasi bilan kirganini hisoblaymiz
  if (update?.chat_member) {
    const channel = (process.env.TELEGRAM_CHANNEL_USERNAME || "@rustili24soat").replace("@", "").toLowerCase();
    const uname = update.chat_member.chat?.username?.toLowerCase();
    if (!uname || uname === channel) {
      const ev = parseChatMember(update.chat_member);
      try {
        if (ev.kind === "join") await recordJoin(ev.telegramId, ev.link, ev.at);
        else if (ev.kind === "leave") await recordLeave(ev.telegramId, ev.at);
      } catch {
        // Telegram qayta yubormasligi uchun doim 200 qaytaramiz
      }
    }
    return Response.json({ ok: true });
  }

  const text = update?.message?.text?.trim() ?? "";
  const chatId = update?.message?.chat?.id;
  const fromId = update?.message?.from?.id;
  if (!chatId || !fromId) return Response.json({ ok: true });

  // /link — saytga ulangan foydalanuvchiga shaxsiy kanal havolasini beradi
  if (text.startsWith("/link")) {
    const tl = await prisma.telegramLink.findFirst({ where: { telegramId: String(fromId) }, select: { userId: true } });
    if (!tl) {
      await tgSendMessage(chatId, "Avval saytdagi Challenge sahifasidan \"Telegram orqali tasdiqlash\" tugmasini bosing, so'ng /link yozing 🙂");
      return Response.json({ ok: true });
    }
    const user = await prisma.user.findUnique({ where: { id: tl.userId }, select: { name: true } });
    const made = await getOrCreateInviteLink(tl.userId, user?.name ?? "user");
    await tgSendMessage(
      chatId,
      made.url
        ? `🔗 Sizning shaxsiy havolangiz:\n${made.url}\n\nShu havola orqali kanalga qo'shilgan har bir odam sizga hisoblanadi. Sovrin uchun kamida 15 ta kerak!`
        : "Hozir havola yaratib bo'lmadi, birozdan keyin qayta urinib ko'ring."
    );
    return Response.json({ ok: true });
  }

  if (!text.startsWith("/start")) {
    return Response.json({ ok: true });
  }

  const code = text.replace("/start", "").trim();
  if (!code) {
    await tgSendMessage(chatId, "Salom! Saytdagi \"Telegram orqali tasdiqlash\" tugmasini bosib qaytadan keling 🙂");
    return Response.json({ ok: true });
  }

  const link = await prisma.telegramLink.findUnique({ where: { linkCode: code } });
  if (!link) {
    await tgSendMessage(chatId, "Havola eskirgan yoki noto'g'ri. Saytga qaytib, qaytadan urinib ko'ring.");
    return Response.json({ ok: true });
  }

  if (link.verifiedAt) {
    await tgSendMessage(chatId, "Siz allaqachon tasdiqlangansiz ✅");
    return Response.json({ ok: true });
  }

  await prisma.telegramLink.update({
    where: { id: link.id },
    data: { telegramId: String(fromId) },
  });

  const isMember = await tgIsChannelMember(fromId);
  if (!isMember) {
    await tgSendMessage(
      chatId,
      "Avval @rustili24soat kanaliga obuna bo'ling, so'ng shu botga yana /start bosing — shunda +500 ball beriladi 🎁"
    );
    return Response.json({ ok: true });
  }

  await prisma.telegramLink.update({
    where: { id: link.id },
    data: { verifiedAt: new Date() },
  });
  await awardXp(link.userId, XP_TELEGRAM_BONUS, { isReferral: true, source: "telegram" });
  await tgSendMessage(chatId, `Tabriklaymiz! Obunangiz tasdiqlandi va +${XP_TELEGRAM_BONUS} ball berildi 🎉`);

  return Response.json({ ok: true });
}
