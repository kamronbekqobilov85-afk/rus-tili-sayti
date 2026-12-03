import Link from "next/link";

export const metadata = {
  title: "Maxfiylik siyosati — Rus tili",
  description: "Rus tili ilovasi va veb-sayti maxfiylik siyosati",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 text-slate-800">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-10 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-2xl md:text-3xl font-bold text-indigo-600">
            Maxfiylik siyosati (Privacy Policy)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Oxirgi yangilangan sana: 2026-yil 3-dekabr
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">1. Umumiy qoidalar</h2>
          <p className="text-slate-600 leading-relaxed">
            Ushbu Maxfiylik siyosati <strong>«Rus tili»</strong> mobil ilovasi hamda{" "}
            <span className="text-indigo-600">https://rus-tili-sayti.vercel.app</span> veb-sayti
            foydalanuvchilarining shaxsiy ma&apos;lumotlarini yig&apos;ish, saqlash va himoya
            qilish tartibini belgilaydi. Ilovadan foydalanish orqali siz ushbu shartlarga rozilik
            bildirasiz.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            2. Qanday ma&apos;lumotlar yig&apos;iladi?
          </h2>
          <p className="text-slate-600 leading-relaxed">
            Ilovada o&apos;quv jarayonini saqlash va reyting tizimini yuritish uchun Google hisobi
            orqali tizimga kirishda quyidagi minimal ma&apos;lumotlar olinadi:
          </p>
          <ul className="list-disc pl-6 text-slate-600 space-y-1">
            <li>Foydalanuvchi ismi va profil rasmi (reyting jadvalida ko&apos;rsatish uchun);</li>
            <li>Elektron pochta manzili (hisobni identifikatsiya qilish va tiklash uchun);</li>
            <li>O&apos;quv natijalari, to&apos;plangan ballar va bajarilgan mashqlar statistikasi.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            3. Ma&apos;lumotlardan foydalanish maqsadi
          </h2>
          <p className="text-slate-600 leading-relaxed">
            Yig&apos;ilgan ma&apos;lumotlar faqat ilova funksiyalarini ta&apos;minlash, ballarni
            qurilmalar o&apos;rtasida sinxronlashtirish va umumiy reytingni shakllantirish uchun
            ishlatiladi. Biz foydalanuvchilarning shaxsiy ma&apos;lumotlarini uchinchi shaxslarga
            sotmaymiz va tarqatmaymiz.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            4. Ma&apos;lumotlar xavfsizligi va hisobni o&apos;chirish
          </h2>
          <p className="text-slate-600 leading-relaxed">
            Barcha ma&apos;lumotlar himoyalangan serverlarda shifrlangan holda saqlanadi.
            Foydalanuvchi istalgan vaqtda o&apos;z hisobini va barcha ma&apos;lumotlarini o&apos;chirib
            yuborish huquqiga ega. Batafsil ma&apos;lumot uchun{" "}
            <Link href="/hisobni-ochirish" className="text-indigo-600 underline font-medium">
              Hisobni o&apos;chirish sahifasiga
            </Link>{" "}
            o&apos;ting.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">5. Bog&apos;lanish</h2>
          <p className="text-slate-600 leading-relaxed">
            Maxfiylik siyosati bo&apos;yicha savollar yuzasidan Telegram orqali murojaat qilishingiz
            mumkin:{" "}
            <a
              href="https://t.me/rustili24soat"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 underline font-medium"
            >
              @rustili24soat
            </a>
          </p>
        </section>

        <div className="pt-4 border-t border-slate-200">
          <Link
            href="/"
            className="inline-block px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition"
          >
            ← Bosh sahifaga qaytish
          </Link>
        </div>
      </div>
    </main>
  );
}
