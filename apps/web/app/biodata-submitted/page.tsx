"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import HalalBondhonHeader from "@/components/HalalBondhonHeader";
import HalalBondhonFooter from "@/components/HalalBondhonFooter";
import type { Lang } from "@/lib/dictionary";

function BiodataSubmittedContent() {
  const searchParams = useSearchParams();
  const [lang, setLang] = useState<Lang>("bn");

  const biodataCode = searchParams.get("code")?.trim() || "";

  return (
    <div className="min-h-screen bg-[#f6f9f6] text-stone-900 flex flex-col">
      <HalalBondhonHeader
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === "bn" ? "en" : "bn"))}
      />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-xl w-full bg-white rounded-2xl border border-emerald-200/90 shadow-sm p-6 sm:p-10 text-center space-y-6">
          <div className="mx-auto w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-[#0b5d2b] flex items-center justify-center text-3xl font-extrabold">
            ✓
          </div>

          <div className="space-y-2">
            <p className="text-xs sm:text-sm font-bold text-[#0b5d2b] tracking-wide">
              {lang === "bn" ? "জাযাকাল্লাহ খায়ের" : "JazakAllahu Khayran"}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
              {lang === "bn"
                ? "আপনার বায়োডাটা সফলভাবে জমা হয়েছে"
                : "Your Biodata Has Been Submitted"}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
              {lang === "bn"
                ? "আমাদের টিম আপনার বায়োডাটা পর্যালোচনা ও যাচাই করছে। অনুমোদনের পর এটি প্ল্যাটফর্মে প্রকাশিত হবে।"
                : "Our team is reviewing and verifying your biodata. Once approved, it will be published on the platform."}
            </p>
          </div>

          {biodataCode && (
            <div className="rounded-xl bg-[#f6f9f6] border border-emerald-200 px-4 py-3 inline-flex flex-col sm:flex-row items-center gap-2">
              <span className="text-xs font-semibold text-stone-600">
                {lang === "bn" ? "আপনার বায়োডাটা কোড:" : "Your Biodata Code:"}
              </span>
              <span className="text-sm font-extrabold text-[#0b5d2b] bg-white border border-emerald-200 px-3 py-1 rounded-lg">
                {biodataCode}
              </span>
            </div>
          )}

          <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-4 text-left space-y-1.5 text-xs sm:text-sm text-stone-700">
            <p className="font-bold text-[#0b5d2b]">
              {lang === "bn" ? "পরবর্তী ধাপ:" : "What happens next:"}
            </p>
            <p>
              {lang === "bn"
                ? "• অ্যাডমিন যাচাই সম্পন্ন হলে বায়োডাটা অনুমোদিত হবে এবং আপনি ড্যাশবোর্ড থেকে স্ট্যাটাস দেখতে পারবেন।"
                : "• Once verified by the admin team, your biodata will go live and you can track its status from your dashboard."}
            </p>
            <p>
              {lang === "bn"
                ? "• প্রয়োজনে পরবর্তীতে ড্যাশবোর্ড থেকে বায়োডাটা আপডেট করতে পারবেন।"
                : "• You can update your biodata later from your dashboard whenever needed."}
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-xl bg-[#0b5d2b] hover:bg-[#084721] text-white text-xs sm:text-sm font-bold px-5 py-3 transition"
            >
              {lang === "bn" ? "ড্যাশবোর্ডে যান" : "Go to Dashboard"}
            </Link>

            <Link
              href="/biodatas"
              className="inline-flex items-center justify-center rounded-xl bg-white hover:bg-emerald-50 text-[#0b5d2b] border border-[#0b5d2b]/30 text-xs sm:text-sm font-bold px-5 py-3 transition"
            >
              {lang === "bn" ? "বায়োডাটা দেখুন" : "Browse Biodatas"}
            </Link>

            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs sm:text-sm font-bold px-5 py-3 transition"
            >
              {lang === "bn" ? "হোমপেজ" : "Home"}
            </Link>
          </div>
        </div>
      </main>

      <HalalBondhonFooter lang={lang} />
    </div>
  );
}

export default function BiodataSubmittedPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f9f6] flex items-center justify-center text-[#0b5d2b] font-semibold">
          লোড হচ্ছে...
        </div>
      }
    >
      <BiodataSubmittedContent />
    </Suspense>
  );
}