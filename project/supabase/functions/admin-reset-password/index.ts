import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Minimal typing for TS tooling; Supabase Edge Runtime provides `Deno` at runtime.
declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getJwtRole(authHeader: string | null): string | null {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload?.user_metadata?.role ?? null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return json(null, 200);
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const role = getJwtRole(req.headers.get("Authorization"));
  if (role !== "admin") return json({ error: "Forbidden" }, 403);

  const { email } = await req.json().catch(() => ({ email: null }));
  if (!email || typeof email !== "string") return json({ error: "Missing email" }, 400);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" }, 500);
  }

  const origin = req.headers.get("origin") ?? "";
  const redirectTo = origin ? `${origin}/login` : undefined;

  const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": serviceRoleKey,
      "Authorization": `Bearer ${serviceRoleKey}`,
    },
    body: JSON.stringify({
      type: "recovery",
      email,
      options: redirectTo ? { redirectTo } : undefined,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return json({ error: data?.msg || data?.error_description || "Failed to generate recovery link" }, 500);
  }

  // Supabase will send the email automatically for recovery links.
  return json({ ok: true });
});

