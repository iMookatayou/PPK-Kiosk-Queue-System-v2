'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, User, LogIn, ArrowLeft } from 'lucide-react' // เพิ่ม Icon ให้สวยขึ้น
import { users } from '@/api/utils/mockuser'
import styles from '@/styles/Login.module.css'
// 1. เรียกใช้ Toast
import { useToastContext } from '@/component/Toast/ToastProvider'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  
  // 2. ดึงฟังก์ชัน show มาใช้
  const { show } = useToastContext()

  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    const u = username.trim()
    
    // Check ว่าง
    if (!u || !password) {
      show('warning', 'ข้อมูลไม่ครบถ้วน', 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน')
      return
    }

    setLoading(true)
    try {
      const hashed = await sha256Hex(password)

      const matchedUser = users.find(
        (usr) =>
          usr.username.toLowerCase() === u.toLowerCase() &&
          usr.password === hashed
      )

      if (!matchedUser) {
        // แจ้งเตือนสีแดง
        show('error', 'เข้าสู่ระบบไม่สำเร็จ', 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
        setLoading(false)
        return
      }

      // --- Login สำเร็จ ---
      
      // เก็บ Session/Cookie
      sessionStorage.setItem('role', matchedUser.role)
      sessionStorage.setItem('isAdmin', String(matchedUser.role === 'admin'))
      sessionStorage.setItem('username', matchedUser.username)
      setCookie('role', matchedUser.role, 1)
      setCookie('username', matchedUser.username, 1)

      // แจ้งเตือนสีเขียว
      show('success', 'เข้าสู่ระบบสำเร็จ', `ยินดีต้อนรับคุณ ${matchedUser.username}`)

      // Delay นิดนึงแล้วไปต่อ
      setTimeout(() => {
        if (matchedUser.role === 'admin') {
          router.push('/queue/informations/admin')
        } else {
          router.push('/queue/informations/dashboard')
        }
      }, 500)

    } catch (err) {
      console.error(err)
      show('error', 'เกิดข้อผิดพลาด', 'ระบบขัดข้อง กรุณาลองใหม่')
      setLoading(false)
    }
  }

  const handleBack = () => {
    router.push('/queue/informations')
  }

  return (
    <div className={styles['login-layout']}>
      <div className={styles['login-card']}>
        
        <div className={styles['header-section']}>
          <div className={styles['icon-bg']}>
            <Lock size={40} className={styles['main-icon']} />
          </div>
          <h2 className={styles['login-title']}>LOGIN SYSTEM</h2>
          <p className={styles['login-subtitle']}>ลงชื่อเข้าใช้งานระบบจัดการคิว</p>
        </div>

        <form onSubmit={handleLogin} className={styles['login-form']}>
          {/* Username */}
          <div className={styles['input-group']}>
            <label>ชื่อผู้ใช้งาน</label>
            <div className={styles['input-wrapper']}>
              <User className={styles.icon} size={24} />
              <input
                type="text"
                className={styles['big-input']}
                placeholder="ระบุชื่อผู้ใช้..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
          </div>

          {/* Password */}
          <div className={styles['input-group']}>
            <label>รหัสผ่าน</label>
            <div className={styles['input-wrapper']}>
              <Lock className={styles.icon} size={24} />
              <input
                type="password"
                className={styles['big-input']}
                placeholder="ระบุรหัสผ่าน..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
          </div>

          <div className={styles['button-group']}>
            <button
              type="submit"
              className={`${styles['big-button']} ${styles['primary']}`}
              disabled={loading}
            >
              {loading ? 'กำลังตรวจสอบ...' : (
                <>
                  <LogIn size={24} /> เข้าสู่ระบบ
                </>
              )}
            </button>
            
            <button
              type="button"
              className={`${styles['big-button']} ${styles['secondary']}`}
              onClick={handleBack}
              disabled={loading}
            >
              <ArrowLeft size={24} /> ย้อนกลับ
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/** SHA-256 → hex (Logic เดิมของคุณ) */
async function sha256Hex(text: string): Promise<string> {
  const webCrypto = (globalThis as any)?.crypto?.subtle
  if (webCrypto) {
    const enc = new TextEncoder().encode(text)
    const buf = await webCrypto.digest('SHA-256', enc)
    const bytes = Array.from(new Uint8Array(buf))
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  try {
    // @ts-ignore
    const nodeCrypto = (await import('crypto')).createHash
    const h = nodeCrypto('sha256')
    h.update(text)
    return h.digest('hex')
  } catch {
    return sha256HexPureJS(text)
  }
}

/** Pure JS SHA-256 (Logic เดิมของคุณ) */
function sha256HexPureJS(ascii: string): string {
  function rightRotate(n: number, x: number) {
    return (x >>> n) | (x << (32 - n))
  }
  const mathPow = Math.pow
  const maxWord = mathPow(2, 32)
  let result = ''
  const words: number[] = []
  const asciiBitLength = ascii.length * 8
  const hash: number[] = []
  const k: number[] = []
  let primeCounter = 0
  const isPrime = (n: number) => {
    const sqrtN = Math.sqrt(n)
    for (let f = 2; f <= sqrtN; f++) if (n % f === 0) return false
    return true
  }
  const frac = (n: number) => ((n - (n | 0)) * maxWord) | 0
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (isPrime(candidate)) {
      hash[primeCounter] = frac(Math.pow(candidate, 1 / 2))
      k[primeCounter++] = frac(Math.pow(candidate, 1 / 3))
    }
  }
  ascii += '\x80'
  while ((ascii.length % 64) - 56) ascii += '\x00'
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i)
    words[i >> 2] |= j << ((3 - (i % 4)) * 8)
  }
  words[words.length] = (asciiBitLength / maxWord) | 0
  words[words.length] = asciiBitLength
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16))
    for (let i = 16; i < 64; i++) {
      const s0 =
        rightRotate(7, w[i - 15]) ^
        rightRotate(18, w[i - 15]) ^
        (w[i - 15] >>> 3)
      const s1 =
        rightRotate(17, w[i - 2]) ^
        rightRotate(19, w[i - 2]) ^
        (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let a = hash[0], b = hash[1], c = hash[2], d = hash[3], e = hash[4], f = hash[5], g = hash[6], h = hash[7]
    for (let i = 0; i < 64; i++) {
      const s1 = rightRotate(6, e) ^ rightRotate(11, e) ^ rightRotate(25, e)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + s1 + ch + k[i] + w[i]) | 0
      const s0 = rightRotate(2, a) ^ rightRotate(13, a) ^ rightRotate(22, a)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (s0 + maj) | 0
      h = g; g = f; f = e; e = (d + temp1) | 0; d = c; c = b; b = a; a = (temp1 + temp2) | 0
    }
    hash[0] = (hash[0] + a) | 0; hash[1] = (hash[1] + b) | 0; hash[2] = (hash[2] + c) | 0; hash[3] = (hash[3] + d) | 0
    hash[4] = (hash[4] + e) | 0; hash[5] = (hash[5] + f) | 0; hash[6] = (hash[6] + g) | 0; hash[7] = (hash[7] + h) | 0
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255
      result += (b < 16 ? 0 : '') + b.toString(16)
    }
  }
  return result
}

function setCookie(name: string, value: string, days = 1) {
  const maxAge = days * 24 * 60 * 60
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
    value
  )}; Path=/; Max-Age=${maxAge}; SameSite=Lax`
}