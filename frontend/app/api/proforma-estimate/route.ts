export async function POST(request: Request) {
  const baseUrl = process.env.FINANCE_API_URL ?? "http://127.0.0.1:8000";
  try {
    const upstream = await fetch(new URL("/api/v1/proformas/estimate", baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      signal: AbortSignal.timeout(5000),
    });
    return Response.json(await upstream.json(), { status: upstream.status });
  } catch {
    return Response.json({ detail: "The estimate service is unavailable." }, { status: 502 });
  }
}
