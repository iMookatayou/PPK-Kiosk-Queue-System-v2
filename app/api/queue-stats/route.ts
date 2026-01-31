// app/api/queue-stats/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

dayjs.extend(utc)
dayjs.extend(timezone)

export const dynamic = 'force-dynamic'
const TZ = 'Asia/Bangkok'

export async function GET() {
  try {
    const data = await prisma.dataQueue.findMany({
      orderBy: { date: 'asc' }
    })

    const formatted = data.map((item) => ({
      date: dayjs(item.date).tz(TZ).format('YYYY-MM-DD'),
      lastQueue: item.lastQueue ?? 0,
      previous: item.previousQueue != null
        ? {
            queue: item.previousQueue,
            label: `หมายเลขคิวก่อนรีเซ็ตคือ ${item.previousQueue}`,
          }
        : undefined,
    }))

    return NextResponse.json(formatted)
  } catch (err) {
    console.error('[QUEUE_STATS_ERROR]', err)
    return NextResponse.json(
      { ok: false, error: 'ไม่สามารถดึงสถิติคิวได้' },
      { status: 500 }
    )
  }
}
