"use client";

import { useEffect, useState } from "react";
import { useInstallPrompt } from "./useInstallPrompt";
import { isTelegramEnv } from "./TelegramWebApp";

// Yagona o'rnatish oynasi: qurilmani o'zi aniqlaydi va faqat kerakli qadamlarni ko'rsatadi.

const HOST = "rus-tili-sayti.vercel.app";
const SITE = `https://${HOST}`;

type Platform = "android" | "ios" | "desktop";

// Do'stining havolasi bilan kelgan bo'lsa, boshqa brauzerga o'tganda ham taklif kodi saqlansin
function refQuery(): string {
  try {
    const code =
      new URLSearchParams(window.location.search).get("ref") || localStorage.getItem("pendingReferral");
    return code ? `?ref=${encodeURIComponent(code)}` : "";
  } catch {
    return "";
  }
}

function detectPlatform(ua: string): Platform {
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

// Ilova ichidagi brauzerlar (Telegram, Instagram...) o'rnatishga va fayl yuklashga yo'l qo'ymaydi
function detectInApp(ua: string): string | null {
  if (isTelegramEnv() || /Telegram/i.test(ua)) return "Telegram";
  if (/Instagram/i.test(ua)) return "Instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook";
  if (/TikTok|musical_ly|BytedanceWebview/i.test(ua)) return "TikTok";
  if (/Line\/|Snapchat/i.test(ua)) return "boshqa ilova";
  if (/Android/i.test(ua) && /\bwv\b/.test(ua)) return "boshqa ilova";
  return null;
}

const TABS: { key: Platform; label: string }[] = [
  { key: "android", label: "🤖 Android" },
  { key: "ios", label: "🍎 iPhone" },
  { key: "desktop", label: "💻 Kompyuter" },
];

const primaryBtn =
  "flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-green-800 bg-green-600 px-5 py-4 text-center text-lg font-extrabold text-white shadow-md transition active:translate-y-0.5 active:border-b-2";
const secondBtn =
  "flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-5 py-3 text-center text-base font-extrabold text-slate-700 transition active:translate-y-0.5 active:border-b-2";

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="mt-3 space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-extrabold text-white">
            {i + 1}
          </span>
          <span className="text-sm leading-snug text-slate-700">{it}</span>
        </li>
      ))}
    </ol>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200">
      <summary className="cursor-pointer text-sm font-extrabold text-slate-700">{q}</summary>
      <div className="mt-1.5 text-sm leading-snug text-slate-600">{children}</div>
    </details>
  );
}

