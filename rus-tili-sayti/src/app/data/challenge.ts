// Client-safe yordamchi funksiyalar — haftalik challenge hisoblagichi uchun

// "Kanalga eng ko'p odam taklif qil" Challenge'i: shu paytdan keyin qo'shilganlar sanaladi
// (2026-11-30 dushanba 00:00, Toshkent). Yangi davr boshlash uchun shu sanani o'zgartiring.
export const CHALLENGE_START_ISO = "2026-11-29T19:00:00Z";
// Sovrin uchun kamida shuncha haqiqiy taklif kerak
export const CHALLENGE_MIN_INVITES = 15;

export function nextMondayTashkent(): Date {
  const now = new Date();
  const tashkentNow = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const day = tashkentNow.getUTCDay();
  const daysLeft = day === 0 ? 1 : 8 - day;
  const nextMonday = new Date(
    Date.UTC(tashkentNow.getUTCFullYear(), tashkentNow.getUTCMonth(), tashkentNow.getUTCDate() + daysLeft)
  );
  return new Date(nextMonday.getTime() - 5 * 60 * 60 * 1000);
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "0 kun 0 soat";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return `${days} kun ${hours} soat ${minutes} daqiqa`;
}

