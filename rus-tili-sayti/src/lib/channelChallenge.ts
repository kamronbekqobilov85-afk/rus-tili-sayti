import { prisma } from "./prisma";
import { tgCreateInviteLink, tgSendMessage } from "./telegram";
import { CHALLENGE_MIN_INVITES, CHALLENGE_START_ISO } from "../app/data/challenge";

export const CHALLENGE_START = new Date(CHALLENGE_START_ISO);

const IN_CHANNEL = ["member", "administrator", "creator"];

type TgMember = { status: string; user: { id: number; is_bot?: boolean } };
export type TgChatMember = {
  chat?: { id?: number; username?: string };
  date: number;
  old_chat_member: TgMember;
  new_chat_member: TgMember;
  invite_link?: { invite_link?: string };
};

// Kanal a'zoligi o'zgarishini tushunarli ko'rinishga keltiradi (bazaga tegmaydi, sinash oson)
export function parseChatMember(cm: TgChatMember):
  | { kind: "join"; telegramId: string; link: string; at: Date }
  | { kind: "leave"; telegramId: string; at: Date }
  | { kind: "none" } {
  const was = IN_CHANNEL.includes(cm.old_chat_member?.status);
  const now = IN_CHANNEL.includes(cm.new_chat_member?.status);
  const user = cm.new_chat_member?.user;
  if (!user || user.is_bot) return { kind: "none" };
  const at = new Date(cm.date * 1000);
  if (!was && now) {
    const link = cm.invite_link?.invite_link;
    // Havolasiz (masalan, kanal nomi orqali) qo'shilganlar kim taklif qilgani noma'lum
    if (!link) return { kind: "none" };
    return { kind: "join", telegramId: String(user.id), link, at };
  }
  if (was && !now) return { kind: "leave", telegramId: String(user.id), at };
  return { kind: "none" };
}

export const validWhere = (inviterId: string) => ({
  inviterId,
  joinedAt: { gte: CHALLENGE_START },
  leftAt: null,
  status: "valid",
});

export async function countValidInvites(userId: string): Promise<number> {
  return prisma.channelJoin.count({ where: validWhere(userId) });
}

// Foydalanuvchining shaxsiy havolasi (yo'q bo'lsa Telegram'dan yangisini oladi)
export async function getOrCreateInviteLink(userId: string, displayName: string) {
  const existing = await prisma.inviteLink.findUnique({ where: { userId } });
  if (existing) return { url: existing.url };
  const made = await tgCreateInviteLink(`${displayName || "user"}`.replace(/\s+/g, "_"));
  if (!made.url) return { url: null as string | null, error: made.error };
  try {
    const row = await prisma.inviteLink.create({ data: { userId, url: made.url } });
    return { url: row.url };
  } catch {
    // Parallel so'rov oldin yaratib qo'ygan bo'lishi mumkin
    const again = await prisma.inviteLink.findUnique({ where: { userId } });
    return { url: again?.url ?? null };
  }
}

// Qo'shilgan odamni havola egasiga hisoblaydi (webhook chaqiradi)
export async function recordJoin(telegramId: string, link: string, at: Date) {
  // Telegram boshqa admin yaratgan havolani qisqartirib ("…") yuborishi mumkin; bot yaratganlari to'liq
  let row = await prisma.inviteLink.findUnique({ where: { url: link } });
  if (!row && /(…|\.\.\.)/.test(link)) {
    const prefix = link.split(/…|\.\.\./)[0];
    row = await prisma.inviteLink.findFirst({ where: { url: { startsWith: prefix } } });
  }
  if (!row) return;

  const existing = await prisma.channelJoin.findUnique({ where: { telegramId } });
  if (existing) {
    // Chiqib, o'sha havola bilan qaytgan bo'lsa, yana sanaladi; boshqa holatda takror sanalmaydi
    if (existing.leftAt && existing.inviterId === row.userId) {
      await prisma.channelJoin.update({ where: { telegramId }, data: { leftAt: null } });
    }
    return;
  }

  // O'zini o'zi taklif qilish sanalmaydi
  const selfLink = await prisma.telegramLink.findFirst({ where: { telegramId }, select: { userId: true } });
  const status = selfLink?.userId === row.userId ? "self" : "valid";

  await prisma.channelJoin.create({
    data: { telegramId, inviterId: row.userId, linkId: row.id, joinedAt: at, status },
  });

  if (status === "valid") {
    const count = await countValidInvites(row.userId);
    const owner = await prisma.telegramLink.findUnique({ where: { userId: row.userId }, select: { telegramId: true } });
    if (owner?.telegramId) {
      const left = CHALLENGE_MIN_INVITES - count;
      await tgSendMessage(
        owner.telegramId,
        left > 0
          ? `🎉 Havolangiz orqali yangi odam qo'shildi! Hozir <b>${count}</b> ta taklif. Sovrin uchun yana ${left} ta kerak.`
          : `🎉 Yangi odam qo'shildi! Sizda <b>${count}</b> ta taklif bor, sovrin uchun shart bajarildi ✅ Endi eng ko'pini to'plang!`
      );
    }
  }
}

export async function recordLeave(telegramId: string, at: Date) {
  await prisma.channelJoin.updateMany({ where: { telegramId, leftAt: null }, data: { leftAt: at } });
}

// Reyting: nechta haqiqiy taklif (chiqib ketmagan). Teng bo'lsa, o'sha songa oldin yetgan (oxirgi qo'shilishi
// oldinroq bo'lgan) yuqorida turadi.
export async function inviteStandings(limit = 500) {
  const grouped = await prisma.channelJoin.groupBy({
    by: ["inviterId"],
    where: { joinedAt: { gte: CHALLENGE_START }, leftAt: null, status: "valid" },
    _count: { _all: true },
    _max: { joinedAt: true },
    orderBy: [{ _count: { inviterId: "desc" } }, { _max: { joinedAt: "asc" } }],
    take: limit,
  });
  return grouped.map((g) => ({ userId: g.inviterId, count: g._count._all, lastAt: g._max.joinedAt }));
}