export default function InstallFlow() {
  const { available, install } = useInstallPrompt();
  const [ready, setReady] = useState(false);
  const [platform, setPlatform] = useState<Platform>("android");
  const [detected, setDetected] = useState<Platform>("android");
  const [inApp, setInApp] = useState<string | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [iosOtherBrowser, setIosOtherBrowser] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const p = detectPlatform(ua);
    setPlatform(p);
    setDetected(p);
    setInApp(detectInApp(ua));
    setIosOtherBrowser(p === "ios" && /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser/i.test(ua));
    setStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
        document.referrer.startsWith("android-app://")
    );
    setReady(true);
    const onInstalled = () => setInstalled(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${SITE}/${refQuery()}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Havolani nusxalang:", `${SITE}/${refQuery()}`);
    }
  };

  const openInTelegramBrowser = () => {
    const tg = (window as unknown as { Telegram?: { WebApp?: { openLink?: (u: string, o?: object) => void } } })
      .Telegram?.WebApp;
    const url = `${SITE}/yuklab${refQuery()}`;
    if (tg?.openLink) tg.openLink(url, { try_browser: true });
    else window.open(url, "_blank");
  };

  const wrap = "w-full max-w-md rounded-3xl bg-white p-4 text-left text-slate-800 shadow-xl ring-1 ring-slate-200 sm:p-5";

  if (!ready) return <div className={`${wrap} h-40 animate-pulse`} />;

  if (standalone || installed) {
    return (
      <div className={`${wrap} text-center`}>
        <p className="text-5xl">✅</p>
        <p className="mt-2 text-xl font-extrabold">Ilova o&apos;rnatilgan!</p>
        <p className="mt-1 text-sm text-slate-500">
          {installed ? "Endi bosh ekrandagi «Rus tili» belgisini bosib oching." : "Siz hozir ilovaning ichidasiz."}
        </p>
      </div>
    );
  }

  // ---------- Ilova ichidagi brauzer: avval haqiqiy brauzerga o'tish kerak ----------
  if (inApp) {
    const ref = refQuery();
    const intent = `intent://${HOST}/yuklab${ref}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(
      `${SITE}/yuklab${ref}`
    )};end`;
    return (
      <div className={wrap}>
        <p className="rounded-2xl bg-amber-100 p-3 text-sm font-bold text-amber-900">
          ⚠️ Siz <strong>{inApp}</strong> ichidasiz. Bu yerdan o&apos;rnatib bo&apos;lmaydi. Avval brauzerda oching 👇
        </p>
        <div className="mt-3 space-y-2.5">
          {detected === "android" && (
            <a href={intent} className={primaryBtn}>
              🌐 Chrome&apos;da ochish
            </a>
          )}
          {inApp === "Telegram" && (
            <button onClick={openInTelegramBrowser} className={detected === "android" ? secondBtn : primaryBtn}>
              🌐 Brauzerda ochish
            </button>
          )}
          <button onClick={copy} className={secondBtn}>
            {copied ? "✅ Nusxalandi! Endi brauzerga qo'ying" : "🔗 Havolani nusxalash"}
          </button>
        </div>
        <p className="mt-3 text-sm font-extrabold">Tugma ishlamasa:</p>
        <Steps
          items={[
            <>
              Yuqoridagi yoki pastdagi <strong>⋮</strong> / <strong>•••</strong> tugmasini bosing.
            </>,
            <>
              <strong>«Brauzerda ochish»</strong> (Open in {detected === "ios" ? "Safari" : "Chrome"}) ni tanlang.
            </>,
            <>Ochilgan sahifada o&apos;rnatish tugmasini bosing.</>,
          ]}
        />
      </div>
    );
  }

  const canNative = available && platform === detected && detected !== "ios";

  return (
    <div className={wrap}>
      <p className="text-center text-xs font-extrabold uppercase tracking-wide text-slate-400">Qurilmangizni tanlang</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setPlatform(t.key)}
            className={`rounded-xl px-1 py-2 text-xs font-extrabold transition ${
              platform === t.key ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {t.label}
            {detected === t.key && <span className="block text-[10px] font-bold opacity-80">sizniki</span>}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {/* ---------- ANDROID ---------- */}
        {platform === "android" && (
          <>
            {canNative && (
              <>
                <button onClick={() => install()} className={primaryBtn}>
                  📲 1 bosishda o&apos;rnatish
                </button>
                <p className="mt-1.5 text-center text-xs font-bold text-green-700">
                  ✓ Tavsiya etiladi: fayl yuklanmaydi, o&apos;zi yangilanib turadi
                </p>
                <p className="my-3 text-center text-xs font-extrabold uppercase text-slate-300">yoki fayl orqali</p>
              </>
            )}
            <a
              href="/rus-tili.apk"
              download="Rus-tili.apk"
              onClick={() => setDownloaded(true)}
              className={canNative ? secondBtn : primaryBtn}
            >
              ⬇️ APK faylini yuklab olish (2,5 MB)
            </a>
            {downloaded && (
              <p className="mt-2 rounded-xl bg-green-100 p-2.5 text-center text-sm font-bold text-green-800">
                Yuklanyapti… Tugagach pastdagi qadamlarni bajaring 👇
              </p>
            )}
            <Steps
              items={[
                <>
                  Yuklangan <strong>Rus-tili.apk</strong> faylini oching (bildirishnomadan yoki «Yuklanmalar»
                  papkasidan).
                </>,
                <>
                  Telefon ruxsat so&apos;rasa: <strong>«Sozlamalar»</strong> → <strong>«Shu manbadan ruxsat berish»</strong>{" "}
                  ni yoqing va orqaga qayting.
                </>,
                <>
                  <strong>«O&apos;rnatish»</strong> ni bosing, tayyor bo&apos;lgach <strong>«Ochish»</strong>.
                </>,
              ]}
            />
            {!canNative && (
              <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">
                💡 <strong>Faylsiz usul:</strong> Chrome&apos;da <strong>⋮</strong> → <strong>«Ilovani o&apos;rnatish»</strong>{" "}
                yoki «Bosh ekranga qo&apos;shish».
              </p>
            )}
          </>
        )}

        {/* ---------- IPHONE ---------- */}
        {platform === "ios" && (
          <>
            {iosOtherBrowser && (
              <div className="mb-3 rounded-2xl bg-amber-100 p-3 text-sm font-bold text-amber-900">
                Eng ishonchli yo&apos;l — <strong>Safari</strong>. Quyidagi band ko&apos;rinmasa, havolani nusxalab Safari&apos;da
                oching.
                <button onClick={copy} className={`${secondBtn} mt-2`}>
                  {copied ? "✅ Nusxalandi" : "🔗 Havolani nusxalash"}
                </button>
              </div>
            )}
            <p className="text-center text-sm font-bold text-slate-500">
              iPhone&apos;da fayl kerak emas, 30 soniyada tayyor:
            </p>
            <Steps
              items={[
                <>
                  Saytni <strong>Safari</strong> brauzerida oching.
                </>,
                <>
                  Pastdagi <strong>Ulashish</strong> tugmasini bosing (kvadratdan yuqoriga chiqqan strelka ⬆️). U
                  ko&apos;rinmasa, avval <strong>•••</strong> ni bosing.
                </>,
                <>
                  Pastga suring → <strong>«Bosh ekranga qo&apos;shish»</strong> (Add to Home Screen).
                </>,
                <>
                  Yuqoridagi <strong>«Qo&apos;shish»</strong> ni bosing va bosh ekrandagi «Rus tili» ni oching.
                </>,
              ]}
            />
          </>
        )}

        {/* ---------- KOMPYUTER ---------- */}
        {platform === "desktop" && (
          <>
            {canNative && (
              <button onClick={() => install()} className={primaryBtn}>
                📲 Kompyuterga o&apos;rnatish
              </button>
            )}
            <Steps
              items={[
                <>
                  Saytni <strong>Chrome</strong> yoki <strong>Edge</strong> brauzerida oching.
                </>,
                <>
                  Manzil qatorining o&apos;ng chetidagi <strong>o&apos;rnatish belgisini</strong> bosing (yoki <strong>⋮</strong> →
                  «Rus tili&apos;ni o&apos;rnatish»).
                </>,
                <>
                  <strong>«O&apos;rnatish»</strong> ni bosing: ilova alohida oynada ochiladi.
                </>,
              ]}
            />
          </>
        )}
      </div>

      {/* ---------- Muammolar ---------- */}
      <p className="mt-5 text-sm font-extrabold text-slate-800">🛠 Muammo bo&apos;lsa</p>
      <div className="mt-2 space-y-2">
        {platform === "android" && (
          <>
            <Faq q="Fayl yuklanmayapti">
              Sahifa Telegram yoki Instagram ichida ochilgan bo&apos;lishi mumkin. Chrome&apos;da oching va qayta bosing.
              Internet va telefon xotirasida bo&apos;sh joy borligini tekshiring.
            </Faq>
            <Faq q="«Ilova o'rnatilmadi» deb chiqyapti">
              Telefonda eski «Rus tili» ilovasi bo&apos;lsa, uni o&apos;chirib qayta o&apos;rnating (ballar hisobingizda saqlanadi).
              Faylni qaytadan yuklab ko&apos;ring. Android 7 dan past telefonlarga APK o&apos;rnatilmaydi.
            </Faq>
            <Faq q="Telefon xavfsizlik ogohlantirishini ko'rsatyapti">
              Do&apos;kondan tashqari fayllarda Android ogohlantirishi odatiy. Faylni faqat shu saytdan yuklang. Ikkilansangiz,
              faylsiz usulni tanlang: Chrome → ⋮ → «Ilovani o&apos;rnatish».
            </Faq>
          </>
        )}
        {platform === "ios" && (
          <Faq q="«Bosh ekranga qo'shish» ko'rinmayapti">
            Safari&apos;da ochganingizni tekshiring (Telegram ichida emas). Ulashish oynasini pastga suring. Baribir bo&apos;lmasa,
            «Amallarni tahrirlash» (Edit Actions) ichidan qo&apos;shing.
          </Faq>
        )}
        {platform === "desktop" && (
          <Faq q="O'rnatish belgisi ko'rinmayapti">
            Ilova allaqachon o&apos;rnatilgan bo&apos;lishi mumkin: «Пуск» menyusidan «Rus tili» ni qidiring. Firefox va Safari
            o&apos;rnatishni qo&apos;llamaydi, Chrome yoki Edge ishlating.
          </Faq>
        )}
        <Faq q="O'rnata olmadim">
          O&apos;rnatish shart emas: saytni brauzerda ochib ham to&apos;liq foydalanishingiz mumkin. Yordam uchun Telegram
          kanalimizga yozing:{" "}
          <a href="https://t.me/rustili24soat" target="_blank" rel="noopener noreferrer" className="font-bold text-indigo-600">
            @rustili24soat
          </a>
        </Faq>
      </div>
    </div>
  );
}
