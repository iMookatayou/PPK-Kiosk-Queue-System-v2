import './globals.css'
import { ToastProvider } from '@/component/Toast/ToastProvider' //

export const metadata = {
  title: 'ตู้กดหมายเลขรับบริการ',
  description: 'ค้นหาข้อมูลผู้ป่วยด้วย HN',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="th">
      <body>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}