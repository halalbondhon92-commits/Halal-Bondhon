import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const gender = searchParams.get("gender") === "bride" ? "bride" : "groom";

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      return NextResponse.json(
        { error: "GOOGLE_CLIENT_ID is missing in environment variables." },
        { status: 500 }
      );
    }

    const baseUrl = (
      process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin
    ).replace(/\/+$/, "");
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    const authEndpoint = "https://accounts.google.com/o/oauth2/v2/auth";
    const googleAuthUrl = new URL(authEndpoint);
    googleAuthUrl.searchParams.set("client_id", clientId);
    googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
    googleAuthUrl.searchParams.set("response_type", "code");
    googleAuthUrl.searchParams.set("scope", "openid email profile");
    googleAuthUrl.searchParams.set("prompt", "select_account");
    googleAuthUrl.searchParams.set("state", gender);

    return NextResponse.redirect(googleAuthUrl.toString());
  } catch (err) {
    console.error("Google OAuth init error:", err);
    return NextResponse.json(
      { error: "Failed to initialize Google login." },
      { status: 500 }
    );
  }
}