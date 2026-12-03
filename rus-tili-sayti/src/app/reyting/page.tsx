"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Header from "../components/Header";
import PageHero from "../components/PageHero";
import ShareRankButton from "../components/ShareRankButton";
import { card, pageShell } from "../components/ui";

type Row = { id: string; name: string | null; image: string | null; xp: number };
type Period = "week" | "all" | "friends";

const MEDAL = ["🥇", "🥈", "🥉"];

export default function ReytingPage() {
  const { data: session } = useSession();
  const [period, setPeriod] = useState<Period>("week");
  const [items, setItems] = useState<Row[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/leaderboard?period=${period}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) {
          // "Shu hafta" va "Umumiy" bo'limlarida faqat kamida 1 ball to'plaganlarni ko'rsatamiz
          const filtered =
            period === "friends" ? d.items : (d.items as Row[]).filter((row) => row.xp > 0);
          setItems(filtered);
          setMyRank(d.myRank);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <div className={pageShell}>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-8">
        <PageHero
          icon="🏆"
          title="Reyting"
          desc="Eng ko'p ball to'plagan foydalanuvchilar. Siz ham yuqoriga chiqishingiz mumkin!"
        />

        {session?.user && (
          <div className="mt-4 flex justify-center">
            <ShareRankButton />
          </div>
        )}

        <div className="mt-6 flex gap-2">
          <button
            onClick={() => setPeriod("week")}
            className={`rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition ${
              period === "week"
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            Shu hafta
          </button>
          <button
            onClick={() => setPeriod("all")}
            className={`rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition ${
              period === "all"
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            Umumiy
          </button>
          <button
            onClick={() => setPeriod("friends")}
            className={`rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition ${
              period === "friends"
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            Do&apos;stlarim
          </button>
        </div>

        <div className={`${card} mt-4 divide-y divide-slate-100`}>
          {loading && <p className="p-4 text-sm text-slate-400">Yuklanmoqda...</p>}
          {!loading && items.length === 0 && period === "friends" && (
            <p className="p-4 text-sm text-slate-400">
              Hali do&apos;stingiz yo&apos;q. Profilingizdagi havola orqali ularni taklif qiling.
            </p>
          )}
          {!loading && items.length === 0 && period !== "friends" && (
            <p className="p-4 text-sm text-slate-400">
              Hali bu bo&apos;limda ball to&apos;plaganlar yo&apos;q. Birinchi bo&apos;lib boshlang!
            </p>
          )}
          {!loading &&
            items.map((row, i) => {
              const isMe = session?.user?.id === row.id;
              return (
                <div
                  key={row.id}
                  className={`flex items-center gap-3 p-4 ${isMe ? "bg-indigo-50/70" : ""}`}
                >
                  <span className="w-7 shrink-0 text-center text-lg font-extrabold text-slate-400">
                    {MEDAL[i] ?? i + 1}
                  </span>
                  {row.image ? (
                    <Image src={row.image} alt="" width={32} height={32} className="shrink-0 rounded-full" />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-extrabold text-white">
                      {(row.name || "?").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate font-bold text-slate-700">
                    {row.name || "Foydalanuvchi"} {isMe && <span className="text-indigo-600">(siz)</span>}
                  </span>
                  <span className="shrink-0 font-extrabold text-indigo-600">{row.xp} ball</span>
                </div>
              );
            })}
        </div>

        {!loading && myRank && myRank > items.length && (
          <p className="mt-3 text-center text-sm font-bold text-slate-500">
            Sizning o&apos;rningiz: #{myRank} (reytingga kirish uchun kamida 1 ball to&apos;plang)
          </p>
        )}
      </main>
    </div>
  );
}
