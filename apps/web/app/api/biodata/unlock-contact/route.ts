import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import User from "@/models/User";
import Biodata from "@/models/Biodata";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SessionShape {
  userId?: string;
  id?: string;
  sub?: string;
  email?: string;
}

interface BiodataRecord {
  _id: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  ownPhone?: string;
  guardianPhone?: string;
}

export async function POST(req: Request) {
  try {
    const rawSession = await getSession();
    const session = rawSession as SessionShape | null;
    const sessionUserId = session?.userId || session?.id || session?.sub;
    const sessionEmail = session?.email;

    if (!sessionUserId && !sessionEmail) {
      return NextResponse.json(
        { requiresLogin: true, message: "নম্বর দেখতে আগে লগইন করুন।" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const biodataId = String(body?.biodataId || "").trim();

    if (!biodataId || !mongoose.Types.ObjectId.isValid(biodataId)) {
      return NextResponse.json(
        { message: "সঠিক বায়োডাটা আইডি পাওয়া যায়নি।" },
        { status: 400 }
      );
    }

    await dbConnect();

    let user =
      sessionUserId && mongoose.Types.ObjectId.isValid(sessionUserId)
        ? await User.findById(sessionUserId)
        : null;

    if (!user && sessionEmail) {
      user = await User.findOne({
        email: String(sessionEmail).toLowerCase().trim(),
      });
    }

    const biodataDoc = await Biodata.findById(biodataId).lean();
    const biodata = biodataDoc as unknown as BiodataRecord | null;

    if (!user || !biodata) {
      return NextResponse.json(
        { message: "তথ্য পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const ownPhone = biodata.ownPhone || "";
    const guardianPhone = biodata.guardianPhone || "";

    // অ্যাডমিন বা নিজের বায়োডাটা হলে ক্রেডিট না কেটেই দেখা যাবে
    const isOwner = Boolean(
      biodata.userId && biodata.userId.toString() === user._id.toString()
    );
    const isAdmin = user.role === "admin";

    if (isOwner || isAdmin) {
      return NextResponse.json({
        ownPhone,
        guardianPhone,
        remainingCredits: Number(user.contactCredits || 0),
      });
    }

    const unlockedList = (user.unlockedBiodatas || []) as unknown as Array<
      mongoose.Types.ObjectId | string
    >;

    // আগে থেকেই আনলক করা থাকলে ক্রেডিট কাটবে না
    const alreadyUnlocked = unlockedList.some(
      (id) => id.toString() === biodataId
    );

    if (alreadyUnlocked) {
      return NextResponse.json({
        ownPhone,
        guardianPhone,
        remainingCredits: Number(user.contactCredits || 0),
      });
    }

    const isExpired = Boolean(
      user.premiumExpiresAt && new Date(user.premiumExpiresAt) < new Date()
    );

    if (!user.isPremium || isExpired || Number(user.contactCredits || 0) <= 0) {
      return NextResponse.json(
        {
          requiresPremium: true,
          message:
            "যোগাযোগ নম্বর দেখতে প্রিমিয়াম মেম্বারশিপ প্রয়োজন অথবা আপনার ক্রেডিট শেষ হয়ে গেছে।",
        },
        { status: 403 }
      );
    }

    const targetObjectId = new mongoose.Types.ObjectId(biodataId);
    const normalizedUnlockedIds = Array.from(
      new Set([
        ...unlockedList
          .map((id) => String(id))
          .filter((idStr) => mongoose.Types.ObjectId.isValid(idStr)),
        targetObjectId.toString(),
      ])
    ).map((idStr) => new mongoose.Types.ObjectId(idStr));

    user.contactCredits = Math.max(0, Number(user.contactCredits || 0) - 1);
    (user as unknown as { unlockedBiodatas: mongoose.Types.ObjectId[] })
      .unlockedBiodatas = normalizedUnlockedIds;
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