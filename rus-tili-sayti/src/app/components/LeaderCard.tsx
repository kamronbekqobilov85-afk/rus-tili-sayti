"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

// Hozir 1-o'rinda turgan odam. Yetakchi almashsa "Yangi yetakchi!" belgisi chiqadi.
export default function LeaderCard({
  storageKey,
  name,
  image,
  value,
  isMe,
}: {
  storageKey: string;
  name: string | null;
  image: string | null;
  value: string;
  isMe: boolean;
}) {
  const [fresh, setFresh] = useState(false);
  const who = `${name ?? ""}|${image ?? ""}`;

  useEffect(() => {
    try {
      const key = `rus-tili-leader-${storageKey}`;
      const prev = localStorage.getItem(key);
      if (prev !== null && prev !== who) setFresh(true);
      localStorage.setItem(key, who);
    } catch {
      // localStorage mavjud emas
    }
  }, [storageKey, who]);

  return (
    <div
      className="flex items-center gap-3 rounded-2xl p-3 shadow-md"
      style={{ background: "linear-gradient(100deg,#fbbf24,#f97316)", color: "#fff" }}
    >
      <span className="text-3xl">👑</span>
      {image ? (
        <Image src={image} alt="" width={44} height={44} className="shrink-0 rounded-full ring-2 ring-white" />
      ) : (
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-extrabold"
          style={{ background: "#fff", color: "#ea580c" }}
        >
          {(name || "?").slice(0, 1).toUpperCase()}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-extrabold uppercase tracking-wide opacity-90">
          {fresh ? "🔥 Yangi yetakchi!" : "Hozir 1-o'rinda"}
        </span>
        <span className="block truncate text-base font-extrabold">
          {name || "Noma'lum"} {isMe && "(siz)"}
        </span>
      </span>
      <span className="shrink-0 rounded-full px-3 py-1 text-sm font-extrabold" style={{ background: "rgba(0,0,0,.22)" }}>
        {value}
      </span>
    </div>
  );
}
