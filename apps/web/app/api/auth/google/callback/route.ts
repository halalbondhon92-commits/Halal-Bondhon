import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { createSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const gender = searchParams.get("state") === "bride" ? "bride" : "groom";
  const baseUrl = req.nextUrl.origin;

  if (!code) {
    return NextResponse.redirect(`${baseUrl}/register?error=google_failed`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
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
      console.error("Google Token Error:", tokenData);
      return NextResponse.redirect(`${baseUrl}/register?error=token_failed`);
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    if (!profile.email) {
      return NextResponse.redirect(`${baseUrl}/register?error=no_email`);
    }

    await dbConnect();
    let user = await User.findOne({ email: profile.email.toLowerCase().trim() });

    if (!user) {
      user = await User.create({
        fullName: profile.name || profile.email.split("@")[0],
        email: profile.email.toLowerCase().trim(),
        phone: "",
        gender,
        role: "user",
        isVerified: true,
      });
    }

    await createSession({
      userId: user._id.toString(),
      email: user.email,
      fullName: user.fullName,
      gender: user.gender,
      role: user.role,
    });

    return NextResponse.redirect(`${baseUrl}/dashboard`);
  } catch (error) {
    console.error("Google Callback Error:", error);
    return NextResponse.redirect(`${baseUrl}/register?error=server_error`);
  }
}