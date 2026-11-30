import { prisma } from "./prisma";
import { CHALLENGE_END_MS, CHALLENGE_START_MS } from "../app/data/inviteChallenge";
import { SECTIONS, SECTION_MIN_XP, SectionKey } from "../app/data/sections";

export type SectionRank = { userId: string; xp: number };

// Har bo'lim bo'yicha challenge davridagi reyting. Teng ballda shu natijaga oldin yetgan yuqorida.
export async function sectionRankings(): Promise<Record<SectionKey, SectionRank[]>> {
  const grouped = await prisma.xpEvent.groupBy({
    by: ["section", "userId"],
    where: {
      section: { not: null },
      createdAt: { gte: new Date(CHALLENGE_START_MS), lt: new Date(CHALLENGE_END_MS) },
    },
    _sum: { amount: true },
    _max: { createdAt: true },
  });

  const result = {} as Record<SectionKey, SectionRank[]>;
  for (const s of SECTIONS) {
    result[s.key] = grouped
      .filter((g) => g.section === s.key)
      .map((g) => ({ userId: g.userId, xp: g._sum.amount ?? 0, at: g._max.createdAt?.getTime() ?? 0 }))
      .sort((a, b) => b.xp - a.xp || a.at - b.at)
      .map(({ userId, xp }) => ({ userId, xp }));
  }
  return result;
}

// Kim nechta bo'limda yetakchi (kamida SECTION_MIN_XP ball bilan) — shuncha +1 taklif
export function sectionBonuses(rankings: Record<SectionKey, SectionRank[]>): Map<string, number> {
  const bonus = new Map<string, number>();
  for (const s of SECTIONS) {
    const top = rankings[s.key][0];
    if (top && top.xp >= SECTION_MIN_XP) bonus.set(top.userId, (bonus.get(top.userId) ?? 0) + 1);
  }
  return bonus;
}
