const { chatText, guard } = require("../lib/llm");

const DIAGRAM_SYS = `You draw clean, labelled educational diagrams for Civil Engineering students as SVG.
RULES:
- If the request is NOT about Civil Engineering, reply with exactly: NOT_CIVIL
- Otherwise reply with ONLY one complete SVG document, nothing else (no markdown fences, no explanation).
- Use <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"> with a white background rect.
- Use simple shapes, arrows (via <marker>), dimension lines, and <text> labels (font-family sans-serif, font-size 14-16, dark colour). Keep text inside the canvas and not overlapping.
- Add a short title text at the top. Label every important part. No scripts, no external images, no foreignObject.`;

function cleanSvg(s) {
  const m = String(s).match(/<svg[\s\S]*<\/svg>/i);
  if (!m) return null;
  let svg = m[0];
  const open = svg.match(/<svg[^>]*>/i)[0];
  if (!/\swidth\s*=/i.test(open)) {
    const vb = open.match(/viewBox\s*=\s*["']\s*[\d.\-]+[\s,]+[\d.\-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    const w = vb ? vb[1] : "800", h = vb ? vb[2] : "600";
    const fixed = open.replace(/<svg/i, `<svg width="${w}" height="${h}"`);
    svg = svg.replace(open, fixed);
  }
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(href|xlink:href)\s*=\s*("|')\s*(?!#)[^"']*\2/gi, "");
}

module.exports = async (req, res) => {
  try {
    if (guard(req, res)) return;
    const prompt = String((req.body && req.body.prompt) || "").trim().slice(0, 500);
    if (!prompt) return res.status(400).json({ error: "Prompt required" });

    const out = await chatText(
      [{ role: "system", content: DIAGRAM_SYS }, { role: "user", content: "Diagram request: " + prompt }],
      { temperature: 0.3 }
    );
    if (/^\s*NOT_CIVIL\b/.test(out))
      return res.status(200).json({ reply: "Sorry, main sirf Civil Engineering se related diagrams bana sakta hoon. Koi civil topic batayein (jaise beam, retaining wall, foundation)." });

    const svg = cleanSvg(out);
    if (!svg) return res.status(200).json({ reply: "Diagram nahi ban paya. Prompt thoda aur specific karke dobara try karein." });
    res.status(200).json({ reply: "Yeh raha aapka diagram:", image: { mimeType: "image/svg+xml", data: Buffer.from(svg, "utf8").toString("base64") } });
  } catch (e) {
    console.error(e);
    res.status(e.status === 429 ? 429 : 500).json({ error: e.message || "Server error" });
  }
};
