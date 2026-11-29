import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import Biodata from "@/models/Biodata";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await dbConnect();

    let biodata = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      biodata = await Biodata.findById(id).lean();
    }
    if (!biodata) {
      biodata = await Biodata.findOne({ biodataCode: id }).lean();
    }

    if (!biodata) {
      return NextResponse.json(
        { message: "বায়োডাটা পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const session = await getSession();
    let isContactUnlocked = false;
    let remainingCredits = 0;

    if (session?.userId) {
      const currentUser = await User.findById(session.userId).lean();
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