'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts'
import {
  BarChart as BarChartIcon,
  Table as TableIcon,
  ArrowLeftCircle,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import styles from '@/styles/Dashboard.module.css'
import { useToastContext } from '@/component/Toast/ToastProvider'

interface QueueRecord {
  date: string
  lastQueue: number
  previousQueue?: number
  source: string
}

interface DisplayQueue {
  date: string
  totalQueues: number
  source: string
}

const TIME_OPTIONS = [
  { label: 'สัปดาห์', days: 7 },
  { label: 'เดือน', days: 30 },
  { label: 'ปี', days: 365 },
  { label: '10 ปี', days: 3650 },
]

export default function QueueDashboard() {
  const { show } = useToastContext()
  const router = useRouter()

  const [mounted, setMounted] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  const [data, setData] = useState<DisplayQueue[]>([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedDays, setSelectedDays] = useState<number>(7)

  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 50 

  useEffect(() => {
    setMounted(true)
  }, [])

  // 🟢 แก้ไข: เช็คสิทธิ์แค่ครั้งเดียวตอน Mount ป้องกัน Loop นรก
  useEffect(() => {
    if (!mounted) return

    const role = sessionStorage.getItem('role')
    
    if (!role) {
      // ไม่ต้อง show error ตรงนี้ถ้า user เข้ามาแบบไม่มีสิทธิ์ ให้ดีดออกเงียบๆ หรือแจ้งเตือนครั้งเดียว
      // show('error', 'ไม่มีสิทธิ์เข้าถึง', 'กรุณาเข้าสู่ระบบใหม่') 
      router.replace('/queue/informations/login')
      return
    }

    setAuthorized(true)
    setIsAdmin(role === 'admin')
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]) 

  useEffect(() => {
    const today = new Date()
    const start = new Date()
    start.setDate(today.getDate() - 6)

    setStartDate(start.toISOString().split('T')[0])
    setEndDate(today.toISOString().split('T')[0])
  }, [])

  // โหลดข้อมูลเมื่อมีวันเริ่มต้น-สิ้นสุด และผ่านการยืนยันตัวตนแล้ว
  useEffect(() => {
    if (startDate && endDate && authorized) fetchQueueData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, authorized])

  const fetchQueueData = async () => {
    try {
      const res = await fetch('/api/dataqueue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate, endDate }),
      })

      const raw = await res.json()

      if (!res.ok) {
        show('error', 'โหลดข้อมูลไม่สำเร็จ', 'ไม่สามารถดึงข้อมูลคิวได้')
        return
      }

      if (!Array.isArray(raw) || raw.length === 0) {
        setData([])
        // show('warning', 'ไม่พบข้อมูล', 'ช่วงเวลานี้ไม่มีข้อมูลคิว') 
        return
      }

      const dailySum: Record<string, number> = {}

      raw.forEach((item: QueueRecord) => {
        const d = item.date.split('T')[0]
        const value = (item.previousQueue ?? 0) + (item.lastQueue ?? 0)
        dailySum[d] = (dailySum[d] || 0) + value
      })

      const formatted: DisplayQueue[] = Object.entries(dailySum)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, totalQueues]) => ({
          date,
          totalQueues,
          source: 'รวมหมายเลขคิวก่อน / หลังรีเซ็ต',
        }))

      setData(formatted)
      setCurrentPage(1)
    } catch {
      show('error', 'เกิดข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อระบบได้')
    }
  }

  const handleTimeOptionChange = (days: number) => {
    const today = new Date()
    const start = new Date()
    start.setDate(today.getDate() - days + 1)

    setSelectedDays(days)
    setStartDate(start.toISOString().split('T')[0])
    setEndDate(today.toISOString().split('T')[0])
  }

  // 🟢 เพิ่มฟังก์ชัน Logout ให้มี Toast และทำงานถูกต้อง
  const handleLogout = () => {
    // 1. ลบ Session
    sessionStorage.clear()
    
    // 2. แสดง Toast แจ้งเตือน
    show('success', 'ออกจากระบบสำเร็จ', 'กำลังกลับสู่หน้าหลัก...')

    // 3. ย้ายหน้า (ใช้ setTimeout เล็กน้อยเพื่อให้เห็น Toast แวบหนึ่ง หรือย้ายเลยก็ได้)
    router.push('/queue/informations')
  }

  const totalPages = Math.ceil(data.length / itemsPerPage)
  const paginatedData = data.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const totalQueuesSum = data.reduce((s, i) => s + i.totalQueues, 0)

  const chartData = (() => {
    if (data.length === 0) return []

    if (selectedDays === 7) return data

    if (selectedDays === 30) {
      const byMonth: Record<string, number> = {}
      data.forEach((i) => {
        const d = new Date(i.date)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        byMonth[key] = (byMonth[key] || 0) + i.totalQueues
      })
      return Object.entries(byMonth).map(([date, totalQueues]) => ({ date, totalQueues }))
    }

    if (selectedDays === 365) {
      const byYear: Record<string, number> = {}
      data.forEach((i) => {
        const y = new Date(i.date).getFullYear().toString()
        byYear[y] = (byYear[y] || 0) + i.totalQueues
      })
      return Object.entries(byYear).map(([date, totalQueues]) => ({ date, totalQueues }))
    }

    if (selectedDays === 3650) {
      const byRange: Record<string, number> = {}
      data.forEach((i) => {
        const y = new Date(i.date).getFullYear()
        const base = Math.floor(y / 2) * 2
        const key = `${base}-${base + 1}`
        byRange[key] = (byRange[key] || 0) + i.totalQueues
      })
      return Object.entries(byRange).map(([date, totalQueues]) => ({ date, totalQueues }))
    }

    return data
  })()

  if (!mounted || !authorized) return null

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.headerActions}>
        <h1 className={styles.dashboardTitle}>
          <BarChartIcon size={22} />
          Dashboard Queue
        </h1>

        <div className={styles.buttonGroup}>
          {isAdmin && (
            <button
              className={styles.actionButton}
              onClick={() => router.push('/queue/informations/admin')}
            >
              <ArrowLeftCircle size={16} />
              กลับหน้า Admin
            </button>
          )}

          {/* 🟢 เรียกใช้ handleLogout ที่สร้างไว้ */}
          <button
            className={styles.actionButton}
            onClick={handleLogout}
          >
            <LogOut size={16} />
            ออกจากระบบ
          </button>
        </div>
      </div>
      <div className={styles.dateRangeSection}>
        <div className={styles.dateInputGroup}>
          <label>ช่วงเวลา</label>
          <select
            value={selectedDays}
            onChange={(e) => handleTimeOptionChange(Number(e.target.value))}
            className={styles.select}
          >
            {TIME_OPTIONS.map((o) => (
              <option key={o.days} value={o.days}>{o.label}</option>
            ))}
          </select>
        </div>

        <div className={styles.dateInputGroup}>
          <label>วันที่เริ่มต้น</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>

        <div className={styles.dateInputGroup}>
          <label>วันที่สิ้นสุด</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>

      <div className={styles.chartSection}>
        <ResponsiveContainer width="100%" height={340}>
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 20, left: 0, bottom: 40 }} 
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis />
            <Tooltip />

            <Legend
              verticalAlign="top"
              align="center"
              wrapperStyle={{ paddingBottom: 12 }}
            />

            <Bar
              dataKey="totalQueues"
              name="Total Queues"
              fill="#4f46e5"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className={styles.sectionTitle} style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <TableIcon size={18} /> จำนวนคิวต่อวัน
        </div>
        <div style={{ textAlign: 'right', fontSize: '16px' }}>
          <div style={{ fontWeight: 'bold', color: 'var(--blue)' }}>
             รวมทั้งหมด {totalQueuesSum.toLocaleString()} คิว
          </div>
          <div style={{ fontSize: '13px', color: '#64748b', fontWeight: 'normal', marginTop: '2px' }}>
             (แสดงผลหน้าละไม่เกิน {itemsPerPage} รายการ)
          </div>
        </div>
      </div>

      <table className={styles.queueTable}>
        <thead>
          <tr>
            <th>วันที่</th>
            <th>จำนวนคิว</th>
            <th>ประเภท</th>
          </tr>
        </thead>
        <tbody>
          {paginatedData.map((i) => (
            <tr key={i.date}>
              <td>{i.date}</td>
              <td>{i.totalQueues.toLocaleString()} คิว</td>
              <td>{i.source}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {totalPages > 1 && (
        <div className={styles.paginationControls}>
          <button
            className={styles.paginationButton}
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            <ChevronsLeft size={16} /> ย้อนกลับ
          </button>

          <span>หน้า {currentPage} / {totalPages}</span>

          <button
            className={styles.paginationButton}
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            ถัดไป <ChevronsRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}