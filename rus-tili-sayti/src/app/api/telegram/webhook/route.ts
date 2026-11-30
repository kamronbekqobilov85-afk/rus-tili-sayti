import { prisma } from "../../../../lib/prisma";
import { tgSendMessage, tgIsChannelMember, isOurChannel } from "../../../../lib/telegram";
import { awardXp } from "../../../../lib/gamification";
import { XP_TELEGRAM_BONUS } from "../../../data/achievements";

type ChatMember = { status: string; user: { id: number; is_bot?: boolean }; is_member?: boolean };

type TgUpdate = {
  chat_member?: {
    chat: { id: number; username?: string };
    old_chat_member: ChatMember;
    new_chat_member: ChatMember;
    invite_link?: { invite_link: string };
  };
  message?: {
    text?: string;
    chat?: { id: number };
    from?: { id: number };
  };
};

function inChannel(m: ChatMember): boolean {
  if (m.status === "restricted") return !!m.is_member;
  return m.status === "member" || m.status === "administrator" || m.status === "creator";
}

// Kanalga kim qo'shildi / chiqdi: shaxsiy havola egasiga alohida hisoblaymiz
async function handleChannelMember(ev: NonNullable<TgUpdate["chat_member"]>) {
  if (!isOurChannel(ev.chat) || ev.new_chat_member.user.is_bot) return;
  const telegramId = String(ev.new_chat_member.user.id);
  const was = inChannel(ev.old_chat_member);
  const is = inChannel(ev.new_chat_member);

  if (was && !is) {
    await prisma.channelJoin.updateMany({ where: { telegramId, leftAt: null }, data: { leftAt: new Date() } });
    return;
  }
  if (was || !is) return;

  // Avval hisoblangan odam qaytib kirsa, yana kanalda deb belgilaymiz (qayta sanalmaydi)
  const known = await prisma.channelJoin.findUnique({ where: { telegramId } });
  if (known) {
    await prisma.channelJoin.update({ where: { telegramId }, data: { leftAt: null } });
    return;
  }

  const link = ev.invite_link?.invite_link;
  if (!link) return;
  const invite = await prisma.channelInvite.findUnique({ where: { link } });
  if (!invite) return;

  // O'z havolasi orqali o'zi qo'shilgan bo'lsa hisoblanmaydi
  const own = await prisma.telegramLink.findUnique({ where: { userId: invite.userId }, select: { telegramId: true } });
  if (own?.telegramId === telegramId) return;

  await prisma.channelJoin.createMany({ data: [{ telegramId, inviterId: invite.userId }], skipDuplicates: true });
}

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const update = (await req.json().catch(() => null)) as TgUpdate | null;
  if (update?.chat_member) {
    await handleChannelMember(update.chat_member);
    return Response.json({ ok: true });
  }

  const text = update?.message?.text?.trim() ?? "";
  const chatId = update?.message?.chat?.id;
  const fromId = update?.message?.from?.id;
  if (!text.startsWith("/start") || !chatId || !fromId) {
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
