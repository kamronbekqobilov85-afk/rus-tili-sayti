// 10 kunlik Premium challenge sozlamalari (client va serverda ishlatiladi).
// Sanani yoki talabni o'zgartirish uchun shu yerni tahrirlang.
export const INVITE_CHALLENGE = {
  id: "invite-2026-12", // g'olib shu nom bilan saqlanadi
  start: "2026-12-01T00:00:00+05:00", // Toshkent vaqti
  days: 10,
  minInvites: 1, // eng ko'p qo'shgan g'olib; faqat kamida 1 ta haqiqiy qo'shilish talab qilinadi
  prize: "Telegram Premium",
  channelUrl: "https://t.me/rustili24soat",
};

export const CHALLENGE_START_MS = new Date(INVITE_CHALLENGE.start).getTime();
export const CHALLENGE_END_MS = CHALLENGE_START_MS + INVITE_CHALLENGE.days * 24 * 60 * 60 * 1000;

export type ChallengeStatus = "soon" | "active" | "ended";

export function challengeStatus(now: number = Date.now()): ChallengeStatus {
  if (now < CHALLENGE_START_MS) return "soon";
  if (now >= CHALLENGE_END_MS) return "ended";
  return "active";
}

// "3 kun 5 soat" ko'rinishida qolgan vaqt
export function timeLeft(ms: number): string {
  if (ms <= 0) return "tugadi";
  const min = Math.floor(ms / 60_000);
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d > 0) return `${d} kun ${h} soat`;
  if (h > 0) return `${h} soat ${m} daqiqa`;
  return `${m} daqiqa`;
}

// Toshkent vaqti bo'yicha "kk.oo"
export function tashkentDay(ms: number): string {
  const d = new Date(ms + 5 * 60 * 60 * 1000);
  return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
