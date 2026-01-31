// 'use client'

// import { useEffect, useState } from 'react'
// import { useRouter } from 'next/navigation'
// import { Wrench, Save, Trash2, LogOut, CheckCircle, Clock, RotateCw, BarChart2 } from 'lucide-react'
// import styles from '@/styles/AdminPagebefore.module.css'
// import { motion, AnimatePresence } from 'framer-motion'

// export default function AdminPage() {
//   const [latestQueue, setLatestQueue] = useState<number | null>(null)
//   const [newQueue, setNewQueue] = useState<string>('')
//   const [popupMessage, setPopupMessage] = useState<string | null>(null)
//   const [overrideStart, setOverrideStart] = useState<string>('06:30')
//   const [overrideEnd, setOverrideEnd] = useState<string>('16:20')
//   const router = useRouter()

//   useEffect(() => {
//     if (document.activeElement instanceof HTMLElement) {
//       document.activeElement.blur();
//     }

//     const blockEvent = (e: Event) => {
//       const target = e.target as HTMLElement;
//       const isAllowed =
//         target.tagName === 'INPUT' || target.tagName === 'BUTTON';
//       if (!isAllowed) {
//         e.preventDefault();
//         e.stopPropagation();
//       }
//     };

//     document.addEventListener('mousedown', blockEvent, true);
//     document.addEventListener('mouseup', blockEvent, true);
//     document.addEventListener('selectstart', blockEvent, true);
//     document.addEventListener('contextmenu', blockEvent, true);

//     return () => {
//       document.removeEventListener('mousedown', blockEvent, true);
//       document.removeEventListener('mouseup', blockEvent, true);
//       document.removeEventListener('selectstart', blockEvent, true);
//       document.removeEventListener('contextmenu', blockEvent, true);
//     };
//   }, []);
  
//   useEffect(() => {
//     const isAdmin = sessionStorage.getItem('isAdmin')
//     if (isAdmin !== 'true') {
//       router.replace('/queue/informations')
//     }

//     history.pushState(null, '', location.href)
//     const handlePopState = () => {
//       sessionStorage.removeItem('isAdmin')
//       router.replace('/queue/informations')
//     }
//     window.addEventListener('popstate', handlePopState)
//     return () => window.removeEventListener('popstate', handlePopState)
//   }, [])

//   const showPopup = (message: string) => {
//     setPopupMessage(message)
//     setTimeout(() => setPopupMessage(null), 2500)
//   }

//   const fetchLatestQueue = async () => {
//     try {
//       const res = await fetch('/api/queue/last-queue')
//       const data = await res.json()
//       if (res.ok) {
//         setLatestQueue(data.lastQueue)
//       }
//     } catch (err) {
//       console.error('Fetch latest queue error:', err)
//     }
//   }

//   const handleUpdateQueue = async () => {
//     const parsed = Number(newQueue)
//     if (!Number.isInteger(parsed) || parsed < 0) {
//       alert('กรุณาใส่หมายเลขคิวที่ถูกต้อง')
//       return
//     }

//     try {
//       const res = await fetch('/api/queue/admin-update', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ newQueue: parsed })
//       })
//       const result = await res.json()
//       if (res.ok) {
//         showPopup('อัปเดตคิวเรียบร้อยแล้ว')
//         setNewQueue('')
//         fetchLatestQueue()
//       } else {
//         alert(result?.error || 'อัปเดตล้มเหลว')
//       }
//     } catch {
//       alert('เกิดข้อผิดพลาด')
//     }
//   }

//   const handleResetQueue = async () => {
//     if (!confirm('ยืนยันล้างคิว?')) return
//     try {
//       const res = await fetch('/api/queue/admin-reset', { method: 'POST' })
//       const result = await res.json()
//       if (res.ok) {
//         showPopup('ล้างคิวสำเร็จแล้ว')
//         fetchLatestQueue()
//       } else {
//         alert(result?.error || 'ล้างคิวล้มเหลว')
//       }
//     } catch {
//       alert('เกิดข้อผิดพลาด')
//     }
//   }

