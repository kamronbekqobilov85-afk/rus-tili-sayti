// Challenge'da reytingi bor bo'limlar. Har bo'limda 1-o'rin challenge oxirida +1 taklif oladi.
export const SECTIONS = [
  { key: "yol", icon: "🛤️", title: "Gaplar yo'li", href: "/yol" },
  { key: "sozlar", icon: "📚", title: "So'zlar", href: "/sozlar" },
  { key: "grammatika", icon: "📖", title: "Grammatika", href: "/grammatika" },
  { key: "tinglash", icon: "🎧", title: "Tinglash", href: "/tinglash" },
  { key: "yozish", icon: "✍️", title: "Yozish", href: "/yozish" },
  { key: "video", icon: "🎬", title: "Video", href: "/video" },
  { key: "yugur", icon: "🏁", title: "So'z Poygasi", href: "/yugur" },
  { key: "suhbat", icon: "💬", title: "Ko'cha suhbati", href: "/suhbat" },
] as const;

export type SectionKey = (typeof SECTIONS)[number]["key"];

// Yetakchi hisoblanishi uchun bo'limda kamida shuncha ball kerak (bitta bosish bilan +1 olib bo'lmasin)
export const SECTION_MIN_XP = 50;

export function isSectionKey(v: string): v is SectionKey {
  return SECTIONS.some((s) => s.key === v);
}
