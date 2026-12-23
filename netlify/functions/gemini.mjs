// Netlify Function: giữ GEMINI_API_KEY, chỉ cho phép vài model, giới hạn kích thước và số lần gọi.
// Biến môi trường: GEMINI_API_KEY (bắt buộc), RATE_LIMIT_PER_MIN (mặc định 15 lần/phút/IP)
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
const hits = new Map(); // giới hạn theo từng bản chạy của hàm, mang tính tương đối
export default async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "?";
  const limit = Number(Netlify.env.get("RATE_LIMIT_PER_MIN")) || 15, now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= limit) return Response.json({ error: { message: "Bạn gửi quá nhanh, thử lại sau ít phút" } }, { status: 429, headers: { "Retry-After": "30" } });
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 2000) hits.clear();
  const raw = await req.text();
  if (raw.length > 400000) return new Response("Payload too large", { status: 413 });
  const { model, ...body } = JSON.parse(raw);
  if (!MODELS.includes(model)) return Response.json({ error: { message: "Model không được phép" } }, { status: 400 });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": Netlify.env.get("GEMINI_API_KEY") },
    body: JSON.stringify(body)
  });
  return new Response(res.body, { status: res.status, headers: { "Content-Type": "application/json" } });
};
export const config = { path: "/api/gemini" };
