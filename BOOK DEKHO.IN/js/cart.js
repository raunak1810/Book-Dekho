// Book Dekho: working cart (localStorage), coupons, checkout, live search
(function () {
  const inP = /\/Pages\//i.test(location.pathname);
  const IMG = (inP ? "../" : "") + "images/", PG = inP ? "" : "Pages/";
  const B = {
    "book-1": ["The Giver", 45, 20],
    "book-2": ["The Wright Brothers", 45, 20],
    "book-3": ["Radical Gardening", 38, 17],
    "book-4": ["Red Queen", 42, 19],
    "book-5": ["To Kill a Mockingbird", 35, 15],
    "book-6": ["Harry Potter", 28, 12],
    "book-7": ["Heroes of Olympus", 25, 11],
    "book-8": ["Diary of a Wimpy Kid: Squid Game", 30, 13],
    "book-9": ["The Ruins of Gorlan", 40, 18],
    "book-10": ["Percy Jackson", 40, 18],
    "book-11": ["Clever Lands", 36, 16],
    "book-12": ["Shattered", 33, 14]
  }; // [name, hard-copy price, soft-copy price]
  const COUPONS = { BOOK10: ["10% off", (t) => t * 0.1], FIRST5: ["Rs 5 off", () => 5], READ20: ["20% off above Rs 100", (t) => (t >= 100 ? t * 0.2 : 0)] };
  const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const cart = () => rd("bd_cart", {});
  const rs = (n) => "₹" + (Math.round(n * 100) / 100);

  const BD = (window.BD = {
    B, IMG, PG, rs,
    items: () => Object.entries(cart()).map(([k, q]) => { const [bid, f] = k.split("|"); return { id: k, bid, f, n: B[bid][0] + (f === "s" ? " (Soft copy)" : " (Hard copy)"), p: B[bid][f === "s" ? 2 : 1], q }; }),
    count: () => Object.values(cart()).reduce((a, b) => a + b, 0),
    sub: () => BD.items().reduce((a, i) => a + i.p * i.q, 0),
    ship: () => { const h = BD.items().filter((i) => i.f !== "s").reduce((a, i) => a + i.p * i.q, 0); return h === 0 || BD.sub() >= 100 ? 0 : 40; }, // soft copies need no shipping
    coupon: () => rd("bd_coupon", ""),
    disc: () => { const c = COUPONS[BD.coupon()]; return c ? Math.min(c[1](BD.sub()), BD.sub()) : 0; },
    total: () => BD.sub() + BD.ship() - BD.disc(),
    add(id, d = 1) { id = id.includes("|") ? id : id + "|h"; const c = cart(); c[id] = Math.max(0, (c[id] || 0) + d); if (!c[id]) delete c[id]; wr("bd_cart", c); sync(); },
    clear() { wr("bd_cart", {}); wr("bd_coupon", ""); sync(); },
    applyCoupon(code) {
      code = (code || "").trim().toUpperCase();
      if (!COUPONS[code]) return toast("Invalid coupon ❌"), false;
      wr("bd_coupon", code); sync(); toast(code + " applied: " + COUPONS[code][0] + " ✅"); return true;
    },
    toast,
  });

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "bd-toast"; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }
  function sync() {
    document.querySelectorAll(".cart span").forEach((s) => (s.textContent = BD.count()));
    renderCart(); renderCheckout();
  }

  // ---- Add to cart buttons on every page
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".cartbtn");
    if (!b) return;
    e.preventDefault();
    let id = null, el = b, hops = 0;
    while (el && el !== document.body && hops++ < 5) {
      const imgs = el.querySelectorAll('img[src*="book-"]');
      if (imgs.length === 1) { id = imgs[0].getAttribute("src").match(/book-\d+/)[0]; break; }
      el = el.parentElement;
    }
    if (!id) { const m = location.pathname.match(/Book-(\d+)-page/i); id = m ? "book-" + m[1] : "book-1"; }
    pick(id.split("|")[0]);
  });

  // ---- Cart page
  function renderCart() {
    const tb = document.querySelector(".product-table table");
    if (!tb) return;
    const its = BD.items();
    tb.innerHTML = `<tr class="heading"><th>Product Img</th><th>Product Name</th><th>Unit Price</th><th>Quantity</th><th>Total</th><th>Delete</th></tr>` +
      (its.length ? its.map((i) => `<tr class="data"><td><img src="${IMG}${i.bid}.jpg" alt=""></td><td>${i.n}</td><td>${rs(i.p)}</td>
        <td><div class="quantity"><input type="button" value="-" class="cq" data-id="${i.id}" data-d="-1">
        <input type="text" readonly value="${i.q}" class="quantity-field" style="width:4.5rem">
        <input type="button" value="+" class="cq" data-id="${i.id}" data-d="1"></div></td>
        <td>${rs(i.p * i.q)}</td><td><i class="fa-solid fa-trash cdel" data-id="${i.id}" style="cursor:pointer"></i></td></tr>`).join("")
        : `<tr class="data"><td colspan="6" style="padding:30px;text-align:center">Your cart is empty 🛒 <a href="../index.html">Browse books</a></td></tr>`);
    const sm = document.querySelector(".order-detail-table table");
    if (sm) sm.innerHTML = `<tr><td>Order Subtotal</td><td>${rs(BD.sub())}</td></tr>
      <tr><td>Shipping</td><td>${BD.ship() ? rs(BD.ship()) : "Free Shipping"}</td></tr>
      <tr><td>Coupon ${BD.coupon()}</td><td>-${rs(BD.disc())}</td></tr><tr><td>Total</td><td>${rs(BD.total())}</td></tr>`;
  }
  document.addEventListener("click", (e) => {
    const q = e.target.closest(".cq"), d = e.target.closest(".cdel");
    if (q) BD.add(q.dataset.id, +q.dataset.d);
    if (d) { const c = cart(); delete c[d.dataset.id]; wr("bd_cart", c); sync(); }
    if (e.target.closest(".discount-form button")) BD.applyCoupon(document.querySelector(".discount-form input").value);
    if (e.target.closest(".order-detail-table a") && !BD.count()) { e.preventDefault(); toast("Cart is empty!"); }
  });

  // ---- Checkout page
  function renderCheckout() {
    const o = document.querySelector(".your-order");
    if (!o) return;
    const its = BD.items();
    o.innerHTML = `<h4>Your Order</h4><div class="order-table"><table style="width:100%">
      <tr><th align="left">Product</th><th align="right">Total</th></tr>` +
      its.map((i) => `<tr><td>${i.n} × ${i.q}</td><td align="right">${rs(i.p * i.q)}</td></tr>`).join("") +
      `<tr><td>Shipping</td><td align="right">${BD.ship() ? rs(BD.ship()) : "Free"}</td></tr>
      <tr><td>Discount ${BD.coupon()}</td><td align="right">-${rs(BD.disc())}</td></tr>
      <tr><th align="left">Order Total</th><th align="right">${rs(BD.total())}</th></tr></table></div>
      <h4 style="margin-top:14px">Payment Method</h4><div class="bd-pay">
      <label><input type="radio" name="bdpay" value="upi" checked> 📱 UPI (GPay / PhonePe / Paytm)</label>
      <label><input type="radio" name="bdpay" value="card"> 💳 Credit / Debit Card</label>
      <label><input type="radio" name="bdpay" value="netbanking"> 🏦 Net Banking</label>
      <label class="${its.some((i) => i.f !== "s") ? "" : "bd-off"}"><input type="radio" name="bdpay" value="cod" ${its.some((i) => i.f !== "s") ? "" : "disabled"}> 💵 Cash on Delivery ${its.some((i) => i.f !== "s") ? "" : "(not for soft copies)"}</label></div>
      <button class="bd-place">Pay &amp; Place Order</button>`;
  }
  document.addEventListener("click", async (e) => {
    if (!e.target.closest(".bd-place")) return;
    if (!BD.count()) return toast("Cart is empty!");
    const v = (p) => (document.querySelector(`[placeholder="${p}"]`) || {}).value || "";
    if (!v("First Name").trim() || !v("Address").trim() || !/^\d{10}$/.test(v("Phone no.").trim()))
      return toast("Please fill name, address and a 10-digit phone ⚠️");
    const pm = (document.querySelector('input[name="bdpay"]:checked') || {}).value || "cod";
    if (pm !== "cod" && !e.bdPaid) return payModal(pm, () => { const ev = new Event("click", { bubbles: true }); ev.bdPaid = true; document.querySelector(".bd-place").dispatchEvent(ev); });
    let id = "BD" + Math.floor(100000 + Math.random() * 900000), amt = rs(BD.total());
    try { // send order to the backend; server recomputes the price
      const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (localStorage.getItem("bd_token") || "") },
        body: JSON.stringify({ items: BD.items().map((i) => ({ id: i.bid, format: i.f === "s" ? "soft" : "hard", qty: i.q })), coupon: BD.coupon(), customer: { name: v("First Name"), address: v("Address"), phone: v("Phone no.") }, payment: { method: pm } }) });
      if (r.ok) { const o = await r.json(); id = o.orderId; amt = rs(o.total); }
    } catch (err) {}
    BD.clear();
    const m = document.createElement("div");
    m.className = "bd-modal";
    m.innerHTML = `<div><h2>🎉 Order Placed!</h2><p>Order ID: <b>${id}</b></p><p>Amount: <b>${amt}</b> · ${pm === "cod" ? "Pay on delivery" : "Paid via " + pm.toUpperCase() + " ✅"}</p>
      <p>Thank you, ${v("First Name")}! Delivery in 3-5 days.</p><a href="${inP ? "../" : ""}index.html">Continue Shopping</a></div>`;
    document.body.appendChild(m);
  });

  // ---- Live book search
  const si = document.querySelector('input[placeholder^="Search"]');
  if (si) {
    const dd = document.createElement("div");
    dd.className = "bd-search"; document.body.appendChild(dd);
    si.addEventListener("input", () => {
      const q = si.value.trim().toLowerCase(), r = si.getBoundingClientRect();
      const hits = q ? Object.entries(B).filter(([, v]) => v[0].toLowerCase().includes(q)) : [];
      dd.style.cssText = `display:${hits.length ? "block" : "none"};left:${r.left}px;top:${r.bottom + 4}px;width:${Math.max(r.width, 260)}px`;
      dd.innerHTML = hits.map(([id, v]) => `<div><img src="${IMG}${id}.jpg"><span>${v[0]}<br><small>${rs(v[1])}</small></span>
        <button class="bd-sadd" data-id="${id}">Add</button></div>`).join("");
    });
    dd.addEventListener("click", (e) => { const b = e.target.closest(".bd-sadd"); if (b) pick(b.dataset.id); });
    document.addEventListener("click", (e) => { if (e.target !== si && !dd.contains(e.target)) dd.style.display = "none"; });
  }
  function pick(bid) { // hard copy / soft copy chooser
    const b = B[bid], m = document.createElement("div");
    m.className = "bd-modal";
    m.innerHTML = `<div><h3>${b[0]}</h3><p>Choose format</p><button class="bd-opt" data-f="h">📖 Hard copy · ${rs(b[1])}</button>
      <button class="bd-opt" data-f="s">💾 Soft copy (PDF) · ${rs(b[2])}</button><br><a href="#" class="bd-cancel">Cancel</a></div>`;
    document.body.appendChild(m);
    m.addEventListener("click", (e) => {
      const o = e.target.closest(".bd-opt");
      if (o) { BD.add(bid + "|" + o.dataset.f); toast("🛒 " + b[0] + (o.dataset.f === "s" ? " (Soft copy)" : " (Hard copy)") + " added"); m.remove(); }
      else if (e.target === m || e.target.closest(".bd-cancel")) { e.preventDefault(); m.remove(); }
    });
  }
  // ---- Demo payment gateway (simulation: no real money, card data never leaves the browser)
  const luhn = (n) => { let s = 0, d = false; for (let i = n.length - 1; i >= 0; i--) { let x = +n[i]; if (d) { x *= 2; if (x > 9) x -= 9; } s += x; d = !d; } return n.length >= 13 && s % 10 === 0; };
  function payModal(pm, ok) {
    const m = document.createElement("div"); m.className = "bd-modal";
    const fields = { upi: '<input id="pg1" placeholder="UPI ID (e.g. name@okaxis)">',
      card: '<input id="pg1" placeholder="Card number" maxlength="19"><input id="pg2" placeholder="MM/YY" maxlength="5" style="width:48%"> <input id="pg3" placeholder="CVV" maxlength="3" type="password" style="width:48%"><small>Test card: 4111 1111 1111 1111</small>',
      netbanking: '<select id="pg1"><option value="">Select your bank</option><option>SBI</option><option>HDFC Bank</option><option>ICICI Bank</option><option>Axis Bank</option><option>Punjab National Bank</option></select>' }[pm];
    m.innerHTML = `<div class="bd-gw"><h3>🔒 Secure Payment</h3><p>Pay <b>${rs(BD.total())}</b> to <b>Book Dekho</b></p>${fields}<button class="bd-pay-go">Pay ${rs(BD.total())}</button><br><a href="#" class="bd-cancel">Cancel</a><small class="bd-demo">Demo gateway · no real money is charged</small></div>`;
    document.body.appendChild(m);
    const g = (i) => (m.querySelector("#" + i) || {}).value || "";
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest(".bd-cancel")) { e.preventDefault(); return m.remove(); }
      if (!e.target.closest(".bd-pay-go")) return;
      let err = "";
      if (pm === "upi" && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(g("pg1").trim())) err = "Enter a valid UPI ID";
      if (pm === "card") {
        const n = g("pg1").replace(/\s/g, ""), ex = g("pg2").match(/^(0[1-9]|1[0-2])\/(\d\d)$/);
        if (!/^\d+$/.test(n) || !luhn(n)) err = "Invalid card number";
        else if (!ex || new Date(2000 + +ex[2], +ex[1], 0) < new Date()) err = "Card expired or invalid date";
        else if (!/^\d{3}$/.test(g("pg3"))) err = "Invalid CVV";
      }
      if (pm === "netbanking" && !g("pg1")) err = "Select a bank";
      if (err) return toast("⚠️ " + err);
      m.querySelector(".bd-gw").innerHTML = '<h3>Processing payment…</h3><div class="bd-spin"></div><p>Please do not refresh</p>';
      setTimeout(() => { m.remove(); ok(); }, 1800);
    });
  }
  function idFor(b) {
    let el = b, hops = 0;
    while (el && el !== document.body && hops++ < 5) { const im = el.querySelectorAll('img[src*="book-"]'); if (im.length === 1) return im[0].getAttribute("src").match(/book-\d+/)[0]; el = el.parentElement; }
    const m = location.pathname.match(/Book-(\d+)-page/i); return m ? "book-" + m[1] : null;
  }
  // every book card on every page gets an Add to cart button
  document.querySelectorAll("li.card").forEach((li) => {
    if (li.querySelector(".cartbtn")) return;
    const b = document.createElement("button"); b.className = "cartbtn bd-addbtn";
    b.innerHTML = '<i class="fa-solid fa-cart-shopping"></i> Add to cart'; li.appendChild(b);
  });
  // home page had no cart icon in the navbar
  const nav = document.querySelector(".navbar");
  if (nav && !document.querySelector(".cart")) { const a = document.createElement("a"); a.className = "cart bd-navcart"; a.href = PG + "cart-item.html"; a.innerHTML = '<i class="fa-solid fa-cart-shopping"></i> <span>0</span>'; nav.appendChild(a); }
  // show both prices (hard + soft) once per book; no extra side price tag
  document.querySelectorAll(".cartbtn").forEach((b) => {
    const p = b.previousElementSibling; if (b.closest(".bd-ar") || (p && p.classList.contains("bd-prices"))) return;
    const id = idFor(b); if (!id || !B[id]) return;
    const d = document.createElement("div"); d.className = "bd-prices";
    d.innerHTML = `<span>📖 Hard copy <b>${rs(B[id][1])}</b></span><span>💾 Soft copy <b>${rs(B[id][2])}</b></span>`; b.parentNode.insertBefore(d, b);
  });
  // flash-sale tiles have no cart button: show the same two real prices under the title
  document.querySelectorAll(".sale .book").forEach((bk) => {
    const id = idFor(bk); if (!id || !B[id] || bk.querySelector(".bd-prices")) return;
    const d = document.createElement("div"); d.className = "bd-prices";
    d.innerHTML = `📖 <b>${rs(B[id][1])}</b> &nbsp;|&nbsp; 💾 <b>${rs(B[id][2])}</b>`; bk.appendChild(d);
  });
  // every book image opens its own book page (pages exist for 1-5 and 7-11)
  document.querySelectorAll('a[href$="book-detail.html"]').forEach((a) => {
    const im = a.querySelector('img[src*="book-"]'), m = im && im.getAttribute("src").match(/book-(\d+)\./);
    if (m && ![6, 12].includes(+m[1])) a.href = PG + "Book-" + m[1] + "-page.html";
  });
  sync();
})();
