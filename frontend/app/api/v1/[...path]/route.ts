type RouteContext = { params: Promise<{ path: string[] }> };

const allowedActions = /^(customers|contracts|billing-events|proformas|(customers|contracts)\/[0-9a-f-]{36}\/(approve|return|resubmit)|proformas\/[0-9a-f-]{36}\/(submit|approve|return))$/;
const allowedReads = /^(workspace|proformas\/[0-9a-f-]{36}\/print)$/;

async function forward(request: Request, context: RouteContext) {
  const { path } = await context.params;
  const route = path.join("/");
  if (request.method === "GET" ? !allowedReads.test(route) : !allowedActions.test(route)) {
    return Response.json({ detail: "Route not found" }, { status: 404 });
  }
  const authorization = request.headers.get("Authorization");
  if (!authorization) return Response.json({ detail: "Sign in to continue" }, { status: 401 });
  try {
    const base = process.env.FINANCE_API_URL ?? "http://127.0.0.1:8000";
    const upstream = await fetch(new URL("/api/v1/" + route, base), {
      method: request.method,
      headers: { Authorization: authorization, "Content-Type": "application/json" },
      body: request.method === "POST" ? await request.text() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (route.endsWith("/print") && upstream.ok && upstream.headers.get("Content-Type")?.startsWith("text/html")) {
      return new Response(upstream.body, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }
    return Response.json(await upstream.json(), {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ detail: "The finance API is unavailable" }, { status: 502 });
  }
}

export { forward as GET, forward as POST };
