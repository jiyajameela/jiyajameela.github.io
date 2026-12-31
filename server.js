// Zero-dependency backend: serves the frontend + a small JSON API.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const DATA = path.join(__dirname, "data");
const NAMES = ["profile", "travel", "photos", "experience", "projects", "articles", "movies", "tank", "words", "looking"];
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon" };

const readJSON = (f, fallback) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch { return fallback; } };
const send = (res, code, body, type = "application/json") => { res.writeHead(code, { "Content-Type": type }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const m = url.pathname.match(/^\/api\/(\w+)$/);

  if (req.method === "GET" && m && NAMES.includes(m[1])) return send(res, 200, readJSON(m[1] + ".json", null));

  if (req.method === "POST" && url.pathname === "/api/contact") {
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 10_000) req.destroy(); });
    req.on("end", () => {
      try {
        const { name, email, message } = JSON.parse(raw);
        if (!name || !email || !message || !/^\S+@\S+\.\S+$/.test(email)) return send(res, 400, { error: "Please fill in all fields with a valid email." });
        const all = readJSON("messages.json", []);
        all.push({ name: String(name).slice(0, 100), email: String(email).slice(0, 200), message: String(message).slice(0, 2000), at: new Date().toISOString() });
        fs.writeFileSync(path.join(DATA, "messages.json"), JSON.stringify(all, null, 2));
        send(res, 201, { ok: true });
      } catch { send(res, 400, { error: "Bad request." }); }
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }

  const file = path.normalize(path.join(PUBLIC, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname)));
  if (!file.startsWith(PUBLIC)) return send(res, 403, "Forbidden", "text/plain");
  fs.readFile(file, (err, buf) => err ? send(res, 404, "Not found", "text/plain") : send(res, 200, buf, MIME[path.extname(file).toLowerCase()] || "application/octet-stream"));
});

server.listen(PORT, () => console.log(`Portfolio running at http://localhost:${PORT}`));