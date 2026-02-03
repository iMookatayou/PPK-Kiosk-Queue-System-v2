import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Legacy endpoint:
 * เดิมจะ forward ไป screening backend เพื่อ verify
 * ตอนนี้เปลี่ยนเป็น verify จาก cookie ของ kiosk เอง (sb_queue_role / sb_username)
 * เพื่อเลี่ยงปัญหา Sanctum cross-site/session 401
 */

function pickRole(req: NextRequest) {
  const role = req.cookies.get("sb_queue_role")?.value || null;
  if (role === "queue_admin" || role === "queue_user") return role;
  return null;
}

export async function POST(req: NextRequest) {
  const role = pickRole(req);
  const username = req.cookies.get("sb_username")?.value || null;

  if (!role) {
    return NextResponse.json(
      { ok: false, reason: "unauthorized" },
      { status: 401 }
    );
  }

  return NextResponse.json(
    { ok: true, queue_role: role, username },
    { status: 200 }
  );
}

export async function GET(req: NextRequest) {
  return POST(req);
}
