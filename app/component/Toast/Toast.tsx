'use client'

import styles from '@/styles/Toast.module.css'
import { CheckCircle2, XCircle, Info, AlertTriangle } from 'lucide-react' 

export type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastProps {
  type: ToastType
  title: string
  message?: string
}

export default function Toast({ type, title, message }: ToastProps) {
  const icons = {
    success: <CheckCircle2 className={styles.icon} />,
    error: <XCircle className={styles.icon} />,
    info: <Info className={styles.icon} />,
    warning: <AlertTriangle className={styles.icon} />,
  }

  return (
    <div className={styles.toastContainer}>
      <div className={`${styles.toast} ${styles[type]}`}>
        <div className={styles.content}>
          <div className={styles.iconWrapper}>
            {icons[type]}
          </div>
          <div className={styles.textWrapper}>
            <div className={styles.title}>{title}</div>
            {message && <div className={styles.message}>{message}</div>}
          </div>
        </div>
        {/* แถบ Progress Bar ด้านล่างแบบในรูป */}
        <div className={styles.progressBar}></div>
      </div>
    </div>
  )
}