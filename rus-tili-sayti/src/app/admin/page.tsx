import type { Metadata } from "next";
import Image from "next/image";
import Header from "../components/Header";
import PageHero, { HeroChip } from "../components/PageHero";
import { card, pageShell } from "../components/ui";
import FeedbackRow from "../components/FeedbackRow";
import SeasonResetButton from "../components/SeasonResetButton";
import ExamXpRevertButton from "../components/ExamXpRevertButton";
import BroadcastForm from "../components/BroadcastForm";
import XpMonitor, { type Range } from "../components/XpMonitor";
import { auth } from "../../auth";
import { prisma, daysAgo } from "../../lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

const DEVICE_LABEL: Record<string, string> = {
  mobile: "📱 Telefon",
  tablet: "📱 Planshet",
  desktop: "💻 Kompyuter",
};

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("uz-UZ", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tashkent",
  }).format(d);
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ r?: string }>;
}) {
  const { r } = await searchParams;
  const range: Range = r === "1h" || r === "7d" ? r : "24h";
  const session = await auth();

  if (!session?.user) {
    return (
      <div className={pageShell}>
        <Header />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10 text-center">
          <p className="text-5xl">🔒</p>
          <p className="mt-3 text-lg font-bold text-slate-600">
            Bu sahifani ko'rish uchun Google hisobingiz bilan kiring.
          </p>
        </main>
      </div>
    );
  }

  if (session.user.role !== "admin") {
    return (
      <div className={pageShell}>
        <Header />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10 text-center">
          <p className="text-5xl">⛔</p>
          <p className="mt-3 text-lg font-bold text-slate-600">
            Bu sahifa faqat admin uchun. Sizda ruxsat yo'q.
          </p>
        </main>
      </div>
    );
  }

  const [
    totalUsers,
    totalVisits,
    byDeviceRaw,
    recentUsers,
    last7dVisits,
    feedbacks,
    newFeedbackCount,
    voiceRecordings,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.visit.count(),
    prisma.visit.groupBy({ by: ["device"], _count: { device: true } }),
    prisma.user.findMany({
      orderBy: { lastSeenAt: "desc" },
      take: 20,
      select: { id: true, name: true, email: true, image: true, role: true, createdAt: true, lastSeenAt: true },
    }),
    prisma.visit.count({
      where: { createdAt: { gte: daysAgo(7) } },
    }),
    prisma.feedback.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, name: true, email: true, message: true, status: true, createdAt: true },
    }),
    prisma.feedback.count({ where: { status: "new" } }),
    prisma.voiceRecording.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, userId: true, phraseRu: true, audioUrl: true, createdAt: true },
    }),
  ]);

  const byDevice = byDeviceRaw
    .map((d) => ({ device: d.device, count: d._count.device }))
    .sort((a, b) => b.count - a.count);

  const voiceByUser = new Map<string, typeof voiceRecordings>();
  for (const v of voiceRecordings) {
    if (!v.userId) continue;
    const list = voiceByUser.get(v.userId) ?? [];
    list.push(v);
    voiceByUser.set(v.userId, list);
  }

  return (
    <div className={pageShell}>
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
        <PageHero icon="🛡️" title="Admin panel" desc="Saytdan faqat siz ko'ra oladigan statistika.">
          <HeroChip>{session.user.email}</HeroChip>
        </PageHero>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard icon="👤" value={totalUsers} label="Ro'yxatdan o'tganlar" color="text-emerald-600" />
          <StatCard icon="👁️" value={totalVisits} label="Jami sahifa ko'rishlar" color="text-indigo-600" />
          <StatCard icon="📅" value={last7dVisits} label="Oxirgi 7 kunda" color="text-orange-500" />
          <StatCard
            icon="📱"
            value={byDevice.find((d) => d.device === "mobile")?.count ?? 0}
            label="Telefondan kirish"
            color="text-violet-600"
          />
          <StatCard icon="💬" value={newFeedbackCount} label="Yangi xabarlar" color="text-rose-600" />
        </div>

        <XpMonitor range={range} />

        <section className={`${card} mt-6 p-5`}>
          <h2 className="text-lg font-extrabold text-slate-800">🏆 Mavsumni yakunlash</h2>
          <p className="mt-1 text-sm text-slate-500">
            Umumiy reytingdagi 1-o'rin g'olib sifatida hammaga bir marta ko'rsatiladi, so'ng barcha ballar 0 ga
            tushiriladi.
          </p>
          <SeasonResetButton />
        </section>

        <section className={`${card} mt-6 p-5`}>
          <h2 className="text-lg font-extrabold text-slate-800">↩️ Imtihon ballini qaytarish</h2>
          <p className="mt-1 text-sm text-slate-500">
            Daraja imtihoni uchun hisobga qo&apos;shilgan ballni olib tashlaydi, reytinglar avvalgi holatga qaytadi.
            Imtihon natijasi va darajasi saqlanadi. Bajarishdan oldin kimdan qancha olinishi ko&apos;rsatiladi.
          </p>
          <ExamXpRevertButton />
        </section>

        <section className={`${card} mt-6 p-5`}>
          <h2 className="text-lg font-extrabold text-slate-800">🔔 Xabarnoma yuborish</h2>
          <p className="mt-1 text-sm text-slate-500">
            Push-xabarni ilovani o&apos;rnatgan va ruxsat bergan hamma foydalanuvchilarga yuboring.
          </p>
          <BroadcastForm />
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-slate-800">Qurilmalar bo'yicha</h2>
          <div className={`${card} mt-3 divide-y divide-slate-100`}>
            {byDevice.length === 0 && (
              <p className="p-4 text-sm text-slate-400">Hali statistika yo'q.</p>
            )}
            {byDevice.map((d) => {
              const pct = totalVisits > 0 ? Math.round((d.count / totalVisits) * 100) : 0;
              return (
                <div key={d.device} className="flex items-center gap-4 p-4">
                  <span className="w-32 shrink-0 font-bold text-slate-700">
                    {DEVICE_LABEL[d.device] || d.device}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-20 shrink-0 text-right text-sm font-extrabold text-slate-600">
                    {d.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-slate-800">
            Xabarlar va takliflar
            {newFeedbackCount > 0 && (
              <span className="ml-2 rounded-full bg-rose-500 px-2 py-0.5 text-xs font-extrabold text-white">
                {newFeedbackCount} yangi
              </span>
            )}
          </h2>
          <p className="mt-1 text-sm text-slate-400">Foydalanuvchilar yuborgan fikr va takliflar</p>
          <div className={`${card} mt-3 divide-y divide-slate-100`}>
            {feedbacks.length === 0 && (
              <p className="p-4 text-sm text-slate-400">Hali hech kim xabar yubormagan.</p>
            )}
            {feedbacks.map((f) => (
              <FeedbackRow
                key={f.id}
                feedback={{
                  id: f.id,
                  name: f.name,
                  email: f.email,
                  message: f.message,
                  status: f.status,
                  createdAtLabel: formatDate(f.createdAt),
                }}
              />
            ))}
          </div>
        </section>

        <section className="mt-8 mb-10">
          <h2 className="text-lg font-extrabold text-slate-800">Kirgan akkauntlar</h2>
          <p className="mt-1 text-sm text-slate-400">Tafsilotlar uchun qatorni bosing</p>
          <div className={`${card} mt-3 divide-y divide-slate-100`}>
            {recentUsers.length === 0 && (
              <p className="p-4 text-sm text-slate-400">Hali hech kim Google bilan kirmagan.</p>
            )}
            {recentUsers.map((u) => {
              const voices = voiceByUser.get(u.id) ?? [];
              return (
                <details key={u.id} className="group p-4">
                  <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                    {u.image ? (
                      <Image src={u.image} alt="" width={36} height={36} className="shrink-0 rounded-full" />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-extrabold text-white">
                        {(u.name || u.email || "?").slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 truncate font-bold text-slate-800">
                        {u.name || "Noma'lum"}
                        {u.role === "admin" && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                            ADMIN
                          </span>
                        )}
                        {voices.length > 0 && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 ring-1 ring-indigo-200">
                            🎙️ {voices.length}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xs text-slate-400">{u.email}</span>
                    </span>
                    <span className="shrink-0 text-slate-300 transition group-open:rotate-180">▾</span>
                  </summary>
                  <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-sm sm:grid-cols-2">
                    <p className="text-slate-500">
                      <span className="font-bold text-slate-700">Birinchi kirgan:</span>{" "}
                      {formatDate(u.createdAt)}
                    </p>
                    <p className="text-slate-500">
                      <span className="font-bold text-slate-700">Oxirgi faollik:</span>{" "}
                      {formatDate(u.lastSeenAt)}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-sm font-bold text-slate-700">Ovozli xabarlar tarixi</p>
                    {voices.length === 0 ? (
                      <p className="mt-1 text-sm text-slate-400">Bu akkaunt hali ovoz yubormagan.</p>
                    ) : (
                      <div className="mt-2 space-y-3">
                        {voices.map((v) => (
                          <div key={v.id} className="rounded-xl bg-slate-50 p-3">
                            <p className="text-sm text-slate-600 break-words">«{v.phraseRu}»</p>
                            <audio src={v.audioUrl} controls className="mt-2 w-full" />
                            <p className="mt-1 text-xs text-slate-400">{formatDate(v.createdAt)}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: string;
  value: number;
  label: string;
  color: string;
}) {
  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-2">
        <span className="text-xl">{icon}</span>
        <span className="text-sm font-bold text-slate-600">{label}</span>
      </div>
      <p className={`mt-2 text-3xl font-extrabold ${color}`}>{value.toLocaleString("ru-RU")}</p>
    </div>
  );
}
