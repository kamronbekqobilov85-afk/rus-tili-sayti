import { prisma } from "./prisma";
import { awardXp } from "./gamification";
import { gradeExam } from "../app/data/imtihon";
import { EXAM_AWARDS_XP } from "../app/data/imtihonMeta";

// Tugatilgan imtihonni (qayta) baholaydi va darajalar uchun ballni hisobga qo'shadi.
// Idempotent: har bir ball faqat bir marta qo'shiladi (xpAwarded orqali), shuning uchun
// uni xohlagancha chaqirish mumkin. Baholash qoidasi o'zgargan bo'lsa (yoki imtihon
// avvalgi qoida bilan topshirilgan bo'lsa), saqlangan javoblar bo'yicha qayta hisoblanadi
// va farqi qo'shiladi.
export async function settleExam(userId: string) {
  const exam = await prisma.levelExam.findUnique({ where: { userId } });
  if (!exam?.finishedAt) return exam;

  const g = gradeExam((exam.answers as number[]) ?? []);

  if (exam.score !== g.score || exam.level !== g.level || exam.correct !== g.correct) {
    await prisma.levelExam.update({
      where: { userId },
      data: { score: g.score, level: g.level, correct: g.correct },
    });
  }

  const diff = g.score - exam.xpAwarded;
  if (EXAM_AWARDS_XP && diff > 0) {
    // Atomik "egalik": faqat bitta so'rov ball qo'sha oladi
    const claimed = await prisma.levelExam.updateMany({
      where: { userId, xpAwarded: exam.xpAwarded },
      data: { xpAwarded: g.score },
    });
    if (claimed.count === 1) {
      await awardXp(userId, diff, { source: "exam" });
    }
  }

  return prisma.levelExam.findUnique({ where: { userId } });
}

// Barcha tugatilgan imtihonlarni saqlangan javoblar bo'yicha joriy baholash qoidasi bilan
// solishtiradi va farq qilganlarini yangilaydi (ball qo'shmaydi). Eski qoida bilan
// topshirilganlar reytingda yangi ball bilan ko'rinishi uchun.
export async function regradeExams() {
  const exams = await prisma.levelExam.findMany({
    where: { finishedAt: { not: null } },
    select: { userId: true, answers: true, score: true, level: true, correct: true },
    take: 500,
  });
  for (const e of exams) {
    const g = gradeExam((e.answers as number[]) ?? []);
    if (e.score !== g.score || e.level !== g.level || e.correct !== g.correct) {
      await prisma.levelExam.update({ where: { userId: e.userId }, data: { score: g.score, level: g.level, correct: g.correct } });
    }
  }
}

// Reytingda o'rin: ball, keyin to'g'ri javoblar, keyin kim oldin tugatgani
export async function examRank(score: number, correct: number, finishedAt: Date): Promise<number> {
  const better = await prisma.levelExam.count({
    where: {
      finishedAt: { not: null },
      OR: [
        { score: { gt: score } },
        { score, correct: { gt: correct } },
        { score, correct, finishedAt: { lt: finishedAt } },
      ],
    },
  });
  return better + 1;
}

// ───────── Imtihon uchun qo'shilgan ballni qaytarish (faqat admin chaqiradi) ─────────

// Oldindan ko'rish: kimdan qancha ball olinadi
export async function previewExamXpRevert() {
  const exams = await prisma.levelExam.findMany({
    where: { xpAwarded: { gt: 0 } },
    select: { userId: true, xpAwarded: true, user: { select: { name: true } } },
    orderBy: { xpAwarded: "desc" },
  });
  return {
    users: exams.length,
    totalXp: exams.reduce((a, e) => a + e.xpAwarded, 0),
    items: exams.slice(0, 20).map((e) => ({ name: e.user.name, xp: e.xpAwarded })),
  };
}

// Imtihon uchun hisobga qo'shilgan ballni olib tashlaydi: umumiy ball, kunlik (haftalik reyting)
// statistika va ball hodisalari. Imtihon natijasi (daraja, imtihon reytingi) saqlanadi.
// Idempotent: ikkinchi marta bosilsa, qaytariladigan narsa qolmaydi.
export async function revertExamXp() {
  const exams = await prisma.levelExam.findMany({
    where: { xpAwarded: { gt: 0 } },
    select: { userId: true, xpAwarded: true, finishedAt: true },
  });

  let users = 0;
  let totalXp = 0;
  for (const e of exams) {
    const events = await prisma.xpEvent.findMany({
      where: { userId: e.userId, source: "exam" },
      select: { amount: true, createdAt: true },
    });
    // Qaysi kunlardan qancha ayirish kerak (haftalik reyting kunlik statistikadan hisoblanadi)
    const byDate = new Map<string, number>();
    let eventSum = 0;
    for (const ev of events) {
      const d = ev.createdAt.toISOString().slice(0, 10);
      byDate.set(d, (byDate.get(d) ?? 0) + ev.amount);
      eventSum += ev.amount;
    }
    const rest = e.xpAwarded - eventSum;
    if (rest > 0) {
      const d = (e.finishedAt ?? new Date()).toISOString().slice(0, 10);
      byDate.set(d, (byDate.get(d) ?? 0) + rest);
    }

    const user = await prisma.user.findUnique({ where: { id: e.userId }, select: { xp: true } });
    const newXp = Math.max(0, (user?.xp ?? 0) - e.xpAwarded);

    await prisma.$transaction([
      prisma.user.update({ where: { id: e.userId }, data: { xp: newXp } }),
      ...[...byDate].map(([date, amount]) =>
        prisma.dailyStat.updateMany({
          where: { userId: e.userId, date, xp: { gte: amount } },
          data: { xp: { decrement: amount } },
        })
      ),
      prisma.xpEvent.deleteMany({ where: { userId: e.userId, source: "exam" } }),
      prisma.levelExam.update({ where: { userId: e.userId }, data: { xpAwarded: 0 } }),
    ]);
    users++;
    totalXp += e.xpAwarded;
  }
  return { users, totalXp };
}
