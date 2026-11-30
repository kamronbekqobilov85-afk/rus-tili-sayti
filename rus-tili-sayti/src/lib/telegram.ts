const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHANNEL = process.env.TELEGRAM_CHANNEL_USERNAME || "@rustili24soat";

function api(method: string) {
  return `https://api.telegram.org/bot${BOT_TOKEN}/${method}`;
}

export async function tgSendMessage(chatId: string | number, text: string) {
  if (!BOT_TOKEN) return;
  try {
    await fetch(api("sendMessage"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
  } catch {
    // xabar yuborilmasa ham oqim davom etadi
  }
}

export async function tgIsChannelMember(telegramUserId: string | number): Promise<boolean> {
  if (!BOT_TOKEN) return false;
  try {
    const res = await fetch(
      `${api("getChatMember")}?chat_id=${encodeURIComponent(CHANNEL)}&user_id=${telegramUserId}`
    );
    const data = await res.json();
    const status = data?.result?.status;
    return status === "member" || status === "administrator" || status === "creator";
  } catch {
    return false;
  }
}

export async function tgSetWebhook(url: string, secret?: string) {
  if (!BOT_TOKEN) return null;
  const res = await fetch(api("setWebhook"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // chat_member xabarlari faqat aniq so'ralganda keladi (kanalga kim qo'shilganini sanash uchun)
    body: JSON.stringify({
      url,
      ...(secret ? { secret_token: secret } : {}),
      allowed_updates: ["message", "chat_member"],
    }),
  });
  return res.json();
}

async function call<T>(method: string, body: object = {}): Promise<T | null> {
  if (!BOT_TOKEN) return null;
  try {
    const res = await fetch(api(method), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await res.json();
    return data?.ok ? (data.result as T) : null;
  } catch {
    return null;
  }
}

// Kanalga yangi shaxsiy taklif havolasi (bot kanal admini bo'lishi va havola yaratish huquqi kerak)
export async function tgCreateInviteLink(name: string): Promise<string | null> {
  const r = await call<{ invite_link: string }>("createChatInviteLink", { chat_id: CHANNEL, name });
  return r?.invite_link ?? null;
}

export type BotStatus = {
  token: boolean;
  bot: string | null;
  channel: string;
  isAdmin: boolean;
  canInvite: boolean;
  webhookUrl: string | null;
  tracksMembers: boolean;
  lastError: string | null;
};

export async function tgBotStatus(): Promise<BotStatus> {
  const empty: BotStatus = {
    token: !!BOT_TOKEN,
    bot: null,
    channel: CHANNEL,
    isAdmin: false,
    canInvite: false,
    webhookUrl: null,
    tracksMembers: false,
    lastError: null,
  };
  const me = await call<{ id: number; username: string }>("getMe");
  if (!me) return empty;
  const [member, hook] = await Promise.all([
    call<{ status: string; can_invite_users?: boolean }>("getChatMember", { chat_id: CHANNEL, user_id: me.id }),
    call<{ url?: string; allowed_updates?: string[]; last_error_message?: string }>("getWebhookInfo"),
  ]);
  const isAdmin = member?.status === "administrator" || member?.status === "creator";
  return {
    ...empty,
    bot: me.username,
    isAdmin,
    canInvite: isAdmin && member?.can_invite_users !== false,
    webhookUrl: hook?.url || null,
    tracksMembers: !!hook?.allowed_updates?.includes("chat_member"),
    lastError: hook?.last_error_message ?? null,
  };
}

// Berilgan chat bizning kanalimizmi?
export function isOurChannel(chat: { id: number; username?: string }): boolean {
  const c = CHANNEL.replace(/^@/, "").toLowerCase();
  return chat.username?.toLowerCase() === c || String(chat.id) === CHANNEL;
}

// Odam kanaldami: true / false, Telegram javob bermasa null (hech narsa o'zgartirmaslik uchun)
export async function tgMemberState(telegramUserId: string): Promise<boolean | null> {
  const r = await call<{ status: string; is_member?: boolean }>("getChatMember", {
    chat_id: CHANNEL,
    user_id: Number(telegramUserId),
  });
  if (!r) return null;
  if (r.status === "restricted") return !!r.is_member;
  return r.status === "member" || r.status === "administrator" || r.status === "creator";
}
