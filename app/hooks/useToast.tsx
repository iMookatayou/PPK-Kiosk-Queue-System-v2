'use client'

import { useToastContext } from '@/component/Toast/ToastProvider'

export function useToast() {
  const { show } = useToastContext()

  return {
    success: (title: string, message?: string) =>
      show('success', title, message),

    error: (title: string, message?: string) =>
      show('error', title, message),

    info: (title: string, message?: string) =>
      show('info', title, message),

    warning: (title: string, message?: string) =>
      show('warning', title, message),
  }
}
