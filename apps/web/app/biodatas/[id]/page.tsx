"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import HalalBondhonHeader from "@/components/HalalBondhonHeader";
import HalalBondhonFooter from "@/components/HalalBondhonFooter";
import type { Lang } from "@/lib/dictionary";

interface BiodataDetail {
  _id: string;
  biodataCode: string;
  biodataType: "groom" | "bride";
  fullName: string;
  maritalStatus: "unmarried" | "divorced" | "widowed";
  hasChildren?: "yes" | "no";
  childrenCount?: number;
  birthYear: number;
  skinTone: string;
  height: string;
  weight: string;
  education: string;
  profession: string;
  division?: string;
  district: string;
  thana: string;
  village: string;
  ownPhone?: string | null;
  guardianPhone?: string | null;
  fatherProfession: string;
  brothersCount: number;
  sistersCount: number;
  financialDetails: string;
  partnerExpectations?: string;
  preferredDistrict?: string;
}

const maritalLabel: Record<string, { bn: string; en: string }> = {
  unmarried: { bn: "অবিবাহিত", en: "Unmarried" },
  divorced: { bn: "তালাকপ্রাপ্ত", en: "Divorced" },
  widowed: { bn: "বিধবা / বিপত্নীক", en: "Widowed" },
};

export default function BiodataDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [lang, setLang] = useState<Lang>("bn");
  const [biodata, setBiodata] = useState<BiodataDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [isContactUnlocked, setIsContactUnlocked] = useState(false);
  const [remainingCredits, setRemainingCredits] = useState(0);
  const [unlocking, setUnlocking] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    fetch(`/api/biodatas/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then((res) => {
        if (res.status === 404) {
          if (active) {
            setNotFound(true);
            setLoading(false);
          }
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        setBiodata(data.biodata || null);
        setIsContactUnlocked(Boolean(data.isContactUnlocked));
        setRemainingCredits(Number(data.remainingCredits || 0));
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleUnlockContact = async () => {
    if (!biodata?._id) return;
    setUnlocking(true);
    setContactError(null);

    try {
      const res = await fetch("/api/biodata/unlock-contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ biodataId: biodata._id }),
      });

      const data = await res.json();

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        setContactError(
          data.message ||
            "যোগাযোগ নম্বর দেখতে প্রিমিয়াম মেম্বারশিপ প্রয়োজন।"
        );
        return;
      }

      setBiodata((prev) =>
        prev
          ? {
              ...prev,
              ownPhone: data.ownPhone ?? "",
              guardianPhone: data.guardianPhone ?? "",
            }
          : prev
      );
      setIsContactUnlocked(true);
      setRemainingCredits(Number(data.remainingCredits ?? 0));
    } catch {
      setContactError("সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    } finally {
      setUnlocking(false);
    }
  };

  const currentYear = new Date().getFullYear();
  const age =
    biodata?.birthYear && biodata.birthYear > 1950
      ? Math.max(18, currentYear - biodata.birthYear)
      : null;

  const showChildrenInfo =
    biodata?.maritalStatus === "divorced" ||
    biodata?.maritalStatus === "widowed";
  const hasChildrenBool =
    biodata?.hasChildren === "yes" || Number(biodata?.childrenCount || 0) > 0;

  return (
    <div className="min-h-screen bg-[#f6f9f6] text-stone-900 flex flex-col">
      <HalalBondhonHeader
        lang={lang}
        onToggleLang={() => setLang((p) => (p === "bn" ? "en" : "bn"))}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10">
        <div className="mb-5 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b5d2b] hover:underline"
          >
            <span>←</span>
            <span>{lang === "bn" ? "হোমপেজে ফিরে যান" : "Back to Home"}</span>
          </Link>

          <Link
            href="/biodatas"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-stone-700 hover:text-[#0b5d2b]"
          >
            <span>{lang === "bn" ? "সব বায়োডাটা" : "All Biodatas"}</span>
            <span>→</span>
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-emerald-100 p-8 text-center text-sm font-semibold text-[#0b5d2b]">
            {lang === "bn" ? "বায়োডাটা লোড হচ্ছে..." : "Loading biodata..."}
          </div>
        ) : notFound || !biodata ? (
          <div className="bg-white rounded-2xl border border-red-100 p-8 text-center space-y-3">
            <h1 className="text-xl font-extrabold text-red-700">
              {lang === "bn" ? "বায়োডাটা পাওয়া যায়নি" : "Biodata Not Found"}
            </h1>
            <p className="text-sm text-stone-600">
              {lang === "bn"
                ? "এই বায়োডাটাটি ডাটাবেসে বিদ্যমান নেই বা মুছে ফেলা হয়েছে।"
                : "This biodata does not exist in the database."}
            </p>
            <Link
              href="/"
              className="inline-block bg-[#0b5d2b] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl"
            >
              {lang === "bn" ? "হোমে যান" : "Go Home"}
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#0b5d2b] to-[#137a3b] text-white p-6 sm:p-8 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#f5d061] text-stone-900 text-xs font-extrabold px-3 py-0.5 rounded-full">
                  {biodata.biodataCode}
                </span>
                <span className="bg-white/15 border border-white/30 text-white text-xs font-bold px-3 py-0.5 rounded-full">
                  {biodata.biodataType === "groom"
                    ? lang === "bn"
                      ? "পাত্রের বায়োডাটা"
                      : "Groom"
                    : lang === "bn"
                      ? "পাত্রীর বায়োডাটা"
                      : "Bride"}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold">
                {biodata.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100">
                {age ? `${age} ${lang === "bn" ? "বছর" : "years"}` : ""}
                {biodata.birthYear ? ` (${biodata.birthYear})` : ""} •{" "}
                {biodata.district}, {biodata.thana}
                {biodata.division ? ` (${biodata.division})` : ""}
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              {/* Personal Information */}
              <div className="space-y-3">
                <h2 className="text-base font-bold text-[#0b5d2b] border-l-4 border-[#0b5d2b] pl-2.5">
                  {lang === "bn" ? "ব্যক্তিগত তথ্য" : "Personal Information"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                    <span className="text-stone-500">
                      {lang === "bn" ? "বৈবাহিক অবস্থা:" : "Marital Status:"}
                    </span>
                    <span className="font-bold text-stone-900">
                      {maritalLabel[biodata.maritalStatus]?.[lang] ||
                        biodata.maritalStatus}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                    <span className="text-stone-500">
                      {lang === "bn" ? "জন্ম সাল:" : "Birth Year:"}
                    </span>
                    <span className="font-bold text-stone-900">
                      {biodata.birthYear}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                    <span className="text-stone-500">
                      {lang === "bn" ? "গায়ের রং:" : "Skin Tone:"}
                    </span>
                    <span className="font-bold text-stone-900">
                      {biodata.skinTone}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                    <span className="text-stone-500">
                      {lang === "bn" ? "উচ্চতা ও ওজন:" : "Height & Weight:"}
                    </span>
                    <span className="font-bold text-stone-900">
                      {biodata.height} • {biodata.weight}
                    </span>
                  </div>

                  {showChildrenInfo && (
                    <>
                      <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                        <span className="text-stone-500">
                          {lang === "bn" ? "সন্তান আছে কি না:" : "Has Children:"}
                        </span>
                        <span className="font-bold text-stone-900">
                          {hasChildrenBool
                            ? lang === "bn"
                              ? "সন্তান আছে"
                              : "Yes"
                            : lang === "bn"
                              ? "সন্তান নেই"
                              : "No"}
                        </span>
                      </div>
                      {hasChildrenBool && (
                        <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                          <span className="text-stone-500">
                            {lang === "bn" ? "সন্তানের সংখ্যা:" : "Children Count:"}
                          </span>
                          <span className="font-bold text-stone-900">
                            {Number(biodata.childrenCount || 1)}{" "}
                            {lang === "bn" ? "জন" : ""}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Education, Profession & Address */}
              <div className="space-y-3">
                <h2 className="text-base font-bold text-[#0b5d2b] border-l-4 border-[#0b5d2b] pl-2.5">
                  {lang === "bn"
                    ? "শিক্ষা, পেশা ও ঠিকানা"
                    : "Education, Profession & Address"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between gap-2">
                    <span className="text-stone-500">
                      {lang === "bn" ? "পড়ালেখা:" : "Education:"}
                    </span>
                    <span className="font-bold text-stone-900 text-right">
                      {biodata.education}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between gap-2">
                    <span className="text-stone-500">
                      {lang === "bn" ? "পেশা:" : "Profession:"}
                    </span>
                    <span className="font-bold text-stone-900 text-right">
                      {biodata.profession}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between gap-2">
                    <span className="text-stone-500">
                      {lang === "bn"
                        ? "বিভাগ / জেলা / থানা:"
                        : "Division / District / Thana:"}
                    </span>
                    <span className="font-bold text-stone-900 text-right">
                      {biodata.division ? `${biodata.division}, ` : ""}
                      {biodata.district}, {biodata.thana}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between gap-2">
                    <span className="text-stone-500">
                      {lang === "bn" ? "গ্রাম / এলাকা:" : "Village:"}
                    </span>
                    <span className="font-bold text-stone-900 text-right">
                      {biodata.village}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact Numbers Section (Hidden unless Premium) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#0b5d2b] border-l-4 border-[#0b5d2b] pl-2.5">
                    {lang === "bn"
                      ? "যোগাযোগের নম্বর"
                      : "Contact Information"}
                  </h2>
                  {isContactUnlocked && (
                    <span className="text-xs font-bold text-[#0b5d2b] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                      {lang === "bn"
                        ? `অবশিষ্ট ক্রেডিট: ${remainingCredits}`
                        : `Remaining Credits: ${remainingCredits}`}
                    </span>
                  )}
                </div>

                {isContactUnlocked &&
                (biodata.ownPhone || biodata.guardianPhone) ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200">
                      <p className="text-xs text-stone-600 mb-1">
                        {lang === "bn"
                          ? "নিজের মোবাইল নম্বর:"
                          : "Personal Mobile:"}
                      </p>
                      <p className="text-base font-extrabold text-[#0b5d2b]">
                        {biodata.ownPhone ||
                          (lang === "bn" ? "দেওয়া হয়নি" : "Not provided")}
                      </p>
                    </div>
                    <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200">
                      <p className="text-xs text-stone-600 mb-1">
                        {lang === "bn"
                          ? "অভিভাবকের মোবাইল নম্বর:"
                          : "Guardian Mobile:"}
                      </p>
                      <p className="text-base font-extrabold text-[#0b5d2b]">
                        {biodata.guardianPhone ||
                          (lang === "bn" ? "দেওয়া হয়নি" : "Not provided")}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="bg-white/80 p-3 rounded-lg border border-amber-200/80 flex items-center justify-between">
                        <span className="text-stone-600">
                          {lang === "bn" ? "নিজের নম্বর:" : "Personal No:"}
                        </span>
                        <span className="font-bold text-stone-500">
                          🔒 01XXXXXXXXX
                        </span>
                      </div>
                      <div className="bg-white/80 p-3 rounded-lg border border-amber-200/80 flex items-center justify-between">
                        <span className="text-stone-600">
                          {lang === "bn" ? "অভিভাবকের নম্বর:" : "Guardian No:"}
                        </span>
                        <span className="font-bold text-stone-500">
                          🔒 01XXXXXXXXX
                        </span>
                      </div>
                    </div>

                    {contactError && (
                      <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                        {contactError}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <p className="text-xs sm:text-sm text-stone-800 font-medium">
                        {lang === "bn"
                          ? "নিজের ও অভিভাবকের নম্বর দেখতে প্রিমিয়াম মেম্বারশিপ নিন।"
                          : "Get a premium membership to view personal & guardian phone numbers."}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleUnlockContact}
                          disabled={unlocking}
                          className="rounded-xl bg-[#0b5d2b] hover:bg-[#084721] text-white text-xs sm:text-sm font-bold px-4 py-2.5 transition disabled:opacity-60 cursor-pointer"
                        >
                          {unlocking
                            ? lang === "bn"
                              ? "চেক করা হচ্ছে..."
                              : "Checking..."
                            : lang === "bn"
                              ? "নম্বর দেখুন"
                              : "View Numbers"}
                        </button>

                        <Link
                          href="/premium"
                          className="rounded-xl bg-[#f5d061] hover:bg-[#e8be3e] text-stone-900 text-xs sm:text-sm font-extrabold px-4 py-2.5 transition"
                        >
                          {lang === "bn" ? "প্রিমিয়াম নিন →" : "Get Premium →"}
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Family & Financial Details */}
              <div className="space-y-3">
                <h2 className="text-base font-bold text-[#0b5d2b] border-l-4 border-[#0b5d2b] pl-2.5">
                  {lang === "bn"
                    ? "পারিবারিক ও আর্থিক তথ্য"
                    : "Family & Financial Details"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                    <span className="text-stone-500">
                      {lang === "bn" ? "বাবার পেশা:" : "Father:"}
                    </span>
                    <span className="font-bold text-stone-900">
                      {biodata.fatherProfession}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                    <span className="text-stone-500">
                      {lang === "bn" ? "ভাই:" : "Brothers:"}
                    </span>
                    <span className="font-bold text-stone-900">
                      {biodata.brothersCount}
                    </span>
                  </div>
                  <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex justify-between">
                    <span className="text-stone-500">
                      {lang === "bn" ? "বোন:" : "Sisters:"}
                    </span>
                    <span className="font-bold text-stone-900">
                      {biodata.sistersCount}
                    </span>
                  </div>
                </div>

                <div className="bg-[#f9fbf9] p-4 rounded-xl border border-stone-200 text-sm">
                  <p className="text-xs font-bold text-[#0b5d2b] mb-1">
                    {lang === "bn"
                      ? "আর্থিক অবস্থা বিস্তারিত:"
                      : "Financial Status Details:"}
                  </p>
                  <p className="text-stone-800 whitespace-pre-line leading-relaxed">
                    {biodata.financialDetails}
                  </p>
                </div>
              </div>

              {/* Partner Expectations */}
              {(biodata.preferredDistrict || biodata.partnerExpectations) && (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#0b5d2b] border-l-4 border-[#0b5d2b] pl-2.5">
                    {lang === "bn"
                      ? "কেমন জীবনসঙ্গী চাচ্ছেন"
                      : "Partner Expectations"}
                  </h2>

                  {biodata.preferredDistrict && (
                    <div className="bg-[#f9fbf9] p-3 rounded-lg border border-stone-100 flex flex-wrap justify-between gap-2 text-sm">
                      <span className="text-stone-500">
                        {lang === "bn"
                          ? "পছন্দের জেলা:"
                          : "Preferred District:"}
                      </span>
                      <span className="font-bold text-stone-900">
                        {biodata.preferredDistrict}
                      </span>
                    </div>
                  )}

                  {biodata.partnerExpectations && (
                    <div className="bg-[#f9fbf9] p-4 rounded-xl border border-stone-200 text-sm">
                      <p className="text-xs font-bold text-[#0b5d2b] mb-1">
                        {lang === "bn"
                          ? "জীবনসঙ্গীর প্রত্যাশা:"
                          : "Expected Partner Traits:"}
                      </p>
                      <p className="text-stone-800 whitespace-pre-line leading-relaxed">
                        {biodata.partnerExpectations}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <HalalBondhonFooter lang={lang} />
    </div>
  );
}