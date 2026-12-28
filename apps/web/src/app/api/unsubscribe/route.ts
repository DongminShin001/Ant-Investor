// Stops the morning email from the link alone, as US law (CAN-SPAM) requires: no sign-in, one step.
// Mail apps call this themselves for their "unsubscribe" button (RFC 8058), so it takes POST only.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!UUID.test(token)) return new Response(null, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !apikey) return new Response(null, { status: 503 });

  const res = await fetch(`${url}/rest/v1/rpc/unsubscribe_email`, {
    method: "POST",
    headers: { apikey, "Content-Type": "application/json" },
    body: JSON.stringify({ link_token: token }),
  }).catch(() => null);
  return new Response(null, { status: res?.ok ? 200 : 502 });
}
