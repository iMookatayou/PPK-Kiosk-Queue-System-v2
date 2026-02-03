"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, LogIn, ArrowLeft } from "lucide-react";
import styles from "@/styles/Login.module.css";
import { useToastContext } from "@/component/Toast/ToastProvider";

type LoginResult =
  | { ok: true; queue_role: "queue_user" | "queue_admin"; username?: string | null }
  | { ok: false; reason?: string; detail?: string };

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { show } = useToastContext();

  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();

  const u = username.trim();
  if (!u || !password) {
    show("warning", "ข้อมูลไม่ครบถ้วน", "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน");
    return;
  }

  setLoading(true);
    try {
        const res = await fetch("/api/screening/queue-bridge/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ username: u, password }),
        });

        const data: any = await res.json().catch(() => null);

        if (!res.ok || !data || data.ok !== true) {

        const reason = data?.reason || "unknown";
        const status = data?.status || res.status;
        const rawMsg =
            data?.raw?.message ||
            data?.raw?.errors?.cid?.[0] ||
            data?.raw?.errors?.password?.[0] ||
            data?.message ||
            "";

        console.error("[login failed]", { status, reason, data });

        show(
            "error",
            `เข้าสู่ระบบไม่สำเร็จ (${status})`,
            rawMsg ? `${reason}: ${rawMsg}` : `${reason}`
        );

        setLoading(false);
        return;
        }

        show("success", "เข้าสู่ระบบสำเร็จ", `ยินดีต้อนรับ${data.username ? `คุณ ${data.username}` : ""}`);

        setTimeout(() => {
        router.push(data.queue_role === "queue_admin" ? "/queue/informations/admin" : "/queue/informations/dashboard");
        }, 300);
    } catch (err) {
        console.error(err);
        show("error", "เกิดข้อผิดพลาด", "ระบบขัดข้อง กรุณาลองใหม่");
        setLoading(false);
    }
    };

  const handleBack = () => {
    router.push("/queue/informations");
  };

  return (
    <div className={styles["login-layout"]}>
      <div className={styles["login-card"]}>
        <div className={styles["header-section"]}>
          <div className={styles["icon-bg"]}>
            <Lock size={40} className={styles["main-icon"]} />
          </div>
          <h2 className={styles["login-title"]}>LOGIN SYSTEM</h2>
          <p className={styles["login-subtitle"]}>ลงชื่อเข้าใช้งานระบบจัดการคิว</p>
        </div>

        <form onSubmit={handleLogin} className={styles["login-form"]}>
          <div className={styles["input-group"]}>
            <label>ชื่อผู้ใช้งาน</label>
            <div className={styles["input-wrapper"]}>
              <User className={styles.icon} size={24} />
              <input
                type="text"
                className={styles["big-input"]}
                placeholder="ระบุชื่อผู้ใช้..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                disabled={loading}
              />
            </div>
          </div>

          <div className={styles["input-group"]}>
            <label>รหัสผ่าน</label>
            <div className={styles["input-wrapper"]}>
              <Lock className={styles.icon} size={24} />
              <input
                type="password"
                className={styles["big-input"]}
                placeholder="ระบุรหัสผ่าน..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={loading}
              />
            </div>
          </div>

          <div className={styles["button-group"]}>
            <button
              type="submit"
              className={`${styles["big-button"]} ${styles["primary"]}`}
              disabled={loading}
            >
              {loading ? (
                "กำลังตรวจสอบ..."
              ) : (
                <>
                  <LogIn size={24} /> เข้าสู่ระบบ
                </>
              )}
            </button>

            <button
              type="button"
              className={`${styles["big-button"]} ${styles["secondary"]}`}
              onClick={handleBack}
              disabled={loading}
            >
              <ArrowLeft size={24} /> ย้อนกลับ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
