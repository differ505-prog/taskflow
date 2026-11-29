/**
 * 推播訂閱註冊 API
 *
 * 用途：前端 pushManager.subscribe() 成功後呼叫，把 PushSubscription
 *       存到 Supabase 的 push_subscriptions 表。
 *
 * 安全：用 Supabase service role key 寫入（繞過 RLS），
 *       但需驗證前端帶的 user uid（從 auth session 推導），
 *       防止別人偽造訂閱資料寫到別人帳號。
 *
 * Body: { endpoint, keys: { p256dh, auth }, userAgent, deviceLabel }
 * Response: { id, owner_uid, endpoint, created_at }
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { randomUUID } from "crypto";

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase admin client not configured");
  }
  return createClient(url, key);
}

interface SubscribeBody {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
  deviceLabel?: string;
}

export async function POST(request: NextRequest) {
  try {
    // ── 1. 驗證登入身份（從 cookie 讀 session） ──
    // §23: 用 createServerClient + getUser，跟 test-self 一致；
    //      不要用 getSession()（server-side 拿不到 localStorage → null → 401）
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
          },
        },
      }
    );
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ── 2. 解析 body ──
    const body = (await request.json()) as SubscribeBody;
    if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
      return NextResponse.json(
        { error: "Missing endpoint / keys.p256dh / keys.auth" },
        { status: 400 }
      );
    }

    // ── 3. 先查既有 endpoint：存在時走 update（絕不覆寫 id，避免打壞 notification_log 外鍵） ──
    const admin = getSupabaseAdmin();
    const nowIso = new Date().toISOString();
    const payload = {
      owner_uid: user.id,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
      user_agent: body.userAgent || request.headers.get("user-agent") || null,
      device_label: body.deviceLabel || null,
      is_active: true,
      last_seen_at: nowIso,
      updated_at: nowIso,
    };

    const { data: existing, error: lookupError } = await admin
      .from("push_subscriptions")
      .select("id")
      .eq("endpoint", body.endpoint)
      .maybeSingle();

    if (lookupError) {
      console.error("[push/subscribe] lookup error:", lookupError);
      return NextResponse.json({ error: lookupError.message }, { status: 500 });
    }

    let data;
    let error;
    if (existing?.id) {
      ({ data, error } = await admin
        .from("push_subscriptions")
        .update(payload)
        .eq("id", existing.id)
        .select()
        .single());
    } else {
      ({ data, error } = await admin
        .from("push_subscriptions")
        .insert({ id: randomUUID(), ...payload })
        .select()
        .single());

      // 併發請求同時撞上 endpoint unique constraint (23505) 時改走 update
      if (error?.code === "23505") {
        ({ data, error } = await admin
          .from("push_subscriptions")
          .update(payload)
          .eq("endpoint", body.endpoint)
          .select()
          .single());
      }
    }

    if (error) {
      console.error("[push/subscribe] write error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[push/subscribe] error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
