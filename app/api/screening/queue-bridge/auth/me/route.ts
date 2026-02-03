import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const queueRole = req.cookies.get("sb_queue_role")?.value || null;
  const username = req.cookies.get("sb_username")?.value || null;

  if (!queueRole) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  return NextResponse.json(
    { ok: true, queue_role: queueRole, username },
    { status: 200 }
  );
}
