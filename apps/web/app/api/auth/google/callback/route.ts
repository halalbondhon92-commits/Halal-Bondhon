import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const gender = searchParams.get("state") === "bride" ? "bride" : "groom";
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin;

  if (!code) {
    return NextResponse.redirect(`${baseUrl}/register?error=google_failed`);
  }

  try {
    const tokenRes = await fetch("[https://oauth2.googleapis.com/token](https://oauth2.googleapis.com/token)", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${baseUrl}/register?error=token_failed`);
    }

    const profileRes = await fetch("[https://www.googleapis.com/oauth2/v2/userinfo](https://www.googleapis.com/oauth2/v2/userinfo)", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    await dbConnect();
    let user = await User.findOne({ email: profile.email.toLowerCase() });
    let isNew = false;

    if (!user) {
      isNew = true;
      user = await User.create({
        fullName: profile.name || profile.email.split("@")[0],
        email: profile.email.toLowerCase(),
        phone: "",
        gender,
        password: "",
        role: "user",
        isVerified: true,
      });
    }

    const jwtToken = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );

    const destination = isNew ? "/create-biodata?welcome=1" : "/dashboard";
    const response = NextResponse.redirect(`${baseUrl}${destination}`);

    response.cookies.set("token", jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.redirect(`${baseUrl}/register?error=server_error`);
  }
}