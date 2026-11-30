// 10 kunlik taklif challenge sozlamalari (client va serverda ishlatiladi).
// Sanani yoki talabni o'zgartirish uchun shu yerni tahrirlang.
export const INVITE_CHALLENGE = {
  start: "2026-11-30T00:00:00+05:00", // Toshkent vaqti
  days: 10,
  minInvites: 15, // g'olib bo'lish uchun kamida shuncha odam taklif qilish kerak
  prize: "Telegram Premium",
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
