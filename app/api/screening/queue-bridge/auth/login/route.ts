import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function env(name: string) {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : null;
}

function debugEnabled() {
  return env("QUEUE_BRIDGE_DEBUG") === "1";
}

function buildUrl(pathEnv: string, fallbackPath: string) {
  const base = env("SCREENING_BASE_URL");
  const path = env(pathEnv) ?? fallbackPath;

  if (!base) return null;

  const cleanBase = base.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Convert Set-Cookie => Cookie header: "a=1; b=2"
 * (รับได้ทั้ง cookie เดี่ยว หรือหลาย cookie ใน string เดียว)
 */
function setCookieToCookieHeader(setCookie: string) {
  const parts = setCookie.split(/,(?=[^;]+?=)/g).map((s) => s.trim());
  return parts
    .map((p) => p.split(";")[0].trim())
    .filter(Boolean)
    .join("; ");
}

function getCookieValue(cookieHeader: string, name: string) {
  const m = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return m ? m[1] : null;
}

function decodeXsrfToken(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function mask(s: string | null | undefined, keep = 10) {
  if (!s) return null;
  const head = s.slice(0, keep);
  return `${head}... (len=${s.length})`;
}

function mapQueueRoleFromScreeningUser(loginPayload: any): "queue_admin" | "queue_user" {
  // AuthController@login คืน { message, user: { role: "admin" | "user" | ... } }
  const role = String(loginPayload?.user?.role ?? "").toLowerCase();
  return role === "admin" ? "queue_admin" : "queue_user";
}

function mapUsernameFromPayload(loginPayload: any, fallback: string) {
  // ฝั่งคุณไม่มี username field ชัดๆ มี first_name/last_name/email/cid
  const u = loginPayload?.user;
  const fullName =
    u?.first_name || u?.last_name ? `${u?.first_name ?? ""} ${u?.last_name ?? ""}`.trim() : null;

  return (
    fullName ||
    u?.email ||
    u?.cid ||
    loginPayload?.username ||
    fallback
  );
}

export async function POST(req: NextRequest) {
  const debug: Record<string, any> = {};
  const t0 = Date.now();

  try {
    const body = await req.json().catch(() => ({}));
    // UI ส่ง username แต่จริง ๆ map เป็น CID
    const username = String(body?.username ?? "").trim();
    const password = String(body?.password ?? "");

    console.log("[queue-bridge/login] start", {
      username,
      hasPassword: !!password,
      time: new Date().toISOString(),
    });

    if (!username || !password) {
      return NextResponse.json({ ok: false, reason: "missing_fields" }, { status: 400 });
    }

    const csrfUrl = buildUrl("SCREENING_CSRF_PATH", "/sanctum/csrf-cookie");
    const loginUrl = buildUrl("SCREENING_LOGIN_PATH", "/api/login");

    const STATEFUL_ORIGIN =
      env("SCREENING_STATEFUL_ORIGIN") ??
      env("KIOSK_ORIGIN") ??
      "http://localhost:4000";

    debug.env = {
      SCREENING_BASE_URL: env("SCREENING_BASE_URL"),
      SCREENING_CSRF_PATH: env("SCREENING_CSRF_PATH"),
      SCREENING_LOGIN_PATH: env("SCREENING_LOGIN_PATH"),
      SCREENING_STATEFUL_ORIGIN: STATEFUL_ORIGIN,
    };
    debug.urls = { csrfUrl, loginUrl };

    console.log("[queue-bridge/login] env+urls", debug.env, debug.urls);

    if (!csrfUrl || !loginUrl) {
      return NextResponse.json(
        { ok: false, reason: "missing_env", detail: "SCREENING_BASE_URL/paths not set" },
        { status: 500 }
      );
    }

    const commonHeaders: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
      Origin: STATEFUL_ORIGIN,
      Referer: `${STATEFUL_ORIGIN}/`,
      "X-Requested-With": "XMLHttpRequest",
    };

    console.log("[queue-bridge/login] -> csrf-cookie", { url: csrfUrl, origin: STATEFUL_ORIGIN });

    const csrfRes = await fetch(csrfUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Origin: STATEFUL_ORIGIN,
        Referer: `${STATEFUL_ORIGIN}/`,
      },
      cache: "no-store",
    });

    const csrfSetCookies =
      (csrfRes.headers as any).getSetCookie?.() ??
      (csrfRes.headers.get("set-cookie") ? [csrfRes.headers.get("set-cookie")] : []);

    const csrfCookieHeader = csrfSetCookies
      .filter(Boolean)
      .map((sc: string) => setCookieToCookieHeader(sc))
      .filter(Boolean)
      .join("; ");

    const xsrfRaw0 = csrfCookieHeader ? getCookieValue(csrfCookieHeader, "XSRF-TOKEN") : null;
    const xsrfToken0 = xsrfRaw0 ? decodeXsrfToken(xsrfRaw0) : null;

    console.log("[queue-bridge/login] <- csrf-cookie", {
      status: csrfRes.status,
      hasSetCookie: csrfSetCookies.length > 0,
      cookieHeaderPreview: csrfCookieHeader ? csrfCookieHeader.slice(0, 140) : null,
      xsrf: xsrfToken0 ? mask(xsrfToken0, 12) : null,
    });

    if (!csrfRes.ok || !csrfCookieHeader) {
      return NextResponse.json(
        { ok: false, reason: "csrf_cookie_failed", status: csrfRes.status },
        { status: 502 }
      );
    }

    const loginReqBody = { cid: username, password };

    console.log("[queue-bridge/login] -> screening login", {
      url: loginUrl,
      bodyShape: { cid: String(loginReqBody.cid), password: "***" },
      xsrf: xsrfToken0 ? mask(xsrfToken0, 12) : null,
      cookieHeaderPreview: csrfCookieHeader.slice(0, 80),
      origin: STATEFUL_ORIGIN,
    });

    const loginRes = await fetch(loginUrl, {
      method: "POST",
      headers: {
        ...commonHeaders,
        Cookie: csrfCookieHeader,
        ...(xsrfToken0 ? { "X-XSRF-TOKEN": xsrfToken0 } : {}),
      },
      body: JSON.stringify(loginReqBody),
      cache: "no-store",
    });

    const loginCt = loginRes.headers.get("content-type") || "";

    const loginSetCookies =
      (loginRes.headers as any).getSetCookie?.() ??
      (loginRes.headers.get("set-cookie") ? [loginRes.headers.get("set-cookie")] : []);

    const loginCookieHeader = loginSetCookies
      .filter(Boolean)
      .map((sc: string) => setCookieToCookieHeader(sc))
      .filter(Boolean)
      .join("; ");

    const loginPayload: any = loginCt.includes("application/json")
      ? await loginRes.json().catch(() => null)
      : await loginRes.text().catch(() => null);

    const screeningCookieHeader = [csrfCookieHeader, loginCookieHeader].filter(Boolean).join("; ");

    console.log("[queue-bridge/login] <- screening login", {
      status: loginRes.status,
      contentType: loginCt,
      hasSetCookie: loginSetCookies.length > 0,
      cookieFlags: {
        hasSession: /laravel_session=/.test(screeningCookieHeader),
        hasXsrf: /XSRF-TOKEN=/.test(screeningCookieHeader),
      },
      payloadPreview: typeof loginPayload === "string" ? loginPayload.slice(0, 160) : loginPayload,
    });

    if (!loginRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: "screening_login_failed",
          status: loginRes.status,
          raw: loginPayload,
          debug: debugEnabled() ? { ...debug, loginStatus: loginRes.status } : undefined,
        },
        { status: loginRes.status }
      );
    }

    const queueRole = mapQueueRoleFromScreeningUser(loginPayload);
    const verifiedUsername = mapUsernameFromPayload(loginPayload, username);

    const res = NextResponse.json(
      {
        ok: true,
        queue_role: queueRole,
        username: verifiedUsername,
        debug: debugEnabled() ? { ...debug, elapsedMs: Date.now() - t0 } : undefined,
      },
      { status: 200 }
    );

    // cookie ฝั่ง kiosk ของเราเอง
    res.cookies.set("sb_queue_role", String(queueRole), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    res.cookies.set("sb_username", String(verifiedUsername || ""), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    // optional: เก็บ screening cookie ไว้ debug (ไม่แนะนำ prod)
    if (env("QUEUE_BRIDGE_STORE_SCREENING_COOKIE") === "1") {
      res.cookies.set("sb_screening_cookie", screeningCookieHeader, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 15,
      });
    }

    return res;
  } catch (err: any) {
    console.error("[queue-bridge/login] CRASH", err);
    return NextResponse.json(
      { ok: false, reason: "route_crash", detail: err?.message || String(err) },
      { status: 500 }
    );
  }
}
