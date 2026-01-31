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
  previous?: {
    queue: number
    label?: string
  }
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
    // normalize
    return {
      lastQueue: Number(data.lastQueue ?? 0) || 0,
      date: String(data.date ?? ''),
      previous: data.previous
    }
  } catch {
    return null
  }
}

async function writeQueueFile(queueFile: string, data: QueueFileData) {
  await fs.writeFile(queueFile, JSON.stringify(data, null, 2), 'utf-8')
}

export async function getLastQueue(): Promise<number> {
  const today = getStrictToday()
  const { queueFile } = getQueuePaths(today)
  const data = await readQueueFile(queueFile)
  return data?.lastQueue ?? 0
}

//รีเซ็ตคิวเมื่อ "อยู่นอกเวลาทำการ" และ "มีคิวค้าง (>0)" หรือเมื่อไฟล์ยังไม่มี/วันใหม่ คืนค่า true เมื่อมีการรีเซ็ตจริง
export async function autoResetIfOutOfServiceTime(): Promise<boolean> {
  const now = dayjs().tz(TIMEZONE)
  const nowHM = now.hour() * 60 + now.minute()

  const today = getStrictToday()
  const todayMidnightUTC = getTodayMidnightUTC()
  const { dir, queueFile } = getQueuePaths(today)

  await fs.mkdir(dir, { recursive: true })

  const settings = await loadSettings()
  const override = settings.override

  const openTime = validateTime(override?.enabled ? override.openTime : DEFAULT_OPEN, DEFAULT_OPEN)
  const closeTime = validateTime(override?.enabled ? override.closeTime : DEFAULT_CLOSE, DEFAULT_CLOSE)

  const openHM = hmToMinutes(openTime)
  const closeHM = hmToMinutes(closeTime)

  // อ่านไฟล์คิวของ "วันนี้"
  const existing = await readQueueFile(queueFile)

  // ถ้าไฟล์ยังไม่มี → ถือว่าเริ่มวันใหม่ ให้สร้างไฟล์คิว = 0 (ถือว่า reset)
  if (!existing) {
    const resetData: QueueFileData = { lastQueue: 0, date: today }
    await writeQueueFile(queueFile, resetData)

    await prisma.dataQueue.upsert({
      where: { date: todayMidnightUTC },
      create: {
        date: todayMidnightUTC,
        lastQueue: 0,
        previousQueue: 0,
        source: 'auto',
        location: null
      },
      update: {
        lastQueue: 0,
        previousQueue: 0,
        source: 'auto',
        location: null
      }
    })

    console.log(`✅ [AUTO RESET] สร้างไฟล์คิววันใหม่ queue=0 @ ${now.format('HH:mm')}`)
    return true
  }

  const previousQueue = existing.lastQueue ?? 0
  const fileDate = existing.date

  // วันเปลี่ยน (ไฟล์วันนี้แต่ date ในไฟล์ไม่ตรง) → reset
  const isOutdated = fileDate !== today

  // อยู่นอกเวลาทำการ
  const outOfService = nowHM < openHM || nowHM >= closeHM

  // จะ reset เมื่อ: วันเปลี่ยน หรือ (นอกเวลาและมีคิวค้าง)
  const shouldReset = isOutdated || (outOfService && previousQueue > 0)

  // ถ้าคิว = 0 อยู่แล้ว และ date ถูกแล้ว → ไม่ต้อง reset
  if (!shouldReset) {
    console.log(`[SKIP RESET] queue=${previousQueue} อยู่ในช่วงเวลาเปิด หรือไม่มีคิวค้าง`)
    return false
  }

  const resetData: QueueFileData = {
    lastQueue: 0,
    date: today,
    previous: {
      queue: previousQueue,
      label: `หมายเลขคิวก่อนรีเซ็ตคือ ${previousQueue}`
    }
  }

  await writeQueueFile(queueFile, resetData)

  await prisma.dataQueue.upsert({
    where: { date: todayMidnightUTC },
    create: {
      date: todayMidnightUTC,
      lastQueue: 0,
      previousQueue,
      source: 'auto',
      location: null
    },
    update: {
      lastQueue: 0,
      previousQueue,
      source: 'auto',
      location: null
    }
  })

  console.log(`✅ [AUTO RESET] รีเซ็ตคิวเป็น 0 @ ${now.format('HH:mm')} (เก่า=${previousQueue})`)
  return true
}

export async function updateQueueFromAdmin(newQueue: number): Promise<void> {
  const now = dayjs().tz(TIMEZONE)
  const today = getStrictToday()
  const todayMidnightUTC = getTodayMidnightUTC()
  const { dir, queueFile } = getQueuePaths(today)

  if (typeof newQueue !== 'number' || isNaN(newQueue) || newQueue < 0) {
    throw new Error('หมายเลขคิวไม่ถูกต้อง')
  }

  await fs.mkdir(dir, { recursive: true })

  const data: QueueFileData = {
    lastQueue: newQueue,
    date: today
  }

  await writeQueueFile(queueFile, data)
  console.log(`[ADMIN] อัปเดตคิวล่าสุดเป็น ${newQueue} @ ${now.format('HH:mm')} (${queueFile})`)

  await prisma.dataQueue.upsert({
    where: { date: todayMidnightUTC },
    create: {
      date: todayMidnightUTC,
      lastQueue: newQueue,
      previousQueue: 0,
      source: 'manual',
      location: null
    },
    update: {
      lastQueue: newQueue,
      source: 'manual',
      location: null
    }
  })

  console.log(`[DB] ✅ บันทึกคิวล่าสุด ${newQueue} ลง MySQL สำเร็จ`)
}

export const autoResetOnStartup = autoResetIfOutOfServiceTime