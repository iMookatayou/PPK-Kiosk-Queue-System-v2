'use client'

import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'

import Toast from '@/component/Toast/Toast'
import type { ToastType } from '@/component/Toast/Toast'

interface ToastContextType {
  show: (type: ToastType, title: string, message?: string) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    type: ToastType
    title: string
    message?: string
  } | null>(null)

  const show = (type: ToastType, title: string, message?: string) => {
    setToast({ type, title, message })
    setTimeout(() => setToast(null), type === 'error' ? 5000 : 3000)
  }

  return (
    <ToastContext.Provider value={{ show }}>
      {children}

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
        />
      )}
    </ToastContext.Provider>
  )
}

export const useToastContext = () => {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToastContext must be used inside ToastProvider')
  return ctx
}