//   const fetchOverrideSetting = async () => {
//     try {
//       const res = await fetch('/api/settings')
//       const data = await res.json()
//       if (res.ok && data.override) {
//         setOverrideStart(data.override.openTime || '06:30')
//         setOverrideEnd(data.override.closeTime || '16:20')
//       }
//     } catch {
//       console.warn('โหลด override ล้มเหลว')
//     }
//   }

//   const updateOverrideSetting = async () => {
//     try {
//       const res = await fetch('/api/settings', {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           override: {
//             enabled: true,
//             openTime: overrideStart,
//             closeTime: overrideEnd
//           }
//         })
//       })
//       const result = await res.json()
//       if (res.ok) {
//         showPopup('บันทึกเวลา Override สำเร็จ')
//       } else {
//         alert(result?.error || 'อัปเดตเวลาไม่สำเร็จ')
//       }
//     } catch {
//       alert('เกิดข้อผิดพลาด')
//     }
//   }

//   const resetOverrideToDefault = async () => {
//     try {
//       const res = await fetch('/api/settings/reset-default', { method: 'POST' })
//       const result = await res.json()
//       if (res.ok) {
//         setOverrideStart('06:30')
//         setOverrideEnd('16:20')
//         await fetch('/api/settings', {
//           method: 'PATCH',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({
//             override: {
//               enabled: false,
//               openTime: '06:30',
//               closeTime: '16:20',
//             }
//           })
//         })
//         showPopup('คืนค่าเวลาเริ่มต้นแล้ว')
//       } else {
//         alert(result?.error || 'คืนค่าเริ่มต้นไม่สำเร็จ')
//       }
//     } catch {
//       alert('เกิดข้อผิดพลาด')
//     }
//   }

//   const handleLogout = () => {
//     sessionStorage.removeItem('isAdmin')
//     router.replace('/queue/informations')
//   }

//   useEffect(() => {
//     fetchLatestQueue()
//     fetchOverrideSetting()
//     const interval = setInterval(fetchLatestQueue, 5000)
//     return () => clearInterval(interval)
//   }, [])
  
//   return (
//     <div className={styles.container}>
//       <AnimatePresence>
//         {popupMessage && (
//           <motion.div
//             className={styles.popupWrapper}
//             initial={{ opacity: 0, y: -20, scale: 0.9 }}
//             animate={{ opacity: 1, y: 0, scale: 1 }}
//             exit={{ opacity: 0, y: -20, scale: 0.9 }}
//             transition={{ duration: 0.4 }}
//           >
//             <motion.div
//               className={styles.popupContent}
//               initial={{ scale: 0 }}
//               animate={{ scale: 1 }}
//               transition={{ type: 'spring', stiffness: 500, damping: 20 }}
//             >
//               <CheckCircle className={styles.popupIcon} />
//               <div className={styles.popupText}>{popupMessage}</div>
//             </motion.div>
//           </motion.div>
//         )}
//       </AnimatePresence>

//       <div className={styles.card}>
//         <h1 className={styles.title}>
//           <Wrench className={styles.icon} />
//           หน้าจัดการ ADMIN
//         </h1>

//         <p className={styles.queueDisplay}>
//           คิวล่าสุด: <strong>{latestQueue ?? '-'}</strong>
//         </p>

//         <input
//           type="number"
//           placeholder="ใส่หมายเลขคิวใหม่"
//           value={newQueue}
//           onChange={(e) => setNewQueue(e.target.value)}
//           onKeyDown={(e) => e.key === 'Enter' && handleUpdateQueue()}
//           className={styles.input}
//         />

//         <div className={styles.buttonGroup}>
//           <button
//             onClick={handleUpdateQueue}
//             className={`${styles.button} ${styles.updateButton}`}
//             disabled={!newQueue.trim()}
//           >
//             <Save size={18} style={{ marginRight: 8 }} />
//             บันทึก
//           </button>
//           <button
//             onClick={handleResetQueue}
//             className={`${styles.button} ${styles.resetButton}`}
//           >
//             <Trash2 size={18} style={{ marginRight: 8 }} />
//             ล้างคิว
//           </button>
//         </div>

