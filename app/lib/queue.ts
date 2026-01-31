'use server'

import fs from 'fs/promises'
import path from 'path'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import { prisma } from '@/lib/prisma'

dayjs.extend(utc)
dayjs.extend(timezone)

const TIMEZONE = 'Asia/Bangkok'
const DEFAULT_OPEN = '06:30'
const DEFAULT_CLOSE = '16:20'

interface Settings {
  override?: {
    enabled: boolean
    openTime: string
    closeTime: string
  }
}

type QueueFileData = {
  lastQueue: number
  date: string
}

function getStrictToday(): string {
  return dayjs().tz(TIMEZONE).format('YYYY-MM-DD')
}

function getTodayMidnightUTC(): Date {
  const now = dayjs().tz(TIMEZONE)
  return new Date(Date.UTC(now.year(), now.month(), now.date()))
}

function getQueuePaths(date: string) {
  const dir = path.join(process.cwd(), 'data', 'queues')
  return { dir, queueFile: path.join(dir, `${date}.json`) }
}

async function loadSettings(): Promise<Settings> {
  try {
    const content = await fs.readFile(path.join(process.cwd(), 'data/settings.json'), 'utf-8')
    return JSON.parse(content)
  } catch {
    return {}
  }
}

function validateTime(time: string | undefined, fallback: string): string {
  if (!time) return fallback
  const [h, m] = time.split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallback
  if (h < 0 || h > 23 || m < 0 || m > 59) return fallback
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + m
}

async function readQueueFile(queueFile: string): Promise<QueueFileData | null> {
  try {
    const content = await fs.readFile(queueFile, 'utf-8')
    const data = JSON.parse(content)
    return {
      lastQueue: Number(data.lastQueue ?? 0) || 0,
      date: String(data.date ?? '')
    }
  } catch {
    return null
  }
}

async function writeQueueFile(queueFile: string, data: QueueFileData) {
  await fs.writeFile(queueFile, JSON.stringify(data, null, 2), 'utf-8')
}

export async function addQueue(): Promise<number> {
  const now = dayjs().tz(TIMEZONE)
  const nowHM = now.hour() * 60 + now.minute()

  const today = getStrictToday()
  const todayMidnightUTC = getTodayMidnightUTC()
  const { dir, queueFile } = getQueuePaths(today)

  await fs.mkdir(dir, { recursive: true })

  // โหลด settings เวลาเปิด/ปิด
  const settings = await loadSettings()
  const overrideEnabled = settings.override?.enabled === true

  const openStr = validateTime(overrideEnabled ? settings.override?.openTime : DEFAULT_OPEN, DEFAULT_OPEN)
  const closeStr = validateTime(overrideEnabled ? settings.override?.closeTime : DEFAULT_CLOSE, DEFAULT_CLOSE)

  const openHM = hmToMinutes(openStr)
  const closeHM = hmToMinutes(closeStr)

  const isOpen = nowHM >= openHM && nowHM < closeHM

  if (!isOpen) {
    throw new Error(`รับคิวได้เฉพาะเวลา ${openStr} – ${closeStr} หรือให้แอดมินเปิด Override`)
  }

  // โหลดคิวปัจจุบัน (ถ้าไม่มีไฟล์ให้เริ่มที่ 0)
  const existing = await readQueueFile(queueFile)
  const currentQueue = existing?.date === today ? (existing.lastQueue ?? 0) : 0

  const nextQueue = currentQueue + 1

  // เขียนไฟล์
  await writeQueueFile(queueFile, { lastQueue: nextQueue, date: today })

  // อัปเดต DB
  await prisma.dataQueue.upsert({
    where: { date: todayMidnightUTC },
    create: {
      date: todayMidnightUTC,
      lastQueue: nextQueue,
      previousQueue: 0,
      source: 'manual',
      location: null
    },
    update: {
      lastQueue: nextQueue,
      source: 'manual',
      location: null
    }
  })

  if (overrideEnabled) {
    console.log(`[OVERRIDE] kiosk รับคิวได้เพราะ override admin เปิดไว้`)
  }

  return nextQueue
}
