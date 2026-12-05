import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Biodata from "@/models/Biodata";
import { getSession } from "@/lib/auth"; // আপনার সেশন চেক ফাংশন অনুযায়ী নাম মিলিয়ে নেবেন

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "অনুমতি নেই।" }, { status: 403 });
    }

    const { id } = await params;
    await dbConnect();
    const biodata = await Biodata.findById(id).lean();

    if (!biodata) {
      return NextResponse.json(
        { message: "বায়োডাটা পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    return NextResponse.json({ biodata });
  } catch {
    return NextResponse.json(
      { message: "সার্ভারে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "অনুমতি নেই।" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();

    await dbConnect();

    const updated = await Biodata.findByIdAndUpdate(
      id,
      {
        $set: {
          biodataType: body.biodataType,
          fullName: String(body.fullName || "").trim(),
          maritalStatus: body.maritalStatus,
          birthYear: Number(body.birthYear),
          skinTone: String(body.skinTone || "").trim(),
          height: String(body.height || "").trim(),
          weight: String(body.weight || "").trim(),
          education: String(body.education || "").trim(),
          profession: String(body.profession || "").trim(),
          district: String(body.district || "").trim(),
          thana: String(body.thana || "").trim(),
          village: String(body.village || "").trim(),
          ownPhone: String(body.ownPhone || "").trim(),
          guardianPhone: String(body.guardianPhone || "").trim(),
          fatherProfession: String(body.fatherProfession || "").trim(),
          brothersCount: Number(body.brothersCount ?? 0),
          sistersCount: Number(body.sistersCount ?? 0),
          financialDetails: String(body.financialDetails || "").trim(),
          ...(body.status ? { status: body.status } : {}),
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { message: "বায়োডাটা পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "বায়োডাটা সফলভাবে আপডেট হয়েছে।",
      biodata: updated,
    });
  } catch {
    return NextResponse.json(
      { message: "আপডেট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}