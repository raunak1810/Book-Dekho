// Book Dekho backend: run with `node server.js` then open http://localhost:3000
// Zero dependencies. Data is stored in data/db.json.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const PORT = process.env.PORT || 3000, DB = path.join(__dirname, "data", "db.json");
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".svg": "image/svg+xml", ".webp": "image/webp", ".avif": "image/avif" };

const BOOKS = [ // id, name, author, hard-copy price, soft-copy price (Rs)
  ["book-1", "The Giver", "Lois Lowry", 45, 20], ["book-2", "The Wright Brothers", "David McCullough", 45, 20],
  ["book-3", "Radical Gardening", "George McKay", 38, 17], ["book-4", "Red Queen", "Victoria Aveyard", 42, 19],
  ["book-5", "To Kill a Mockingbird", "Harper Lee", 35, 15], ["book-6", "Harry Potter", "J.K. Rowling", 28, 12],
  ["book-7", "Heroes of Olympus", "Rick Riordan", 25, 11], ["book-8", "Diary of a Wimpy Kid: Squid Game", "Jeff Kinney", 30, 13],
  ["book-9", "The Ruins of Gorlan", "John Flanagan", 40, 18], ["book-10", "Percy Jackson", "Rick Riordan", 40, 18],
  ["book-11", "Clever Lands", "Lucy Crehan", 36, 16], ["book-12", "Shattered", "Dick Francis", 33, 14],
].map(([id, name, author, hard, soft]) => ({ id, name, author, hard, soft }));

const load = () => { try { return JSON.parse(fs.readFileSync(DB, "utf8")); } catch (e) { return { users: [], orders: [], messages: [], sessions: {} }; } };
const save = (d) => { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, JSON.stringify(d, null, 2)); };
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString("hex");
const send = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization" }); res.end(JSON.stringify(obj)); };
const body = (req) => new Promise((ok) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { try { ok(JSON.parse(b || "{}")); } catch (e) { ok({}); } }); });
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || "");

async function api(req, res, url) {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const d = load(), b = req.method === "POST" ? await body(req) : {};
  const me = d.users.find((u) => u.id === d.sessions[(req.headers.authorization || "").replace("Bearer ", "")]);
  if (url === "/api/books") return send(res, 200, BOOKS);
  if (url === "/api/register" && req.method === "POST") {
    if (!b.name || !emailOk(b.email) || (b.password || "").length < 6) return send(res, 400, { error: "Valid name, email and a password of 6+ characters required" });
    if (d.users.some((u) => u.email === b.email.toLowerCase())) return send(res, 409, { error: "Email already registered" });
    const salt = crypto.randomBytes(8).toString("hex"), u = { id: crypto.randomUUID(), name: b.name, email: b.email.toLowerCase(), salt, pw: hash(b.password, salt) };
    d.users.push(u); const t = crypto.randomBytes(16).toString("hex"); d.sessions[t] = u.id; save(d);
    return send(res, 201, { token: t, name: u.name });
  }
  if (url === "/api/login" && req.method === "POST") {
    const u = d.users.find((x) => x.email === (b.email || "").toLowerCase());
    if (!u || hash(b.password || "", u.salt) !== u.pw) return send(res, 401, { error: "Wrong email or password" });
    const t = crypto.randomBytes(16).toString("hex"); d.sessions[t] = u.id; save(d);
    return send(res, 200, { token: t, name: u.name });
  }
  if (url === "/api/orders" && req.method === "POST") {
    const lines = (b.items || []).map((i) => { const k = BOOKS.find((x) => x.id === i.id); const f = i.format === "soft" ? "soft" : "hard"; return k && i.qty > 0 ? { id: k.id, name: k.name, format: f, qty: Math.floor(i.qty), price: k[f] } : null; }).filter(Boolean);
    if (!lines.length) return send(res, 400, { error: "Cart is empty" });
    const sub = lines.reduce((a, l) => a + l.price * l.qty, 0), hardSub = lines.filter((l) => l.format === "hard").reduce((a, l) => a + l.price * l.qty, 0);
    const ship = hardSub === 0 || sub >= 100 ? 0 : 40, cp = { BOOK10: sub * 0.1, FIRST5: 5, READ20: sub >= 100 ? sub * 0.2 : 0 }[(b.coupon || "").toUpperCase()] || 0;
    const method = ["upi", "card", "netbanking", "cod"].includes((b.payment || {}).method) ? b.payment.method : "cod";
    if (method === "cod" && hardSub === 0) return send(res, 400, { error: "Cash on delivery is not available for soft copies" });
    const pay = { method, status: method === "cod" ? "pending" : "paid" }; // demo gateway: card details are never sent to the server
    const order = { payment: pay, orderId: "BD" + Math.floor(100000 + Math.random() * 900000), user: me ? me.email : "guest", customer: b.customer || {}, items: lines, subtotal: sub, shipping: ship, discount: Math.min(cp, sub), total: sub + ship - Math.min(cp, sub), date: new Date().toISOString() };
    d.orders.push(order); save(d); return send(res, 201, order); // price is recomputed on the server, never trusted from the browser
  }
  if (url === "/api/my-orders") return me ? send(res, 200, d.orders.filter((o) => o.user === me.email)) : send(res, 401, { error: "Login required" });
  if (url === "/api/contact" && req.method === "POST") {
    if (!b.name || !emailOk(b.email) || !b.message) return send(res, 400, { error: "Name, valid email and message required" });
    d.messages.push({ name: b.name, email: b.email, message: b.message, date: new Date().toISOString() }); save(d); return send(res, 201, { ok: true });
  }
  send(res, 404, { error: "Not found" });
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (url.startsWith("/api/")) return api(req, res, url).catch(() => send(res, 500, { error: "Server error" }));
  let f = path.join(__dirname, url === "/" ? "index.html" : url);
  if (!f.startsWith(__dirname) || path.relative(__dirname, f).startsWith("data")) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(f, (e, data) => { if (e) { res.writeHead(404); return res.end("Not found"); } res.writeHead(200, { "Content-Type": MIME[path.extname(f).toLowerCase()] || "application/octet-stream" }); res.end(data); });
}).listen(PORT, () => console.log("Book Dekho running at http://localhost:" + PORT));
