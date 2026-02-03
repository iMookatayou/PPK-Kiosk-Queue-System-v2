"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null); 
  
  const router = useRouter();

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const res = await fetch("/api/screening/queue-bridge/auth/verify", {
          method: "POST",
          cache: "no-store",
        });

        if (!alive) return;

        if (!res.ok) {
          router.replace("/login");
          return;
        }

        const data = await res.json();
        if (data?.ok && data?.queue_role === "queue_admin") {
          setOk(true);
        } else {
          router.replace("/login");
        }
      } catch {
        if (!alive) return;
        router.replace("/login");
      }
    })();

    return () => {
      alive = false;
    };
  }, [router]);

  if (ok === null) return null;

  return <>{children}</>;
}
