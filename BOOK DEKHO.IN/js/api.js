// Talks to server.js (node server.js). Works gracefully if the backend is not running.
(function () {
  const BD = window.BD, f = location.pathname.split("/").pop().toLowerCase();
  const v = (i) => ((document.getElementById(i) || {}).value || "").trim();
  async function post(u, b) {
    try { const r = await fetch("/api/" + u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }); return { ok: r.ok, d: await r.json() }; }
    catch (e) { return { ok: false, d: { error: "Backend not running. Start it with: node server.js" } }; }
  }
  const btn = [...document.querySelectorAll("button")].find((b) => /login account|create account|^submit$/i.test(b.textContent.trim()));
  if (btn && /login|registration|contact/.test(f)) btn.addEventListener("click", async (e) => {
    e.preventDefault();
    let r;
    if (f.startsWith("login")) r = await post("login", { email: v("email"), password: v("password") });
    else if (f.startsWith("registration")) {
      if (v("password") !== v("cpassword")) return BD.toast("⚠️ Passwords do not match");
      r = await post("register", { name: v("name"), email: v("email"), password: v("password") });
    } else r = await post("contact", { name: v("name"), email: v("email"), message: v("message") });
    if (!r.ok) return BD.toast("⚠️ " + r.d.error);
    if (r.d.token) { localStorage.setItem("bd_token", r.d.token); localStorage.setItem("bd_name", r.d.name); BD.toast("✅ Welcome, " + r.d.name); setTimeout(() => (location.href = "../index.html"), 1000); }
    else { BD.toast("✅ Message sent! We will contact you soon."); document.querySelectorAll("input, textarea").forEach((i) => (i.value = "")); }
  });
  // navbar shows logged-in user
  const name = localStorage.getItem("bd_name"), la = document.querySelector(".login a");
  if (name && la) { la.textContent = "Hi, " + name; la.href = "#"; la.addEventListener("click", (e) => { e.preventDefault(); if (confirm("Log out?")) { localStorage.removeItem("bd_token"); localStorage.removeItem("bd_name"); location.reload(); } }); }
  // subscription + hero button (home page)
  const sb = document.querySelector(".subscription button"), si = document.querySelector(".subscription input");
  if (sb && si) sb.addEventListener("click", (e) => { e.preventDefault(); /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(si.value) ? (BD.toast("✅ Subscribed! Use code BOOK10"), (si.value = "")) : BD.toast("⚠️ Enter a valid email"); });
  const hb = document.querySelector(".hero .btns button"); if (hb) hb.addEventListener("click", () => document.querySelector(".sale, .book-sale").scrollIntoView({ behavior: "smooth" }));
  // clicking the logo always goes to the home page
  const home = (/\/Pages\//i.test(location.pathname) ? "../" : "") + "index.html";
  document.querySelectorAll(".logo").forEach((l) => { l.style.cursor = "pointer"; l.addEventListener("click", (e) => { if (!e.target.closest("a")) location.href = home; }); });
})();
