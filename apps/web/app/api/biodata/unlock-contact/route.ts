import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import User from "@/models/User";
import Biodata from "@/models/Biodata";

interface SessionShape {
  userId?: string;
  id?: string;
  sub?: string;
}

interface BiodataRecord {
  _id: { toString: () => string };
  userId?: { toString: () => string };
  ownPhone?: string;
  guardianPhone?: string;
}

export async function POST(req: Request) {
  try {
    const rawSession = await getSession();
    const session = rawSession as SessionShape | null;
    const sessionUserId = session?.userId || session?.id || session?.sub;

    if (!sessionUserId) {
      return NextResponse.json(
        { requiresLogin: true, message: "নম্বর দেখতে আগে লগইন করুন।" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const biodataId = String(body?.biodataId || "").trim();

    if (!biodataId) {
      return NextResponse.json(
        { message: "বায়োডাটা আইডি পাওয়া যায়নি।" },
        { status: 400 }
      );
    }

    await dbConnect();

    const user = await User.findById(sessionUserId);
    const biodataDoc = await Biodata.findById(biodataId).lean();
    const biodata = biodataDoc as BiodataRecord | null;

    if (!user || !biodata) {
      return NextResponse.json(
        { message: "তথ্য পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const ownPhone = biodata.ownPhone || "";
    const guardianPhone = biodata.guardianPhone || "";

    // নিজের বায়োডাটা হলে ফ্রি দেখা যাবে
    if (biodata.userId && biodata.userId.toString() === user._id.toString()) {
      return NextResponse.json({
        ownPhone,
        guardianPhone,
        remainingCredits: user.contactCredits || 0,
      });
    }

    // আগে থেকেই আনলক করা থাকলে ক্রেডিট কাটবে না
    const alreadyUnlocked = (user.unlockedBiodatas || []).some(
      (id: { toString: () => string }) => id.toString() === biodataId
    );

    if (alreadyUnlocked) {
      return NextResponse.json({
        ownPhone,
        guardianPhone,
        remainingCredits: user.contactCredits || 0,
      });
    }

    const isExpired =
      user.premiumExpiresAt && new Date(user.premiumExpiresAt) < new Date();

    if (!user.isPremium || isExpired || (user.contactCredits || 0) <= 0) {
      return NextResponse.json(
        {
          requiresPremium: true,
          message:
            "যোগাযোগ নম্বর দেখতে প্রিমিয়াম মেম্বারশিপ প্রয়োজন অথবা আপনার ক্রেডিট শেষ হয়ে গেছে।",
        },
        { status: 403 }
      );
    }

    // ১টি ক্রেডিট কেটে আনলক লিস্টে যোগ করা
    user.contactCredits = Math.max(0, (user.contactCredits || 0) - 1);
    user.unlockedBiodatas = [...(user.unlockedBiodatas || []), biodata._id];
    await user.save();

    return NextResponse.json({
      ownPhone,
      guardianPhone,
      remainingCredits: user.contactCredits,
    });
  } catch (error) {
    console.error("Unlock Contact Error:", error);
    return NextResponse.json(
      { message: "সার্ভারে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}