// app/api/queue/reset/route.ts
import { NextResponse } from 'next/server'
import { autoResetIfOutOfServiceTime } from '@/lib/queue-server-admin'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const didReset = await autoResetIfOutOfServiceTime()

    if (didReset) {
      return NextResponse.json({
        success: true,
        msg: '✅ รีเซ็ตคิวเรียบร้อย',
      })
    }

    return NextResponse.json({
      success: false,
      msg: '⚠️ ยังไม่ถึงเวลารีเซ็ต หรือไม่มีคิวค้าง',
    })
  } catch (err) {
    console.error('[RESET_API_ERROR]', err)
    return NextResponse.json(
      {
        success: false,
        msg: '❌ เกิดข้อผิดพลาดระหว่างรีเซ็ตคิว',
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    )
  }
}