//         <div className={styles.divider} />

//           <div className={styles.overrideTimeSection}>
//             <label>
//               เวลา Override:
//               <input
//                 type="time"
//                 value={overrideStart}
//                 onChange={(e) => setOverrideStart(e.target.value)}
//                 className={styles.timeInput}
//               />
//               {' - '}
//               <input
//                 type="time"
//                 value={overrideEnd}
//                 onChange={(e) => setOverrideEnd(e.target.value)}
//                 className={styles.timeInput}
//               />
//             </label>
//             <button
//               onClick={updateOverrideSetting}
//               className={`${styles.button} ${styles.saveTimeButton}`}
//               style={{ marginLeft: 8 }}
//             >
//               <Save size={16} style={{ marginRight: 4 }} />
//               บันทึกเวลา
//             </button>
//             <button
//               onClick={resetOverrideToDefault}
//               className={`${styles.button} ${styles.resetTimeButton}`}
//               style={{ marginLeft: 8 }}
//             >
//               <RotateCw size={16} style={{ marginRight: 4 }} />
//               คืนค่าเริ่มต้น
//             </button>
//           </div>

//           <div className={styles.logoutWrapper}>
//             <button onClick={handleLogout} className={styles.logoutButton}>
//               <LogOut size={18} style={{ marginRight: 6 }} />
//               ออกจากระบบ
//             </button>
//           </div>

//           <div className={styles.buttonGroup} style={{ marginTop: '1rem' }}>
//             <button
//               onClick={() => router.push('/queue/informations/dashboard')}
//               className={styles.button}
//               style={{ backgroundColor: '#4e73df', color: 'white' }}
//             >
//               <BarChart2 size={18} style={{ marginRight: 8 }} />
//               ดูแดชบอร์ดคิว
//             </button>
//           </div>
//         </div>
//       </div>
//   )
// }

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ShieldCheck,
  Save,
  Trash2,
  LogOut,
  RotateCcw,
  LayoutDashboard,
  Settings2,
  Clock3,
  AlertTriangle,
  X
} from 'lucide-react'
import styles from '@/styles/AdminPage.module.css'
import { useToastContext } from '@/component/Toast/ToastProvider'

