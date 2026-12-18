// AI se photo jaisa front elevation (OPTIONAL). Gemini image model paid hota hai.
const { limited } = require("../lib/llm");

module.exports = async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
    if (limited(req)) return res.status(429).json({ error: "Too many requests. Ek minute ruk kar try karein." });
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(500).json({ error: "AI photo ke liye GEMINI_API_KEY chahiye. Neeche wali drawing bina key ke bhi banti hai." });

    const b = req.body || {};
    const num = (v, min, max, d) => Math.min(max, Math.max(min, Number(v) || d));
    const style = ["modern", "classic", "traditional"].includes(b.style) ? b.style : "modern";
    const notes = String(b.notes || "").slice(0, 200);
    const prompt = `Photorealistic front elevation of an Indian residential house. Front width ${num(b.width, 8, 200, 25)} feet, ${num(b.floors, 1, 4, 2)} floor(s), ${style} style. Straight-on street view, daylight, compound wall and gate, no people, no text. Extra wishes about the house only: ${notes || "none"}`;
    const model = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } }),
      signal: AbortSignal.timeout(55000),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(r.status).json({ error: "AI photo nahi bani (image model ke liye Google billing chahiye): " + (data?.error?.message || r.status) });
    const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData);
    if (!part) return res.status(502).json({ error: "Model ne photo nahi bheji. Dobara try karein." });
    res.status(200).json({ image: { mimeType: part.inlineData.mimeType, data: part.inlineData.data } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "Server error" });
  }
};
