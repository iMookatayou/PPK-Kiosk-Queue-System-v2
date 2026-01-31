// app/api/settings/route.ts
import { NextResponse } from 'next/server'
import fs from 'fs/promises'
import path from 'path'
import { autoResetOnStartup } from '@/lib/queue-server-admin'

export const dynamic = 'force-dynamic'

const settingsFile = path.join(process.cwd(), 'data', 'settings.json')

interface OverrideSetting {
  enabled: boolean
  openTime: string
  closeTime: string
}

interface Settings {
  override: OverrideSetting
}

const DEFAULT_SETTINGS: Settings = {
  override: {
    enabled: false,
    openTime: '06:30',
    closeTime: '16:20'
  }
}

function isValidTimeStr(v: unknown): v is string {
  return typeof v === 'string' && /^\d{2}:\d{2}$/.test(v)
}

function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + m
}

// โหลด settings (มี fallback เสมอ)
async function readSettings(): Promise<Settings> {
  try {
    const raw = await fs.readFile(settingsFile, 'utf-8')
    const parsed = JSON.parse(raw)

    // normalize กันค่าหาย
    return {
      override: {
        enabled: typeof parsed?.override?.enabled === 'boolean' ? parsed.override.enabled : false,
        openTime: isValidTimeStr(parsed?.override?.openTime) ? parsed.override.openTime : '06:30',
        closeTime: isValidTimeStr(parsed?.override?.closeTime) ? parsed.override.closeTime : '16:20',
      }
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function validatePayload(data: any): { ok: true; settings: Settings } | { ok: false; error: string } {
  if (typeof data?.override?.enabled !== 'boolean') return { ok: false, error: 'ข้อมูล enabled ไม่ถูกต้อง' }
  if (!isValidTimeStr(data?.override?.openTime)) return { ok: false, error: 'รูปแบบเวลา openTime ไม่ถูกต้อง (ต้องเป็น HH:mm)' }
  if (!isValidTimeStr(data?.override?.closeTime)) return { ok: false, error: 'รูปแบบเวลา closeTime ไม่ถูกต้อง (ต้องเป็น HH:mm)' }

  const open = hmToMinutes(data.override.openTime)
  const close = hmToMinutes(data.override.closeTime)
  if (open >= close) return { ok: false, error: 'เวลาเริ่มต้องน้อยกว่าเวลาเลิก' }

  return {
    ok: true,
    settings: {
      override: {
        enabled: data.override.enabled,
        openTime: data.override.openTime,
        closeTime: data.override.closeTime
      }
    }
  }
}

// GET: อ่าน settings
export async function GET() {
  const settings = await readSettings()
  return NextResponse.json(settings)
}

// POST: เขียนใหม่ทั้งหมด
export async function POST(req: Request) {
  try {
    const data = await req.json()
    const validated = validatePayload(data)
    if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 })

    await fs.mkdir(path.dirname(settingsFile), { recursive: true })
    await fs.writeFile(settingsFile, JSON.stringify(validated.settings, null, 2), 'utf-8')

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('POST /api/settings error:', err)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาด' }, { status: 500 })
  }
}

// PATCH: อัปเดต override
export async function PATCH(req: Request) {
  try {
    const data = await req.json()
    const validated = validatePayload(data)
    if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 })

    const previous = await readSettings()

    await fs.mkdir(path.dirname(settingsFile), { recursive: true })
    await fs.writeFile(settingsFile, JSON.stringify(validated.settings, null, 2), 'utf-8')

    // ถ้าเพิ่งเปิด override → “เช็คแล้วรีเซ็ตเมื่อควรรีเซ็ต”
    if (!previous.override.enabled && validated.settings.override.enabled) {
      console.log('[ADMIN OVERRIDE] enabled=true -> check reset condition...')
      await autoResetOnStartup()
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('PATCH /api/settings error:', err)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาด' }, { status: 500 })
  }
}
