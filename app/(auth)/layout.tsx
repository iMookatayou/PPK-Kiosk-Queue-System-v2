import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login Page",
  description: "เข้าสู่หน้า Admin",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0D0D0D] px-4">
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
