import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import PremiumRequest from "@/models/PremiumRequest";

const PLAN_CONFIG = {
  basic: {
    name: "স্টার্টার প্যাক (৳৪৯৯)",
    price: 499,
    credits: 3,
    durationDays: 30,
  },
  standard: {
    name: "প্লাস মেম্বারশিপ (৳৯৯৯)",
    price: 999,
    credits: 6,
    durationDays: 90,
  },
  guardian: {
    name: "ফ্যামিলি / গার্ডিয়ান প্যাক (৳১,৭৯৯)",
    price: 1799,
    credits: 10,
    durationDays: 180,
  },
} as const;

type PlanId = keyof typeof PLAN_CONFIG;

interface SessionShape {
  userId?: string;
  id?: string;
  sub?: string;
  email?: string;
  fullName?: string;
}

export async function POST(req: Request) {
  try {
    const rawSession = await getSession();
    const session = rawSession as SessionShape | null;
    const userId = session?.userId || session?.id || session?.sub;

    if (!userId) {
      return NextResponse.json(
        { message: "মেম্বারশিপ নিতে আগে লগইন করুন।" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const rawPlanId = String(body?.planId || "");
    const paymentMethod = String(body?.paymentMethod || "bkash");
    const senderPhone = String(body?.senderPhone || "").trim();
    const trxId = String(body?.trxId || "").trim();

    if (!rawPlanId || !(rawPlanId in PLAN_CONFIG)) {
      return NextResponse.json(
        { message: "সঠিক প্যাকেজ নির্বাচন করুন।" },
        { status: 400 }
      );
    }

    if (!senderPhone || !trxId) {
      return NextResponse.json(
        { message: "পেমেন্ট নম্বর এবং Transaction ID দিন।" },
        { status: 400 }
      );
    }

    await dbConnect();

    const duplicateTrx = await PremiumRequest.findOne({ trxId }).lean();
    if (duplicateTrx) {
      return NextResponse.json(
        { message: "এই Transaction ID ইতিমধ্যে জমা দেওয়া হয়েছে।" },
        { status: 400 }
      );
    }

    const planId = rawPlanId as PlanId;
    const plan = PLAN_CONFIG[planId];
    const resolvedMethod: "bkash" | "nagad" | "bank" =
      paymentMethod === "nagad" || paymentMethod === "bank"
        ? paymentMethod
        : "bkash";

    const created = await PremiumRequest.create({
      userId,
      userEmail: session?.email || "",
      userName: session?.fullName || session?.email || "Member",
      planId,
      planName: plan.name,
      price: plan.price,
      credits: plan.credits,
      durationDays: plan.durationDays,
      paymentMethod: resolvedMethod,
      senderPhone,
      trxId,
      status: "pending",
    });

    return NextResponse.json(
      {
        message: `জাযাকাল্লাহ খায়ের! "${plan.name}" প্যাকেজের রিকোয়েস্ট জমা হয়েছে (TrxID: ${trxId})। অ্যাডমিন যাচাই করলে আপনার অ্যাকাউন্টে ${plan.credits}টি বায়োডাটার নম্বর দেখার সুবিধা চালু হয়ে যাবে।`,
        request: created,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Premium Request Error:", error);
    return NextResponse.json(
      { message: "সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}