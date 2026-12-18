const { SYSTEM_PROMPT, MODES, chatText, guard } = require("../lib/llm");

module.exports = async (req, res) => {
  try {
    if (guard(req, res)) return;
    const { messages = [], mode = "chat", language = "English", attachments = [] } = req.body || {};
    if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: "No messages" });

    const lang = ["English", "Hindi", "Hinglish"].includes(language) ? language : "English";
    const sys = [SYSTEM_PROMPT, MODES[mode] || "", `Respond in: ${lang}.`].join("\n\n");

    const msgs = [{ role: "system", content: sys }];
    for (const m of messages.slice(-20)) {
      msgs.push({ role: m.role === "user" ? "user" : "assistant", content: String(m.content || "").slice(0, 40000) });
    }

    // photos -> last user message (vision). PDF ka text browser se content mein aa chuka hota hai.
    const imgs = (attachments || []).filter((a) => a && a.data && /^image\/(png|jpeg|webp|gif)$/.test(a.mimeType)).slice(0, 4);
    const last = msgs[msgs.length - 1];
    if (imgs.length && last.role === "user") {
      last.content = [
        { type: "text", text: last.content },
        ...imgs.map((a) => ({ type: "image_url", image_url: { url: `data:${a.mimeType};base64,${a.data}` } })),
      ];
    }

    const text = await chatText(msgs, { temperature: 0.4 });
    res.status(200).json({ reply: text || "Sorry, I could not generate an answer. Please try again." });
  } catch (e) {
    console.error(e);
    res.status(e.status === 429 ? 429 : 500).json({ error: e.message || "Server error" });
  }
};
