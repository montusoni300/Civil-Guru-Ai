// Civil Guru AI - local server.  Run:  node server.js   ->  http://localhost:3000
// Vercel par ye file use nahi hoti (wahan api/ folder chalta hai).
const http = require("http");
const fs = require("fs");
const path = require("path");

// tiny .env loader
try {
  fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !l.trim().startsWith("#") && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  });
} catch (e) {}

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, "public");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
const ROUTES = { "/api/chat": require("./api/chat"), "/api/image": require("./api/image"), "/api/elevation": require("./api/elevation") };

function readBody(req, limit = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > limit) { reject(new Error("Request bahut badi hai")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

http.createServer(async (req, res) => {
  const url = req.url.split("?")[0];
  // Vercel-style helpers
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); return res; };
  try {
    if (ROUTES[url]) {
      if (req.method === "POST") {
        try { req.body = JSON.parse((await readBody(req)) || "{}"); } catch (e) { return res.status(400).json({ error: "Bad request: " + e.message }); }
      }
      return await ROUTES[url](req, res);
    }
    const rel = url === "/" ? "/index.html" : decodeURIComponent(url);
    const file = path.normalize(path.join(PUB, rel));
    if (!file.startsWith(PUB)) return res.status(403).json({ error: "Forbidden" });
    fs.readFile(file, (err, buf) => {
      if (err) return res.status(404).json({ error: "Not found" });
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(buf);
    });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.status(500).json({ error: e.message || "Server error" });
  }
}).listen(PORT, () => {
  console.log(`\n  Civil Guru AI chal raha hai:  http://localhost:${PORT}\n`);
  if (!process.env.GEMINI_API_KEY && !process.env.OPENROUTER_API_KEY) console.log("  WARNING: GEMINI_API_KEY / OPENROUTER_API_KEY nahi mili. .env file banayein (README dekhein).\n");
});
