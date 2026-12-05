import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import User from "@/models/User";
import Biodata from "@/models/Biodata";
import PremiumRequest from "@/models/PremiumRequest";

async function verifyAdmin() {
  try {
    const session = await getSession();
    if (!session) return null;

    await dbConnect();

    const s = session as {
      userId?: string;
      id?: string;
      sub?: string;
      email?: string;
    };
    const sessionUserId = s.userId || s.id || s.sub;
    const sessionEmail = s.email;

    let adminUser: unknown = null;
    if (sessionUserId) {
      adminUser = await User.findById(sessionUserId).lean();
    }
    if (!adminUser && sessionEmail) {
      adminUser = await User.findOne({
        email: sessionEmail.toLowerCase().trim(),
      }).lean();
    }

    const userRecord = adminUser as { role?: string } | null;
    if (!userRecord || userRecord.role !== "admin") {
      return null;
    }

    return userRecord;
  } catch {
    return null;
  }
}

const ALLOWED_BIODATA_FIELDS = [
  "biodataType",
  "fullName",
  "maritalStatus",
  "birthYear",
  "skinTone",
  "height",
  "weight",
  "education",
  "profession",
  "district",
  "thana",
  "village",
  "ownPhone",
  "guardianPhone",
  "fatherProfession",
  "brothersCount",
  "sistersCount",
  "financialDetails",
  "status",
  "isFeatured",
] as const;

export async function GET() {
  const admin = await verifyAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized: Admin access required" },
      { status: 403 }
    );
  }

  await dbConnect();

  const [rawUsers, rawBiodatas, rawRequests] = await Promise.all([
    User.find({}).select("-password").sort({ createdAt: -1 }).lean(),
    Biodata.find({}).sort({ createdAt: -1 }).lean(),
    PremiumRequest.find({}).sort({ createdAt: -1 }).lean(),
  ]);

  const users = (Array.isArray(rawUsers) ? rawUsers : []) as unknown as Array<{
    isPremium?: boolean;
  }>;
  const biodatas = (
    Array.isArray(rawBiodatas) ? rawBiodatas : []
  ) as unknown as Array<{
    status?: string;
  }>;
  const premiumRequests = (
    Array.isArray(rawRequests) ? rawRequests : []
  ) as unknown as Array<{
    status?: string;
  }>;

  const stats = {
    totalUsers: users.length,
    premiumUsers: users.filter((u) => Boolean(u.isPremium)).length,
    totalBiodatas: biodatas.length,
    pendingBiodatas: biodatas.filter((b) => (b.status || "pending") === "pending")
      .length,
    approvedBiodatas: biodatas.filter((b) => b.status === "approved").length,
    pendingPremiumRequests: premiumRequests.filter(
      (r) => (r.status || "pending") === "pending"
    ).length,
  };

  return NextResponse.json({ stats, users, biodatas, premiumRequests });
}

export async function PATCH(req: NextRequest) {
  const admin = await verifyAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    await dbConnect();

    const body = await req.json();
    const targetType = String(body?.targetType || "");
    const id = String(body?.id || "");
    const updates = body?.updates;

    if (!targetType || !id || !updates || typeof updates !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    if (targetType === "biodata") {
      const sanitizedUpdates: Record<string, unknown> = {};
      const rawUpdates = updates as Record<string, unknown>;

      for (const field of ALLOWED_BIODATA_FIELDS) {
        if (field in rawUpdates && rawUpdates[field] !== undefined) {
          if (field === "birthYear") {
            const parsedYear = Number(rawUpdates[field]);
            if (!Number.isNaN(parsedYear) && parsedYear > 0) {
              sanitizedUpdates[field] = parsedYear;
            }
          } else if (field === "brothersCount" || field === "sistersCount") {
            const parsedCount = Number(rawUpdates[field]);
            sanitizedUpdates[field] = Number.isNaN(parsedCount)
              ? 0
              : Math.max(0, parsedCount);
          } else if (typeof rawUpdates[field] === "string") {
            sanitizedUpdates[field] = rawUpdates[field].trim();
          } else {
            sanitizedUpdates[field] = rawUpdates[field];
          }
        }
      }

      const updated = await Biodata.findByIdAndUpdate(
        id,
        { $set: sanitizedUpdates },
        { new: true, runValidators: true }
      ).lean();

      if (!updated) {
        return NextResponse.json({ error: "Biodata not found" }, { status: 404 });
      }
      return NextResponse.json({ message: "Biodata updated", item: updated });
    }

    if (targetType === "user") {
      const updated = await User.findByIdAndUpdate(id, updates, {
        new: true,
      })
        .select("-password")
        .lean();
      if (!updated) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      return NextResponse.json({ message: "User updated", item: updated });
    }

    if (targetType === "premiumRequest") {
      const requestDoc = await PremiumRequest.findById(id);
      if (!requestDoc) {
        return NextResponse.json(
          { error: "Premium request not found" },
          { status: 404 }
        );
      }

      const nextStatus = String(updates.status || "") as
        | "pending"
        | "approved"
        | "rejected";
      if (!["pending", "approved", "rejected"].includes(nextStatus)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }

      if (nextStatus === "approved" && requestDoc.status !== "approved") {
        const user = await User.findById(requestDoc.userId);
        if (!user) {
          return NextResponse.json(
            { error: "Associated user not found" },
            { status: 404 }
          );
        }

        const now = new Date();
        const currentExpiry =
          user.premiumExpiresAt && new Date(user.premiumExpiresAt) > now
            ? new Date(user.premiumExpiresAt)
            : now;

        const newExpiry = new Date(
          currentExpiry.getTime() +
            Number(requestDoc.durationDays || 30) * 24 * 60 * 60 * 1000
        );

        user.isPremium = true;
        user.premiumPlan = requestDoc.planId;
        user.contactCredits =
          Number(user.contactCredits || 0) + Number(requestDoc.credits || 0);
        user.premiumExpiresAt = newExpiry;
        await user.save();
      }

      requestDoc.status = nextStatus;
      await requestDoc.save();

      return NextResponse.json({
        message:
          nextStatus === "approved"
            ? "Premium membership approved & credits added"
            : "Premium request updated",
        item: requestDoc,
      });
    }

    return NextResponse.json({ error: "Unknown targetType" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await verifyAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const targetType = searchParams.get("targetType");
    const id = searchParams.get("id");

    if (!targetType || !id) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 }
      );
    }

    if (targetType === "biodata") {
      await Biodata.findByIdAndDelete(id);
      return NextResponse.json({ message: "Biodata deleted" });
    }

    if (targetType === "user") {
      await User.findByIdAndDelete(id);
      return NextResponse.json({ message: "User deleted" });
    }

    if (targetType === "premiumRequest") {
      await PremiumRequest.findByIdAndDelete(id);
      return NextResponse.json({ message: "Premium request deleted" });
    }

    return NextResponse.json({ error: "Invalid targetType" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}