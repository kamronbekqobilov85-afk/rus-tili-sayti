import type { Metadata } from "next";
import Header from "../components/Header";
import DownloadPanel from "../components/DownloadPanel";
import { pageShell } from "../components/ui";

export const metadata: Metadata = {
  title: "Ilovani yuklab olish",
  description: "Rus tili ilovasini Android, iPhone yoki kompyuterga bepul o'rnating.",
};

export default function YuklabPage() {
  return (
    <div className={pageShell}>
      <Header />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:py-8">
        <DownloadPanel />
      </main>
    </div>
  );
}
