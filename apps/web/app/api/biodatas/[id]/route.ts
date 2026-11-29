import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import Biodata from "@/models/Biodata";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  [key: string]: unknown;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await dbConnect();

    let rawBiodata: unknown = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      rawBiodata = await Biodata.findById(id).lean();
    }
    if (!rawBiodata) {
      rawBiodata = await Biodata.findOne({ biodataCode: id }).lean();
    }

    const biodata = rawBiodata as BiodataRecord | null;

    if (!biodata) {
      return NextResponse.json(
        { message: "বায়োডাটা পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const rawSession = await getSession();
    const session = rawSession as SessionShape | null;
    const sessionUserId = session?.userId || session?.id || session?.sub;

    let isContactUnlocked = false;
    let remainingCredits = 0;

    if (sessionUserId) {
      const currentUser = await User.findById(sessionUserId).lean();
      if (currentUser) {
        remainingCredits = currentUser.contactCredits || 0;

        const isOwner =
          biodata.userId &&
          biodata.userId.toString() === currentUser._id.toString();

        const isAdmin = currentUser.role === "admin";

        const isAlreadyUnlocked = (currentUser.unlockedBiodatas || []).some(
          (unlockedId: { toString: () => string }) =>
            unlockedId.toString() === biodata._id.toString()
        );

        const isPremiumActive =
          Boolean(currentUser.isPremium) &&
          (!currentUser.premiumExpiresAt ||
            new Date(currentUser.premiumExpiresAt) > new Date()) &&
          remainingCredits > 0;

        if (isOwner || isAdmin || isAlreadyUnlocked || isPremiumActive) {
          isContactUnlocked = true;
        }
      }
    }

    const safeBiodata = {
      ...biodata,
      ownPhone: isContactUnlocked ? biodata.ownPhone || "" : null,
      guardianPhone: isContactUnlocked ? biodata.guardianPhone || "" : null,
    };

    return NextResponse.json(
      {
        biodata: safeBiodata,
        isContactUnlocked,
        remainingCredits,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Single Biodata Error:", error);
    return NextResponse.json(
      { message: "বায়োডাটা লোড করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}