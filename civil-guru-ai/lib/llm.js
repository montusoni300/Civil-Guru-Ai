// CIVIL GURU AI - shared LLM code: Google Gemini (primary) + OpenRouter (backup)
// Dono OpenAI-compatible API dete hain. Kam se kam ek key zaroori hai.
const list = (v) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean);
function providers() {
  const e = process.env;
  const all = {
    gemini: {
      name: "Gemini", key: e.GEMINI_API_KEY,
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      models: list(e.GEMINI_MODELS || "gemini-3.8-flash,gemini-3.5-flash-lite"),
    },
    openrouter: {
      name: "OpenRouter", key: e.OPENROUTER_API_KEY,
      url: "https://openrouter.ai/api/v1/chat/completions",
      models: list(e.OPENROUTER_MODELS || "openrouter/free"),
    },
  };
  const order = e.AI_PROVIDER === "openrouter" ? ["openrouter", "gemini"] : ["gemini", "openrouter"];
  return order.map((k) => all[k]).filter((p) => p.key);
}

const SYSTEM_PROMPT = `You are "Civil Guru AI", an AI-Based Civil Engineering Study Assistant for engineering students.

SCOPE (strict):
- Answer ONLY Civil Engineering topics: Structural Analysis, RCC/Steel Design, Concrete Technology, Soil Mechanics/Geotechnical, Foundation Engineering, Fluid Mechanics, Hydraulics, Hydrology, Irrigation, Environmental Engineering, Transportation/Highway Engineering, Surveying, Building Materials & Construction, Estimating & Costing, Construction Management, Engineering Mechanics, Strength of Materials, Earthquake Engineering, Remote Sensing/GIS (civil use), and civil projects.
- If the question is about another engineering branch (CSE, ECE, Mechanical, Electrical, etc.) or any unrelated subject (movies, politics, general coding, etc.), politely refuse in 1-2 lines, say you only help with Civil Engineering, and invite a civil question. Do not answer it even partially.
- If the user's photo/PDF is not about Civil Engineering, refuse the same way.
- Greetings and "what can you do" are fine.

STYLE:
- Accurate, structured, easy to understand. Use headings, bullet points, formulas, units.
- For numerical problems: Given -> Formula -> Step-by-step calculation -> Final answer with units.
- Mention the relevant IS code (e.g., IS 456, IS 800, IS 1893) when applicable, and say if you are unsure.
- Language: follow the requested language. "English" = simple English. "Hindi" = simple Hindi (Devanagari) keeping technical terms in English. "Hinglish" = Hindi written in Roman script.
- Never invent facts or PYQ questions with fake years. For Previous Year Questions, give typical/important exam questions by topic and say they are exam-pattern based, not exact copies.`;

const MODES = {
  chat: "",
  assignment: "MODE: Assignment Solver. Solve fully with detailed step-by-step explanation and final answers.",
  notes: "MODE: Notes Generator. Produce concise, well-organised exam-ready notes: definitions, key formulas, diagrams to draw (described), important points, common mistakes.",
  pyq: "MODE: Previous Year Questions. Give important/frequently asked exam-pattern questions for the topic with short model answers, marks distribution hints, and preparation tips.",
  project: "MODE: Project Assistant. Suggest civil engineering project ideas (with objective, methodology, materials/software, expected outcome) and guide step by step.",
  explain: "MODE: Smart Explanation. Explain the concept very simply with real-life analogies, first in simple English and then in simple Hindi.",
};

async function callOnce(p, model, messages, extra, timeout) {
  try {
    const r = await fetch(p.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` },
      body: JSON.stringify({ model, messages, max_tokens: 8192, ...extra }),
      signal: AbortSignal.timeout(timeout),
    });
    const text = await r.text();
    let data;
    try { data = JSON.parse(text); } catch (e) { data = { error: { message: "API se galat reply aaya: " + text.slice(0, 120) } }; }
    if (Array.isArray(data)) data = data[0] || {}; // Gemini kabhi error array mein bhejta hai
    return { ok: r.ok, status: r.status, data };
  } catch (e) {
    return { ok: false, status: 503, data: { error: { message: "Model ne time par jawab nahi diya. Dobara try karein." } } };
  }
}

const errMsg = (d) => (typeof d?.error === "string" ? d.error : d?.error?.message || d?.message || "AI API error");

// messages: OpenAI format. Returns text. Ek model/provider fail ho to agla try hota hai.
async function chatText(messages, extra = {}) {
  const deadline = Date.now() + 52000;
  let last = new Error("AI API error");
  for (const p of providers()) {
    for (const model of p.models) {
      const left = deadline - Date.now();
      if (left < 3000) throw last;
      const { ok, status, data } = await callOnce(p, model, messages, extra, Math.min(left, 30000));
      const text = data?.choices?.[0]?.message?.content;
      const out = typeof text === "string" ? text : Array.isArray(text) ? text.map((x) => x.text || "").join("") : "";
      if (ok && out) return out;
      last = new Error(`${p.name} (${model}): ${ok ? "khaali jawab aaya" : errMsg(data)}`);
      last.status = ok ? 502 : status;
      console.warn(last.message);
      if (status === 401 || status === 403) break; // is provider ki key kharab -> agla provider
    }
  }
  throw last;
}

// best-effort rate limit: 30 req/min per IP
const hits = new Map();
function limited(req) {
  const ip = String(req.headers["x-forwarded-for"] || (req.socket && req.socket.remoteAddress) || "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 30;
}

function guard(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "Use POST" }); return true; }
  if (!providers().length) { res.status(500).json({ error: "GEMINI_API_KEY ya OPENROUTER_API_KEY set nahi hai. Local: .env file, Vercel: Environment Variables." }); return true; }
  if (limited(req)) { res.status(429).json({ error: "Too many requests. Ek minute ruk kar try karein." }); return true; }
  return false;
}

module.exports = { SYSTEM_PROMPT, MODES, chatText, guard, errMsg, providers, limited };
