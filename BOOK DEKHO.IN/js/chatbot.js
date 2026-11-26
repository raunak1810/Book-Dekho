// Book Dekho Assistant v2: rule-based, bilingual (English / हिंदी), cart-aware
(function () {
  const BD = window.BD, P = BD.PG, rs = BD.rs;
  const named = Object.keys(BD.B);
  let lang = "en";
  const T = {
    en: {
      title: "Book Dekho Assistant", ph: "Type or speak...",
      hello: "Hello! 📚 I'm the Book Dekho Assistant. I can recommend books, manage your cart, apply coupons and more.",
      rec: "My pick for you:", cheap: "Our cheapest books:", best: "Top rated books (⭐ 4.7):", all: "Our books:",
      offer: "<b>Special 50% OFF</b> is running now! 🎉 Coupons: <b>BOOK10</b> (10% off), <b>FIRST5</b> (₹5 off), <b>READ20</b> (20% off above ₹100). Free shipping above ₹100.",
      cartEmpty: `Your cart is empty. Say "add Harry Potter" to start!`, cartHdr: "🛒 Your cart:", total: "Total",
      added: (n) => `Added <b>${n}</b> to your cart ✅`, cleared: "Cart cleared 🗑️",
      go: `<a href="${P}cart-item.html">Open cart</a> · <a href="${P}checkout.html">Checkout</a>`,
      login: `<a href="${P}login.html">Log in</a> or <a href="${P}registration.html">Register</a>.`,
      help: `Contact us on the <a href="${P}contact.html">Contact page</a>, or see <a href="${P}service.html">Services</a>.`,
      filter: `Use the <a href="${P}book-filter.html">Book Filter</a> page to search by genre and price.`,
      bye: "You're welcome! Happy reading 📖", none: `Sorry, I didn't get that 😅 Try a book name, "recommend", "offers", "my cart" or "add Percy Jackson".`,
      chips: ["Recommend a book", "Offers", "My cart", "Cheapest", "Help"], add: "+ Add",
    },
    hi: {
      title: "बुक देखो असिस्टेंट", ph: "लिखें या बोलें...",
      hello: "नमस्ते! 📚 मैं बुक देखो असिस्टेंट हूँ। मैं किताब सुझा सकता हूँ, कार्ट संभाल सकता हूँ और कूपन लगा सकता हूँ।",
      rec: "आपके लिए मेरी पसंद:", cheap: "हमारी सबसे सस्ती किताबें:", best: "सबसे ज़्यादा रेटिंग वाली (⭐ 4.7):", all: "हमारी किताबें:",
      offer: "अभी <b>50% की छूट</b> चल रही है! 🎉 कूपन: <b>BOOK10</b> (10%), <b>FIRST5</b> (₹5 off), <b>READ20</b> (₹100 से ऊपर 20%)। ₹100 से ऊपर शिपिंग फ्री।",
      cartEmpty: `आपका कार्ट खाली है। शुरू करने के लिए "add Harry Potter" बोलें!`, cartHdr: "🛒 आपका कार्ट:", total: "कुल",
      added: (n) => `<b>${n}</b> कार्ट में जोड़ दी ✅`, cleared: "कार्ट खाली कर दिया 🗑️",
      go: `<a href="${P}cart-item.html">कार्ट खोलें</a> · <a href="${P}checkout.html">चेकआउट</a>`,
      login: `<a href="${P}login.html">लॉगिन</a> या <a href="${P}registration.html">रजिस्टर</a> करें।`,
      help: `<a href="${P}contact.html">Contact पेज</a> पर संपर्क करें, या <a href="${P}service.html">Services</a> देखें।`,
      filter: `<a href="${P}book-filter.html">Book Filter</a> पेज पर genre और price से खोजें।`,
      bye: "आपका स्वागत है! खुश पढ़ाई 📖", none: `माफ़ कीजिए, समझ नहीं आया 😅 किताब का नाम, "सुझाव", "ऑफर", "मेरा कार्ट" या "add Percy Jackson" बोलें।`,
      chips: ["किताब सुझाओ", "ऑफर", "मेरा कार्ट", "सबसे सस्ती", "मदद"], add: "+ जोड़ें",
    },
  };
  const box = document.createElement("div");
  box.className = "bd-chat";
  box.innerHTML = `<button class="bd-fab" aria-label="Chat"><i class="fa-solid fa-robot"></i></button>
    <div class="bd-win"><div class="bd-head"><span class="bd-t"></span><span><button class="bd-lang">हि</button><button class="bd-x">&times;</button></span></div>
    <div class="bd-msgs"></div><div class="bd-chips"></div>
    <div class="bd-in"><input type="text"><button class="bd-mic"><i class="fa-solid fa-microphone"></i></button><button class="bd-send"><i class="fa-solid fa-paper-plane"></i></button></div></div>`;
  document.body.appendChild(box);
  const $ = (s) => box.querySelector(s), msgs = $(".bd-msgs"), input = $(".bd-in input"), chips = $(".bd-chips");
  const add = (h, w) => { const d = document.createElement("div"); d.className = "bd-m " + w; d.innerHTML = h; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; };
  const card = (id) => `<div class="bd-card"><img src="${BD.IMG}${id}.jpg"><span><b>${BD.B[id][0]}</b><br>📖 ${rs(BD.B[id][1])} · 💾 ${rs(BD.B[id][2])}</span>
    <button class="bd-cadd" data-id="${id}|h">Hard</button><button class="bd-cadd" data-id="${id}|s">Soft</button></div>`;
  const ui = () => { $(".bd-t").innerHTML = '<i class="fa-solid fa-robot"></i> ' + T[lang].title; input.placeholder = T[lang].ph;
    $(".bd-lang").textContent = lang === "en" ? "हि" : "EN"; chips.innerHTML = T[lang].chips.map((c) => `<button>${c}</button>`).join(""); };

  function reply(q) {
    if (/[\u0900-\u097F]/.test(q)) { lang = "hi"; ui(); }
    const L = T[lang], t = q.toLowerCase(), has = (...w) => w.some((x) => t.includes(x));
    const sw = /soft|ebook|e-book|pdf|digital|सॉफ्ट/.test(t) ? "|s" : "|h";
    const byName = named.find((id) => { const n = BD.B[id][0].toLowerCase(); return t.includes(n) || n.split(" ").some((w) => w.length > 4 && t.includes(w)); });
    if (has("clear", "empty cart", "खाली कर")) { BD.clear(); return L.cleared; }
    if (/\badd\b/.test(t) || has("जोड़", "डालो")) { if (byName) { BD.add(byName + sw); return L.added(BD.B[byName][0] + (sw === "|s" ? " (Soft copy)" : " (Hard copy)")) + "<br>" + L.go; } }
    if (has("my cart", "show cart", "cart", "कार्ट", "total", "bill")) {
      const its = BD.items();
      if (!its.length) return L.cartEmpty;
      return L.cartHdr + "<br>" + its.map((i) => `${i.n} × ${i.q} = ${rs(i.p * i.q)}`).join("<br>") + `<br><b>${L.total}: ${rs(BD.total())}</b><br>` + L.go;
    }
    if (has("coupon", "कूपन", "offer", "discount", "sale", "ऑफर", "छूट", "chhut")) return L.offer;
    if (has("hello", "hi", "hey", "namaste", "नमस्ते", "हेलो")) return L.hello;
    if (has("recommend", "suggest", "sujhao", "सुझाव", "सुझा", "which book", "kitab", "किताब सुझ")) return L.rec + card(named[Math.floor(Math.random() * named.length)]);
    if (has("cheap", "sasta", "सस्त", "price", "कीमत", "kimat")) return L.cheap + [...named].sort((a, b) => BD.B[a][1] - BD.B[b][1]).slice(0, 3).map(card).join("");
    if (has("best", "rating", "rated", "top", "रेटिंग")) return L.best + named.slice(3, 6).map(card).join("");
    if (has("checkout", "order", "buy", "pay", "ऑर्डर", "खरीद")) return L.go;
    if (has("login", "sign in", "register", "signup", "लॉगिन", "account")) return L.login;
    if (has("contact", "help", "support", "मदद", "madad", "sampark")) return L.help;
    if (has("filter", "genre", "search", "adventure")) return L.filter;
    if (has("all books", "list", "sab", "सभी", "books")) return L.all + named.map(card).join("");
    if (byName) return card(byName);
    if (has("thank", "shukriya", "धन्यवाद", "शुक्रिया")) return L.bye;
    return L.none;
  }
  function ask(q) {
    q = q.trim(); if (!q) return;
    add(q.replace(/</g, "&lt;"), "me"); input.value = "";
    add('<span class="bd-dots"><i></i><i></i><i></i></span>', "bot"); const ty = msgs.lastChild;
    setTimeout(() => { ty.remove(); add(reply(q), "bot"); }, 500);
  }
  // chips map to English intents so they work in both languages
  const chipQ = [["recommend"], ["offers"], ["my cart"], ["cheap"], ["help"]];
  chips.addEventListener("click", (e) => { const i = [...chips.children].indexOf(e.target); if (i >= 0) { const keep = lang; add(e.target.textContent, "me"); add(reply(chipQ[i][0]), "bot"); lang = keep; } });
  msgs.addEventListener("click", (e) => { const b = e.target.closest(".bd-cadd"); if (b) { BD.add(b.dataset.id); BD.toast("🛒 " + BD.B[b.dataset.id.split("|")[0]][0] + (b.dataset.id.endsWith("s") ? " (Soft)" : " (Hard)")); } });
  $(".bd-fab").onclick = () => { box.classList.toggle("open"); if (!msgs.children.length) add(T[lang].hello, "bot"); };
  $(".bd-x").onclick = () => box.classList.remove("open");
  $(".bd-lang").onclick = () => { lang = lang === "en" ? "hi" : "en"; ui(); add(T[lang].hello, "bot"); };
  $(".bd-send").onclick = () => ask(input.value);
  input.addEventListener("keydown", (e) => e.key === "Enter" && ask(input.value));
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) { const r = new SR(); $(".bd-mic").onclick = () => { r.lang = lang === "hi" ? "hi-IN" : "en-IN"; r.start(); }; r.onresult = (e) => ask(e.results[0][0].transcript); }
  else $(".bd-mic").style.display = "none";
  ui();
})();
