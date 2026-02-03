"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  X,
} from "lucide-react";
import styles from "@/styles/AdminPage.module.css";
import { useToastContext } from "@/component/Toast/ToastProvider";

export default function AdminContent() {
  const [latestQueue, setLatestQueue] = useState<number | null>(null);
  const [newQueue, setNewQueue] = useState<string>("");
  const [overrideStart, setOverrideStart] = useState<string>("06:30");
  const [overrideEnd, setOverrideEnd] = useState<string>("16:20");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const router = useRouter();

  const { show } = useToastContext();

  // Security & UI Lock Logic 
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();

    const blockEvent = (e: Event) => {
      const target = e.target as HTMLElement;
      const isAllowed =
        target.tagName === "INPUT" ||
        target.tagName === "BUTTON" ||
        !!target.closest("button");
      if (!isAllowed) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("mousedown", blockEvent, true);
    document.addEventListener("mouseup", blockEvent, true);
    document.addEventListener("selectstart", blockEvent, true);
    document.addEventListener("contextmenu", blockEvent, true);

    return () => {
      document.removeEventListener("mousedown", blockEvent, true);
      document.removeEventListener("mouseup", blockEvent, true);
      document.removeEventListener("selectstart", blockEvent, true);
      document.removeEventListener("contextmenu", blockEvent, true);
    };
  }, []);

  const fetchLatestQueue = async () => {
    try {
      const res = await fetch("/api/queue/last-queue");
      const data = await res.json();
      if (res.ok) setLatestQueue(data.lastQueue);
    } catch (err) {
      console.error("Fetch latest queue error:", err);
    }
  };

  const fetchOverrideSetting = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      if (res.ok && data.override) {
        setOverrideStart(data.override.openTime || "06:30");
        setOverrideEnd(data.override.closeTime || "16:20");
      }
    } catch {
      console.warn("โหลด override ล้มเหลว");
    }
  };

  const handleResetQueue = async () => {
    setShowConfirmDialog(false);
    try {
      const res = await fetch("/api/queue/admin-reset", { method: "POST" });
      if (res.ok) {
        show("success", "ล้างคิวสำเร็จ!", "ระบบได้ทำการรีเซ็ตหมายเลขคิวเป็น 0 เรียบร้อยแล้ว");
        fetchLatestQueue();
      } else {
        const result = await res.json();
        show("error", "ล้างคิวไม่สำเร็จ", result?.error || "เกิดข้อผิดพลาดจากเซิร์ฟเวอร์");
      }
    } catch {
      show("error", "เกิดข้อผิดพลาด", "ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    }
  };

  const resetOverrideToDefault = async () => {
    try {
      const res = await fetch("/api/settings/reset-default", { method: "POST" });
      if (res.ok) {
        setOverrideStart("06:30");
        setOverrideEnd("16:20");
        show("info", "คืนค่าเริ่มต้น", "เวลาเปิด-ปิดถูกปรับเป็นค่าเริ่มต้น (06:30 - 16:20)");
      } else {
        show("error", "คืนค่าไม่สำเร็จ", "ไม่สามารถคืนค่าเวลามาตรฐานได้");
      }
    } catch {
      show("error", "ข้อผิดพลาดระบบ", "กรุณาลองใหม่อีกครั้งในภายหลัง");
    }
  };

  const handleSaveAll = async () => {
    let hasError = false;

    // 1. ตรวจสอบหมายเลขคิวใหม่
    if (newQueue.trim()) {
      const parsed = Number(newQueue);
      if (!Number.isInteger(parsed) || parsed < 0) {
        show("warning", "หมายเลขคิวไม่ถูกต้อง", "กรุณาระบุเป็นตัวเลขจำนวนเต็มบวกเท่านั้น");
        return;
      }
      try {
        const res = await fetch("/api/queue/admin-update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newQueue: parsed }),
        });
        if (!res.ok) hasError = true;
      } catch {
        hasError = true;
      }
    }

    // 2. อัปเดตเวลาเปิด/ปิด
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          override: {
            enabled: true,
            openTime: overrideStart,
            closeTime: overrideEnd,
          },
        }),
      });
      if (!res.ok) hasError = true;
    } catch {
      hasError = true;
    }

    // แจ้งเตือนสรุปผล
    if (!hasError) {
      show("success", "บันทึกข้อมูลสำเร็จ", "ข้อมูลทั้งหมดได้รับการอัปเดตเรียบร้อยแล้ว");
      setNewQueue("");
      fetchLatestQueue();
    } else {
      show("error", "บันทึกไม่สำเร็จ", "มีบางรายการไม่สามารถบันทึกได้ กรุณาตรวจสอบอีกครั้ง");
    }
  };

  const handleLogout = () => {
    show("success", "ออกจากระบบสำเร็จ", "กำลังกลับสู่หน้าหลัก...");
    router.replace("/queue/informations");
  };

  useEffect(() => {
    fetchLatestQueue();
    fetchOverrideSetting();
    const interval = setInterval(fetchLatestQueue, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
              onClick={() => router.push("/queue/informations/dashboard")}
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
            <div className={styles.summaryValue}>{latestQueue ?? "-"}</div>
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
              onKeyDown={(e) => e.key === "Enter" && handleSaveAll()}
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

          <button
            onClick={() => setShowConfirmDialog(true)}
            className={`${styles.button} ${styles.dangerButton}`}
          >
            <Trash2 className={styles.btnIcon} />
            ล้างคิวทั้งหมด
          </button>

          <button onClick={resetOverrideToDefault} className={`${styles.button} ${styles.outlineButton}`}>
            <RotateCcw className={styles.btnIcon} />
            ค่าเริ่มต้น
          </button>
        </div>
      </div>

      {showConfirmDialog && (
        <div className={styles.dialogOverlay} onClick={() => setShowConfirmDialog(false)}>
          <div className={styles.dialogBox} onClick={(e) => e.stopPropagation()}>
            <button className={styles.dialogClose} onClick={() => setShowConfirmDialog(false)}>
              <X size={20} />
            </button>
            <div className={styles.dialogIcon}>
              <AlertTriangle size={48} />
            </div>
            <h2 className={styles.dialogTitle}>ยืนยันการล้างคิว</h2>
            <p className={styles.dialogMessage}>
              คุณแน่ใจหรือไม่ที่จะล้างข้อมูลคิวทั้งหมด?
              <br />
              การกระทำนี้ไม่สามารถย้อนคืนได้
            </p>
            <div className={styles.dialogActions}>
              <button
                onClick={() => setShowConfirmDialog(false)}
                className={`${styles.button} ${styles.outlineButton}`}
              >
                ยกเลิก
              </button>
              <button
                onClick={handleResetQueue}
                className={`${styles.button} ${styles.dangerButton}`}
              >
                ยืนยันล้างคิว
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
