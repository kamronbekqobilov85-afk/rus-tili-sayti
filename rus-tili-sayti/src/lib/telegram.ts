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

// Webhook: oddiy xabarlar va kanal a'zolari o'zgarishi (chat_member) kelishi uchun
export async function tgSetWebhook(url: string, secret: string) {
  if (!BOT_TOKEN) return null;
  const res = await fetch(api("setWebhook"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      ...(secret ? { secret_token: secret } : {}),
      allowed_updates: ["message", "chat_member", "my_chat_member"],
    }),
  });
  return res.json();
}

// Kanal uchun yangi shaxsiy taklif havolasi (bot kanalda admin bo'lishi shart)
export async function tgCreateInviteLink(name: string): Promise<{ url: string | null; error?: string }> {
  if (!BOT_TOKEN) return { url: null, error: "no-token" };
  try {
    const res = await fetch(api("createChatInviteLink"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHANNEL, name: name.slice(0, 32) }),
    });
    const data = await res.json();
    const url = data?.result?.invite_link;
    if (typeof url === "string") return { url };
    return { url: null, error: String(data?.description ?? "failed") };
  } catch {
    return { url: null, error: "network" };
  }
}

// Bot kanalda administratormi va taklif havolasi yarata oladimi (admin panelda ko'rsatish uchun)
export async function tgBotChannelStatus(): Promise<{
  tokenSet: boolean;
  isAdmin: boolean;
  canInvite: boolean;
  error?: string;
}> {
  if (!BOT_TOKEN) return { tokenSet: false, isAdmin: false, canInvite: false, error: "TELEGRAM_BOT_TOKEN yo'q" };
  try {
    const me = await (await fetch(api("getMe"))).json();
    const botId = me?.result?.id;
    if (!botId) return { tokenSet: true, isAdmin: false, canInvite: false, error: "getMe xato" };
    const res = await fetch(
      `${api("getChatMember")}?chat_id=${encodeURIComponent(CHANNEL)}&user_id=${botId}`
    );
    const data = await res.json();
    const m = data?.result;
    if (!m) return { tokenSet: true, isAdmin: false, canInvite: false, error: String(data?.description ?? "kanal topilmadi") };
    const isAdmin = m.status === "administrator" || m.status === "creator";
    return { tokenSet: true, isAdmin, canInvite: m.status === "creator" || m.can_invite_users === true };
  } catch {
    return { tokenSet: true, isAdmin: false, canInvite: false, error: "tarmoq xatosi" };
  }
}
