// app/api/time/route.ts
import { NextResponse } from "next/server";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

export const dynamic = "force-dynamic";

export async function GET() {
  const now = dayjs();                 // UTC base
  const bkk = now.tz("Asia/Bangkok");  // แปลงเพื่อ display

  return NextResponse.json({
    serverNowMs: now.valueOf(),            // source of truth
    serverNowIsoUtc: now.toISOString(),    // UTC ISO
    serverNowBkk: bkk.format("YYYY-MM-DD HH:mm:ss"),
    tz: "Asia/Bangkok",
    offsetMinutes: bkk.utcOffset(),        // 420
  });
}
