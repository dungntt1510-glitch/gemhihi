// Netlify Function: đặt biến môi trường GEMINI_API_KEY trong Site settings > Environment variables.
// Cùng domain với app nên đặt PROXY_URL = "/api/gemini" trong file HTML.
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
export default async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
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
