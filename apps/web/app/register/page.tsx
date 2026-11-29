"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import HalalBondhonHeader from "@/components/HalalBondhonHeader";
import HalalBondhonFooter from "@/components/HalalBondhonFooter";
import type { Lang } from "@/lib/dictionary";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [lang, setLang] = useState<Lang>("bn");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    gender: "groom",
    password: "",
  });

  useEffect(() => {
    const oauthError = searchParams.get("error");
    if (!oauthError) return;

    const errorMessages: Record<string, string> = {
      google_failed:
        lang === "bn"
          ? "Google অনুমোদন সম্পন্ন হয়নি, আবার চেষ্টা করুন।"
          : "Google authorization failed. Please try again.",
      token_failed:
        lang === "bn"
          ? "Google টোকেন যাচাই করা যায়নি। Client Secret ও Redirect URI চেক করুন।"
          : "Failed to verify Google token. Check Client Secret and Redirect URI.",
      no_email:
        lang === "bn"
          ? "Google অ্যাকাউন্ট থেকে ইমেইল পাওয়া যায়নি।"
          : "Email could not be retrieved from Google account.",
      server_error:
        lang === "bn"
          ? "সার্ভারে সমস্যা হয়েছে। ডাটাবেস বা সেশন কনফিগারেশন চেক করুন।"
          : "Server error occurred. Check database or session configuration.",
    };

    setError(
      errorMessages[oauthError] ||
        (lang === "bn" ? `লগইন ত্রুটি: ${oauthError}` : `Auth error: ${oauthError}`)
    );
  }, [searchParams, lang]);

  const handleGoogleRegister = () => {
    window.location.href = `/api/auth/google?gender=${formData.gender}`;
  };

  const handleEmailChange = (val: string) => {
    setFormData((prev) => ({ ...prev, email: val }));
  };

  const appendGmailDomain = () => {
    const raw = formData.email.trim();
    if (raw && !raw.includes("@")) {
      setFormData((prev) => ({ ...prev, email: `${raw}@gmail.com` }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const normalizedEmail =
      formData.email.trim() && !formData.email.includes("@")
        ? `${formData.email.trim()}@gmail.com`
        : formData.email.trim();

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: normalizedEmail,
          gender: formData.gender,
          password: formData.password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "রেজিস্ট্রেশন ব্যর্থ হয়েছে।");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(
        lang === "bn"
          ? "নেটওয়ার্ক সমস্যা হয়েছে, আবার চেষ্টা করুন।"
          : "Network error. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f9f6] flex flex-col">
      <HalalBondhonHeader
        lang={lang}
        onToggleLang={() => setLang((p) => (p === "bn" ? "en" : "bn"))}
      />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-emerald-100 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold text-[#0b5d2b]">
              {lang === "bn" ? "নতুন অ্যাকাউন্ট তৈরি করুন" : "Create an Account"}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600">
              {lang === "bn"
                ? "হালালবন্ধনে আপনার বায়োডাটা তৈরি করতে রেজিস্ট্রেশন করুন"
                : "Register to create your biodata on HalalBondhon"}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm px-3.5 py-2.5 rounded-lg">
              {error}
            </div>
          )}

          {/* Account Type Selector (Applies to both Gmail & Manual Register) */}
          <div>
            <label
              htmlFor="reg-gender"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              {lang === "bn" ? "কার জন্য অ্যাকাউন্ট খুলছেন?" : "Biodata For"}
            </label>
            <select
              id="reg-gender"
              value={formData.gender}
              onChange={(e) =>
                setFormData({ ...formData, gender: e.target.value })
              }
              className="w-full h-10 rounded-lg border border-stone-300 px-3 text-sm text-stone-900 bg-white focus:outline-none focus:border-[#0b5d2b]"
            >
              <option value="groom">
                {lang === "bn" ? "পাত্র (Groom)" : "Groom"}
              </option>
              <option value="bride">
                {lang === "bn" ? "পাত্রী (Bride)" : "Bride"}
              </option>
            </select>
          </div>

          {/* One-Click Auto Gmail Registration Button */}
          <button
            type="button"
            onClick={handleGoogleRegister}
            className="w-full h-11 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 font-bold text-sm flex items-center justify-center gap-2.5 shadow-xs transition cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.6 2.8C6.1 7.2 8.8 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.7-.2-2.5H12v4.8h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
              />
              <path
                fill="#FBBC05"
                d="M5.2 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.6-2.8z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.2 0-5.9-2.2-6.8-5.1l-3.6 2.8C3.5 21.1 7.4 24 12 24z"
              />
            </svg>
            <span>
              {lang === "bn"
                ? "অটো জিমেইল দিয়ে রেজিস্টার করুন"
                : "Continue with Gmail"}
            </span>
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-stone-200 w-full" />
            <span className="bg-white px-3 text-xs text-stone-400">
              {lang === "bn" ? "অথবা ইমেইল দিয়ে" : "OR"}
            </span>
            <div className="border-t border-stone-200 w-full" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                {lang === "bn" ? "পূর্ণ নাম" : "Full Name"}
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={formData.fullName}
                onChange={(e) =>
                  setFormData({ ...formData, fullName: e.target.value })
                }
                placeholder={
                  lang === "bn" ? "আপনার পূর্ণ নাম লিখুন" : "Enter full name"
                }
                className="w-full h-10 rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:outline-none focus:border-[#0b5d2b]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-stone-700"
                >
                  {lang === "bn"
                    ? "জিমেইল / ইমেইল ঠিকানা"
                    : "Gmail / Email Address"}
                </label>
                {formData.email && !formData.email.includes("@") && (
                  <button
                    type="button"
                    onClick={appendGmailDomain}
                    className="text-[11px] font-semibold text-[#0b5d2b] hover:underline cursor-pointer"
                  >
                    + @gmail.com যোগ করুন
                  </button>
                )}
              </div>
              <input
                id="reg-email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full h-10 rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:outline-none focus:border-[#0b5d2b]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                {lang === "bn" ? "পাসওয়ার্ড" : "Password"}
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder="******"
                  className="w-full h-10 rounded-lg border border-stone-300 pl-3 pr-14 text-sm text-stone-900 focus:outline-none focus:border-[#0b5d2b]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#0b5d2b] hover:underline cursor-pointer"
                >
                  {showPassword
                    ? lang === "bn"
                      ? "লুকান"
                      : "Hide"
                    : lang === "bn"
                      ? "দেখুন"
                      : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-[#0b5d2b] hover:bg-[#084721] text-white font-bold text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? lang === "bn"
                  ? "অপেক্ষা করুন..."
                  : "Creating..."
                : lang === "bn"
                  ? "রেজিস্টার করুন"
                  : "Register"}
            </button>
          </form>

          <p className="text-center text-xs sm:text-sm text-stone-600">
            {lang === "bn"
              ? "ইতিমধ্যে অ্যাকাউন্ট আছে? "
              : "Already have an account? "}
            <Link
              className="font-bold text-[#0b5d2b] hover:underline"
              href="/login"
            >
              {lang === "bn" ? "লগইন করুন" : "Login"}
            </Link>
          </p>
        </div>
      </main>

      <HalalBondhonFooter lang={lang} />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f9f6] flex items-center justify-center text-[#0b5d2b] font-semibold">
          লোড হচ্ছে...
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}