export default function AdminPage() {
  const [latestQueue, setLatestQueue] = useState<number | null>(null)
  const [newQueue, setNewQueue] = useState<string>('')
  const [overrideStart, setOverrideStart] = useState<string>('06:30')
  const [overrideEnd, setOverrideEnd] = useState<string>('16:20')
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const router = useRouter()
  
  const { show } = useToastContext()

  // --- Security & UI Lock Logic ---
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()

    const blockEvent = (e: Event) => {
      const target = e.target as HTMLElement
      const isAllowed = target.tagName === 'INPUT' || target.tagName === 'BUTTON' || target.closest('button')
      if (!isAllowed) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    document.addEventListener('mousedown', blockEvent, true)
    document.addEventListener('mouseup', blockEvent, true)
    document.addEventListener('selectstart', blockEvent, true)
    document.addEventListener('contextmenu', blockEvent, true)

    return () => {
      document.removeEventListener('mousedown', blockEvent, true)
      document.removeEventListener('mouseup', blockEvent, true)
      document.removeEventListener('selectstart', blockEvent, true)
      document.removeEventListener('contextmenu', blockEvent, true)
    }
  }, [])

  useEffect(() => {
    const isAdmin = sessionStorage.getItem('isAdmin')
    if (isAdmin !== 'true') {
      router.replace('/queue/informations')
      return
    }

    history.pushState(null, '', location.href)
    const handlePopState = () => {
      sessionStorage.removeItem('isAdmin')
      router.replace('/queue/informations')
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [router])

  // --- Data Fetching ---
  const fetchLatestQueue = async () => {
    try {
      const res = await fetch('/api/queue/last-queue')
      const data = await res.json()
      if (res.ok) setLatestQueue(data.lastQueue)
    } catch (err) {
      console.error('Fetch latest queue error:', err)
    }
  }

  const fetchOverrideSetting = async () => {
    try {
      const res = await fetch('/api/settings')
      const data = await res.json()
      if (res.ok && data.override) {
        setOverrideStart(data.override.openTime || '06:30')
        setOverrideEnd(data.override.closeTime || '16:20')
      }
    } catch {
      console.warn('โหลด override ล้มเหลว')
    }
  }

  // --- Action Handlers ---

  const handleResetQueue = async () => {
    setShowConfirmDialog(false)
    try {
      const res = await fetch('/api/queue/admin-reset', { method: 'POST' })
      if (res.ok) {
        show('success', 'ล้างคิวสำเร็จ!', 'ระบบได้ทำการรีเซ็ตหมายเลขคิวเป็น 0 เรียบร้อยแล้ว')
        fetchLatestQueue()
      } else {
        const result = await res.json()
        show('error', 'ล้างคิวไม่สำเร็จ', result?.error || 'เกิดข้อผิดพลาดจากเซิร์ฟเวอร์')
      }
    } catch {
      show('error', 'เกิดข้อผิดพลาด', 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้')
    }
  }

  const resetOverrideToDefault = async () => {
    try {
      const res = await fetch('/api/settings/reset-default', { method: 'POST' })
      if (res.ok) {
        setOverrideStart('06:30')
        setOverrideEnd('16:20')
        show('info', 'คืนค่าเริ่มต้น', 'เวลาเปิด-ปิดถูกปรับเป็นค่าเริ่มต้น (06:30 - 16:20)')
      } else {
        show('error', 'คืนค่าไม่สำเร็จ', 'ไม่สามารถคืนค่าเวลามาตรฐานได้')
      }
    } catch {
      show('error', 'ข้อผิดพลาดระบบ', 'กรุณาลองใหม่อีกครั้งในภายหลัง')
    }
  }

  const handleSaveAll = async () => {
    let hasError = false
    let updateCount = 0
    
    // 1. ตรวจสอบหมายเลขคิวใหม่
    if (newQueue.trim()) {
      const parsed = Number(newQueue)
      if (!Number.isInteger(parsed) || parsed < 0) {
        show('warning', 'หมายเลขคิวไม่ถูกต้อง', 'กรุณาระบุเป็นตัวเลขจำนวนเต็มบวกเท่านั้น')
        return
      }
      try {
        const res = await fetch('/api/queue/admin-update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newQueue: parsed })
        })
        if (!res.ok) hasError = true
        else updateCount++
      } catch {
        hasError = true
      }
    }

    // 2. อัปเดตเวลาเปิด/ปิด
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          override: {
            enabled: true,
            openTime: overrideStart,
            closeTime: overrideEnd
          }
        })
      })
      if (!res.ok) hasError = true
      else updateCount++
    } catch {
      hasError = true
    }

    // แจ้งเตือนสรุปผล
    if (!hasError) {
      show('success', 'บันทึกข้อมูลสำเร็จ', 'ข้อมูลทั้งหมดได้รับการอัปเดตเรียบร้อยแล้ว')
      setNewQueue('')
      fetchLatestQueue()
    } else {
      show('error', 'บันทึกไม่สำเร็จ', 'มีบางรายการไม่สามารถบันทึกได้ กรุณาตรวจสอบอีกครั้ง')
    }
  }

  // 🟢 แก้ไขตรงนี้ให้เหมือน Dashboard เป๊ะๆ
  const handleLogout = () => {
    sessionStorage.removeItem('isAdmin')
    
    // 1. ใช้ข้อความเหมือน Dashboard
    show('success', 'ออกจากระบบสำเร็จ', 'กำลังกลับสู่หน้าหลัก...')
    
    // 2. ย้ายหน้าทันที (ไม่มี setTimeout)
    router.replace('/queue/informations')
  }

  useEffect(() => {
    fetchLatestQueue()
    fetchOverrideSetting()
    const interval = setInterval(fetchLatestQueue, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.headerRow}>
          <div className={styles.titleRow}>
            <ShieldCheck className={styles.headerIcon} />
            <div>
              <h1 className={styles.title}>ADMIN CONTROL PANEL</h1>
              <div className={styles.subTitle}>Queue Management & Operating Time</div>
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              onClick={() => router.push('/queue/informations/dashboard')}
              className={`${styles.button} ${styles.primaryButton}`}
            >
              <LayoutDashboard className={styles.btnIcon} />
              แดชบอร์ด
            </button>

            <button onClick={handleLogout} className={styles.logoutButton}>
              <LogOut className={styles.btnIcon} />
              ออกจากระบบ
            </button>
          </div>
        </div>

        <div className={styles.summaryRow}>
          <div className={styles.summaryItem}>
            <div className={styles.summaryLabel}>คิวล่าสุด</div>
            <div className={styles.summaryValue}>{latestQueue ?? '-'}</div>
          </div>
          <div className={styles.summaryItem}>
            <div className={styles.summaryLabel}>ช่วงเวลาปฏิบัติงาน</div>
            <div className={styles.summaryInline}>
              <Clock3 className={styles.inlineIcon} />
              {overrideStart} - {overrideEnd}
            </div>
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <Settings2 className={styles.sectionIcon} />
            ปรับแก้หมายเลขคิว
          </div>
          <div className={styles.formRow}>
            <input
              type="number"
              placeholder="ระบุหมายเลขคิวที่ต้องการแก้ไข"
              value={newQueue}
              onChange={(e) => setNewQueue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveAll()}
              className={styles.input}
              inputMode="numeric"
            />
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <Clock3 className={styles.sectionIcon} />
            กำหนดเวลาเปิด - ปิดของระบบ
          </div>
          <div className={styles.timeGroup}>
            <input
              type="time"
              value={overrideStart}
              onChange={(e) => setOverrideStart(e.target.value)}
              className={styles.timeInput}
            />
            <span className={styles.timeDash}>ถึง</span>
            <input
              type="time"
              value={overrideEnd}
              onChange={(e) => setOverrideEnd(e.target.value)}
              className={styles.timeInput}
            />
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.actionButtons}>
          <button onClick={handleSaveAll} className={`${styles.button} ${styles.primaryButton}`}>
            <Save className={styles.btnIcon} />
            บันทึกการเปลี่ยนแปลง
          </button>

          <button onClick={() => setShowConfirmDialog(true)} className={`${styles.button} ${styles.dangerButton}`}>
            <Trash2 className={styles.btnIcon} />
            ล้างคิวทั้งหมด
          </button>

          <button onClick={resetOverrideToDefault} className={`${styles.button} ${styles.outlineButton}`}>
            <RotateCcw className={styles.btnIcon} />
            ค่าเริ่มต้น
          </button>
        </div>
      </div>

      {/* Dialog ยืนยันการล้างคิว */}
      {showConfirmDialog && (
        <div className={styles.dialogOverlay} onClick={() => setShowConfirmDialog(false)}>
          <div className={styles.dialogBox} onClick={(e) => e.stopPropagation()}>
            <button className={styles.dialogClose} onClick={() => setShowConfirmDialog(false)}>
              <X size={20} />
            </button>
            <div className={styles.dialogIcon}><AlertTriangle size={48} /></div>
            <h2 className={styles.dialogTitle}>ยืนยันการล้างคิว</h2>
            <p className={styles.dialogMessage}>คุณแน่ใจหรือไม่ที่จะล้างข้อมูลคิวทั้งหมด?<br />การกระทำนี้ไม่สามารถย้อนคืนได้</p>
            <div className={styles.dialogActions}>
              <button onClick={() => setShowConfirmDialog(false)} className={`${styles.button} ${styles.outlineButton}`}>ยกเลิก</button>
              <button onClick={handleResetQueue} className={`${styles.button} ${styles.dangerButton}`}>ยืนยันล้างคิว</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}