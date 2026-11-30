import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveBaseUrl(req: NextRequest): string {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_BASE_URL?.trim();
  if (configuredBaseUrl) {
    return configuredBaseUrl.replace(/\/+$/, "");
  }

  const forwardedHost = req.headers.get("x-forwarded-host")?.trim();
  const host = forwardedHost || req.headers.get("host")?.trim() || req.nextUrl.host;
  const forwardedProto = req.headers.get("x-forwarded-proto")?.trim();
  const protocol =
    forwardedProto ||
    (host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

  return `${protocol}://${host}`.replace(/\/+$/, "");
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const gender = searchParams.get("state") === "bride" ? "bride" : "groom";
  const baseUrl = resolveBaseUrl(req);

  if (!code) {
    return NextResponse.redirect(`${baseUrl}/register?error=google_failed`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    console.error("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET");
    return NextResponse.redirect(`${baseUrl}/register?error=token_failed`);
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("Google Token Error:", {
        status: tokenRes.status,
        redirectUri,
        tokenData,
      });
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
    const normalizedEmail = String(profile.email).toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      user = await User.create({
        fullName: profile.name || normalizedEmail.split("@")[0],
        email: normalizedEmail,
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