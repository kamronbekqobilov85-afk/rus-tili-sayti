"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Header logotipi tagida ko'rinadigan kichik "Yuklab olish" tugmasi — yuklab olish bo'limiga olib boradi.
// Ilova allaqachon o'rnatilgan holda ochilgan bo'lsa ko'rsatilmaydi.
export default function InstallBadge() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.startsWith("android-app://");
    setShow(!standalone);
  }, []);

  if (!show) return null;

  return (
    <Link
      href="/yuklab"
      className="mt-0.5 flex w-fit items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700 transition hover:bg-emerald-100"
    >
      ⬇️ Yuklab olish
    </Link>
  );
}
