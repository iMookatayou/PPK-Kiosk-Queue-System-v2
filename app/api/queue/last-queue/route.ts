// app/api/queue/last-queue/route.ts
import { NextResponse } from 'next/server'
import { getLastQueue } from '@/lib/queue-server-admin'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const lastQueue = await getLastQueue()
    return NextResponse.json({
      ok: true,
      lastQueue,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    console.error('[GET_LAST_QUEUE_ERROR]', err)
    return NextResponse.json(
      {
        ok: false,
        error: 'ไม่สามารถดึงคิวล่าสุดได้',
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    )
  }
}
