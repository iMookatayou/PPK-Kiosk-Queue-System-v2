import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Queue Management System",
  description: "ระบบจัดการคิวและแดชบอร์ดสำหรับเจ้าหน้าที่",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f9fafb",
        padding: "24px",
      }}
    >
      {children}
    </div>
  );
}
