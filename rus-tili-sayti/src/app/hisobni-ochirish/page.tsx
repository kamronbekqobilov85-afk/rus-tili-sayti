import Link from "next/link";

export const metadata = {
  title: "Hisobni o'chirish — Rus tili",
  description: "Rus tili ilovasidagi hisob va ma'lumotlarni o'chirish tartibi",
};

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 text-slate-800">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-10 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-bold text-rose-600">
            Hisob va ma&apos;lumotlarni o&apos;chirish
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            «Rus tili» ilovasi foydalanuvchilari uchun yo&apos;riqnoma
          </p>
        </div>

        <p className="text-slate-600 leading-relaxed">
          Agar siz <strong>«Rus tili»</strong> ilovasidagi hisobingizni hamda unga bog&apos;langan
          barcha ma&apos;lumotlarni (ism, elektron pochta, to&apos;plangan ballar va reyting
          natijalarini) butunlay o&apos;chirib yubormoqchi bo&apos;lsangiz, quyidagi tartibda
          so&apos;rov yuborishingiz mumkin:
        </p>

        <ol className="list-decimal pl-6 text-slate-700 space-y-2">
          <li>
            Telegram orqali rasmiy qo&apos;llab-quvvatlash xizmatiga yozing:{" "}
            <a
              href="https://t.me/rustili24soat"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 underline font-semibold"
            >
              @rustili24soat
            </a>
          </li>
          <li>
            Xabarda ilovaga kirgan <strong>Google (Gmail) manzilingizni</strong> ko&apos;rsating
            va <em>«Hisobimni o&apos;chirishni so&apos;rayman»</em> deb yozing.
          </li>
          <li>
            So&apos;rovingiz 24 soat ichida ko&apos;rib chiqiladi va barcha ma&apos;lumotlaringiz
            ma&apos;lumotlar bazasidan qayta tiklanmaydigan qilib o&apos;chiriladi.
          </li>
        </ol>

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
