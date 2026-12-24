/* Barro Comedor — menu (Google Sheets driven) */
(function () {
  "use strict";

// 1. Reemplazá SHEET_BASE, URL_OPCIONES y URL_MENU al inicio de menu.js:
  var SHEET_ID = "1LYA7rcvZS2gmGEtShluwEh4236Phnnwz-90O4X6YhQ0";
  var HOJA_OPCIONES = "Opciones";
  var HOJA_MENU = "Menú";
  var WHATSAPP = "5491177352940";
  var PRECIO_FIJO = 26000;

  /* ---------- helpers ---------- */ 
  function normKey(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }
  
  var SMALL_WORDS = { de: 1, del: 1, la: 1, el: 1, los: 1, las: 1, y: 1, en: 1, con: 1, al: 1, un: 1, una: 1, e: 1, o: 1 };
  function toTitle(s) {
    var words = String(s || "").trim().toLowerCase().replace(/\s+/g, " ").split(" ");
    return words.map(function (w, i) {
      if (i > 0 && SMALL_WORDS[w]) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(" ");
  }
  function parsePrice(s) {
    var n = parseInt(String(s || "").replace(/[^\d]/g, ""), 10);
    return isNaN(n) ? 0 : n;
  }
  function fmt(n) {
    return "$" + Number(n).toLocaleString("es-AR");
  }
  function parseCSV(text) {
    var rows = [], row = [], field = "", inQ = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQ = false;
        } else field += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); if (row.length > 1 || row[0] !== "") rows.push(row); }
    return rows;
  }
  function rowsToObjects(rows) {
    if (!rows.length) return [];
    var head = rows[0].map(normKey);
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, i) { o[h] = (r[i] || "").trim(); });
      return o;
    });
  }

  /* ---------- menu type resolution ---------- */
  var params = new URLSearchParams(location.search);
  var now = new Date();
  var day = now.getDay();            // 0 dom .. 6 sáb
  var hour = now.getHours();
  var isWeekNoon = day >= 1 && day <= 5 && hour >= 12 && hour < 16;

  
  var pedidoForced = params.get("pedido") === "1";
  var type = (params.get("menu") || "auto").toLowerCase();
  if (type === "auto") type = isWeekNoon ? "elegir" : "normal";
  if (pedidoForced && type === "elegir") type = "normal";
  
  //var canOrder = (type === "normal") && ((hour >= 20 && hour < 23) || pedidoForced);
  var canOrder = (type === "normal") && pedidoForced;

  var SUBS = {
    normal: "Cocina de horno de barro y leña · Caseros",
    elegir: "Menús disponibles de lunes a viernes al mediodía",
    ejecutivo: "Menú ejecutivo · días de semana al mediodía",
    corporativo: "Menú corporativo · días de semana al mediodía"
  };

  /* ---------- state ---------- */
  var opciones = [];       // {key, nombre, desc, cat, catKey, precio}
  var porTipo = {};        // tipoKey -> [nameKey]
  var cart = {};           // key -> qty
  var currentType = type === "elegir" ? "ejecutivo" : type;
  var activeCat = null;

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- overlay menu ---------- */
  var burger = $("burger"), overlay = $("overlay-menu"), closeBtn = $("overlay-close");
  function setMenu(open) {
    overlay.classList.toggle("is-open", open);
    overlay.setAttribute("aria-hidden", String(!open));
    burger.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-locked", open);
  }
  burger.addEventListener("click", function () { setMenu(true); });
  closeBtn.addEventListener("click", function () { setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  overlay.addEventListener("click", function (e) { if (e.target === overlay) setMenu(false); });

  /* ---------- data ---------- */
  function gvizBase() {
    return "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(SHEET_ID) + "/gviz/tq?headers=1&";
  }

  function leerJsonp(hoja) {
    return new Promise(function (resolve, reject) {
      var cb = "gvizCb_" + Date.now() + "_" + Math.floor(Math.random() * 1e5);
      var s = document.createElement("script");
      var listo = false;
      function limpiar() {
        clearTimeout(timer);
        if (s.parentNode) s.parentNode.removeChild(s);
        window[cb] = function () {};
      }
      function fallar() {
        if (listo) return;
        listo = true;
        limpiar();
        reject(new Error("sin datos en " + hoja));
      }
      var timer = setTimeout(fallar, 7000);
      window[cb] = function (r) {
        if (listo) return;
        listo = true;
        limpiar();
        if (!r || r.status === "error") return reject(new Error("error gviz"));
        var headers = (r.table.cols || []).map(function (c) {
          return c && c.label ? String(c.label) : "";
        });
        var rows = (r.table.rows || []).map(function (f) {
          return (f.c || []).map(function (c) {
            if (!c) return "";
            if (typeof c.v === "number") return String(c.v);
            return String(c.v != null ? c.v : (c.f != null ? c.f : ""));
          });
        });
        resolve([headers].concat(rows));
      };
      s.onerror = fallar;
      s.onload = function () { setTimeout(fallar, 0); };
      s.src = gvizBase() + "tqx=responseHandler:" + cb + "&sheet=" + encodeURIComponent(hoja) + "&_=" + Date.now();
      document.head.appendChild(s);
    });
  }

  function leerCsv(hoja) {
    return fetch(gvizBase() + "tqx=out:csv&sheet=" + encodeURIComponent(hoja), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.text();
      })
      .then(function (t) {
        if (t.trim().charAt(0) === "<") throw new Error("sin acceso");
        return parseCSV(t);
      });
  }

  function fetchHoja(hoja) {
    return leerJsonp(hoja).catch(function () { return leerCsv(hoja); });
  }

  function load() {
    $("menu-loading").hidden = false;
    $("menu-error").hidden = true;
    $("menu-content").hidden = true;

    Promise.all([fetchHoja(HOJA_OPCIONES), fetchHoja(HOJA_MENU)]).then(function (res) {
      var optRows = rowsToObjects(res[0]);
      var mapRows = rowsToObjects(res[1]);

      opciones = optRows
        .filter(function (o) { return o["nombre"]; })
        .map(function (o) {
          return {
            key: normKey(o["nombre"]),
            nombre: toTitle(o["nombre"]),
            desc: (o["descripcion"] || "").trim(),
            cat: toTitle(o["categoria"] || "Otros"),
            catKey: normKey(o["categoria"] || "otros"),
            precio: parsePrice(o["precio"])
          };
        });

      porTipo = { ejecutivo: [], corporativo: [], normal: [] };
      mapRows.forEach(function (m) {
        var t = normKey(m["tipo de menu"] || "");
        var n = normKey(m["nombre"] || "");
        if (!n) return;
        if (!porTipo[t]) porTipo[t] = [];
        porTipo[t].push(n);
      });

      $("menu-loading").hidden = true;
      $("menu-content").hidden = false;
      render();
    }).catch(function (err) {
      console.error("Error cargando Google Sheets:", err);
      $("menu-loading").hidden = true;
      $("menu-error").hidden = false;
    });
  }
  $("retry-btn").addEventListener("click", load);
  
  /* ---------- render ---------- */
  function itemsFor(t) {
    var keys = porTipo[t] || [];
    var set = {};
    keys.forEach(function (k) { set[k] = true; });
    return opciones.filter(function (o) { return set[o.key]; });
  }

  function catsOf(items) {
    var seen = {}, out = [];
    items.forEach(function (o) {
      if (!seen[o.catKey]) { seen[o.catKey] = true; out.push({ key: o.catKey, label: o.cat }); }
    });
    return out;
  }

  function render() {
    var t = currentType;
    $("menu-sub").textContent = SUBS[type] || SUBS.normal;

    // chips (solo cuando toca elegir entre ejecutivo/corporativo)
    var switchEl = $("menus-switch");
    if (type === "elegir") {
      switchEl.hidden = false;
      switchEl.querySelectorAll(".chip").forEach(function (c) {
        c.classList.toggle("is-active", c.dataset.menu === t);
        c.onclick = function () { currentType = c.dataset.menu; render(); };
      });
    } else switchEl.hidden = true;

    // precio fijo
    var fp = $("fixed-price");
    if (t === "ejecutivo" || t === "corporativo") {
      fp.hidden = false;
      fp.className = "fixed-price";
      fp.innerHTML =
        '<p class="fp-label">Precio fijo · por persona</p>' +
        '<p class="fp-price">' + fmt(PRECIO_FIJO) + '</p>' +
        '<p class="fp-includes">Incluye plato principal a elección, guarnición, bebida y postre o café.</p>';
    } else fp.hidden = true;

    var items = itemsFor(t);
    var cats = catsOf(items);

    // barra de categorías
    var bar = $("cat-bar");
    bar.innerHTML = "";
    if (cats.length > 1) {
      cats.forEach(function (c) {
        var b = document.createElement("button");
        b.textContent = c.label;
        b.dataset.cat = c.key;
        b.addEventListener("click", function () {
          var sec = $("cat-" + c.key);
          if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        bar.appendChild(b);
      });
    }

    // lista
    var list = $("menu-list");
    list.innerHTML = "";
    var showPrices = t === "normal";
    cats.forEach(function (c) {
      var sec = document.createElement("section");
      sec.className = "menu-cat";
      sec.id = "cat-" + c.key;
      var h = document.createElement("h3");
      h.textContent = c.label;
      sec.appendChild(h);
      var dishItems = items.filter(function (o) { return o.catKey === c.key; });
      if (!dishItems.length) {
        var em = document.createElement("p");
        em.className = "empty-cat";
        em.textContent = "Próximamente.";
        sec.appendChild(em);
      }
      dishItems.forEach(function (o) { sec.appendChild(dishRow(o, showPrices)); });
      list.appendChild(sec);
    });

    if (!items.length) {
      var p = document.createElement("p");
      p.className = "empty-cat";
      p.textContent = "Todavía no hay opciones cargadas en este menú.";
      list.appendChild(p);
    }

    // nota de pedidos
    var note = $("menu-note");
    if (t === "normal" && !canOrder) {
      note.hidden = false;
      note.textContent = pedidoForced
        ? "Los pedidos con envío se toman de 20 a 23 hs."
        : "Los pedidos con envío se toman de 20 a 23 hs. Fuera de ese horario, el menú es solo para consultar o reservar.";
    } else note.hidden = true;

    updateCartBar();
    highlightCat();
  }

  function dishRow(o, showPrices) {
    var row = document.createElement("article");
    row.className = "dish";

    var name = document.createElement("h4");
    name.className = "dish-name";
    name.textContent = o.nombre;
    row.appendChild(name);

    if (o.desc) {
      var d = document.createElement("p");
      d.className = "dish-desc";
      d.textContent = o.desc;
      row.appendChild(d);
    }
    
    if (showPrices || (canOrder && currentType === "normal")) {
      var actions = document.createElement("div");
      actions.className = "dish-actions";

      if (showPrices) {
        var p = document.createElement("span");
        p.className = "dish-price";
        p.textContent = fmt(o.precio);
        actions.appendChild(p);
      }

      if (canOrder && currentType === "normal") {
        var qty = document.createElement("div");
        qty.className = "dish-qty";
        var minus = document.createElement("button");
        minus.textContent = "−";
        minus.setAttribute("aria-label", "Quitar uno de " + o.nombre);
        var span = document.createElement("span");
        span.textContent = String(cart[o.key] || 0);
        var plus = document.createElement("button");
        plus.textContent = "+";
        plus.setAttribute("aria-label", "Agregar uno de " + o.nombre);
        plus.addEventListener("click", function () {
          cart[o.key] = (cart[o.key] || 0) + 1;
          updateCartBar();
          span.textContent = String(cart[o.key]);
        });
        minus.addEventListener("click", function () {
          if (!cart[o.key]) return;
          cart[o.key]--;
          if (cart[o.key] <= 0) delete cart[o.key];
          updateCartBar();
          span.textContent = String(cart[o.key] || 0);
        });
        qty.appendChild(minus); qty.appendChild(span); qty.appendChild(plus);
        actions.appendChild(qty);
      }

      row.appendChild(actions);
    }

    return row;
  }

  /* ---------- cart ---------- */
  function cartItems() {
    return Object.keys(cart).map(function (k) {
      var o = opciones.find(function (x) { return x.key === k; });
      return o ? { item: o, qty: cart[k] } : null;
    }).filter(Boolean);
  }
  function cartTotal() {
    return cartItems().reduce(function (s, c) { return s + c.item.precio * c.qty; }, 0);
  }
  function cartCount() {
    return cartItems().reduce(function (s, c) { return s + c.qty; }, 0);
  }
  function updateCartBar() {
    var bar = $("cart-bar");
    var n = cartCount();
    if (canOrder && currentType === "normal" && n > 0) {
      bar.hidden = false;
      $("cart-total").textContent = "Total: " + fmt(cartTotal());
      $("cart-count").textContent = n + (n === 1 ? " producto" : " productos");
    } else bar.hidden = true;
  }

  /* scrollspy for category bar */
  function highlightCat() {
    var secs = Array.prototype.slice.call(document.querySelectorAll(".menu-cat"));
    if (!secs.length) return;
    var mid = window.scrollY + 140;
    var current = secs[0].id;
    secs.forEach(function (s) { if (s.offsetTop <= mid) current = s.id; });
    document.querySelectorAll("#cat-bar button").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.cat && current === "cat-" + b.dataset.cat);
    });
  }
  window.addEventListener("scroll", highlightCat, { passive: true });

  /* ---------- order modal ---------- */
  var modal = $("order-modal");
  function openModal() {
    var items = cartItems();
    if (!items.length) return;
    var ul = $("order-summary");
    ul.innerHTML = "";
    items.forEach(function (c) {
      var li = document.createElement("li");
      var l = document.createElement("span");
      l.textContent = c.qty + "× " + c.item.nombre;
      var r = document.createElement("span");
      r.textContent = fmt(c.item.precio * c.qty);
      li.appendChild(l); li.appendChild(r);
      ul.appendChild(li);
    });
    var tot = document.createElement("li");
    tot.className = "sum-total";
    tot.innerHTML = "<span>Total</span><span>" + fmt(cartTotal()) + "</span>";
    ul.appendChild(tot);
    modal.classList.add("is-open");
    document.body.classList.add("menu-locked");
  }
  function closeModal() {
    modal.classList.remove("is-open");
    document.body.classList.remove("menu-locked");
  }
  $("cart-order-btn").addEventListener("click", openModal);
  $("modal-close").addEventListener("click", closeModal);
  $("modal-cancel").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  $("modal-send").addEventListener("click", function () {
    var nombre = $("f-nombre").value.trim();
    var dir = $("f-direccion").value.trim();
    var acl = $("f-aclaracion").value.trim();
    var ok = true;
    $("f-nombre").classList.toggle("field-error", !nombre);
    $("err-nombre").style.display = nombre ? "none" : "block";
    $("f-direccion").classList.toggle("field-error", !dir);
    $("err-direccion").style.display = dir ? "none" : "block";
    ok = !!(nombre && dir);
    if (!ok) return;

    var lines = ["Hola Barro Comedor, quiero hacer un pedido:", ""];
    cartItems().forEach(function (c) {
      lines.push(c.qty + "x " + c.item.nombre);
    });
    lines.push("", "Nombre: " + nombre);
    lines.push("Dirección: " + dir);
    if (acl) lines.push("Aclaraciones: " + acl);
    // El mensaje no lleva precios (el total lo ve el usuario al armar el pedido)
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
  });

  load();
})();
