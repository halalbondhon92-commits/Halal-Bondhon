import { dbConnect } from "@/lib/db";
import { getSession } from "@/lib/auth";
import User from "@/models/User";

async function verifyAdmin() {
  try {
    const session = await getSession();
    if (!session) return null;

    await dbConnect();

    const sessionUserId =
      (session as { userId?: string; id?: string; sub?: string }).userId ||
      (session as { userId?: string; id?: string; sub?: string }).id ||
      (session as { userId?: string; id?: string; sub?: string }).sub;

    const sessionEmail = (session as { email?: string }).email;

    let adminUser = null;
    if (sessionUserId) {
      adminUser = await User.findById(sessionUserId).lean();
    }
    if (!adminUser && sessionEmail) {
      adminUser = await User.findOne({
        email: sessionEmail.toLowerCase().trim(),
      }).lean();
    }

    if (!adminUser || (adminUser as { role?: string }).role !== "admin") {
      return null;
    }

    return adminUser;
  } catch {
    return null;
  }
}