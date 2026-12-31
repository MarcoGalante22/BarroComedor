/* Barro Comedor — home */
(function () {
  "use strict";

  /* decorative side leaves (subtle SVG, low opacity) */
  var leafSvg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='90' height='220' viewBox='0 0 90 220'>" +
    "<g fill='none' stroke='#DEC9B8' stroke-width='1.6'>" +
    "<path d='M45 10 C20 40 18 80 45 108 C72 80 70 40 45 10 Z'/>" +
    "<path d='M45 108 L45 205' />" +
    "<path d='M45 128 C30 134 24 146 24 160 M45 128 C60 134 66 146 66 160 M45 158 C34 163 29 172 29 184 M45 158 C56 163 61 172 61 184'/>" +
    "</g></svg>";
  document.documentElement.style.setProperty(
    "--leaf-bg",
    "url(\"data:image/svg+xml," + encodeURIComponent(leafSvg) + "\")"
  );

  /* header solid on scroll */
  var header = document.getElementById("site-header");
  function onScroll() {
    header.classList.toggle("is-solid", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* overlay menu */
  var burger = document.getElementById("burger");
  var overlay = document.getElementById("overlay-menu");
  var closeBtn = document.getElementById("overlay-close");
  function setMenu(open) {
    overlay.classList.toggle("is-open", open);
    overlay.setAttribute("aria-hidden", String(!open));
    burger.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-locked", open);
  }
  function openMenu() {
    setMenu(true);
    setTimeout(function () { closeBtn.focus(); }, 50);
  }
  function closeMenu() {
    if (!overlay.classList.contains("is-open")) return;
    setMenu(false);
    burger.focus();
  }
  burger.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });
  window.addEventListener("pageshow", function () { setMenu(false); });
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) setMenu(false);
  });

  /* reveal on scroll */
  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll("[data-reveal]").forEach(function (el) { io.observe(el); });

  /* image auto-discovery: tries numbered files, stops at the first gap */
  function discover(prefix, count, onFound) {
    var i = 1;
    (function next() {
      if (i > count) return;
      var src = prefix + "-" + i + ".jpg";
      var probe = new Image();
      probe.onload = function () { onFound(src); i++; next(); };
      probe.onerror = function () {};
      probe.src = src;
    })();
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* fotos del lugar: alimentan el hero y las dos fotos de "El lugar" */
  var heroSlider = document.getElementById("hero-slider");
  var slides = [], cur = 0, lugar = [];
  discover("assets/Lugar/lugar", 12, function (src) {
    lugar.push(src);
    if (!heroSlider) return;
    var isFirst = slides.length === 0;
    var d = document.createElement("div");
    d.className = isFirst && reduceMotion ? "slide is-active" : "slide";
    var img = document.createElement("img");
    img.src = src;
    img.alt = "";
    d.appendChild(img);
    heroSlider.appendChild(d);
    slides.push(d);
    if (isFirst && !reduceMotion) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          d.classList.add("is-active");
        });
      });
    }
  });

  if (!reduceMotion) {
    setInterval(function () {
      if (slides.length < 2) return;
      slides[cur].classList.remove("is-active");
      cur = (cur + 1) % slides.length;
      slides[cur].classList.add("is-active");
    }, 5200);

    /* cada marco arranca en una foto distinta y avanzan juntos, así nunca se repiten */
    var frames = Array.prototype.slice.call(document.querySelectorAll("[data-rot]"));
    var step = 0;
    setInterval(function () {
      if (lugar.length < 2) return;
      step++;
      frames.forEach(function (img) {
        var first = lugar.indexOf(img.getAttribute("data-rot"));
        if (first < 0) return;
        img.style.opacity = "0";
        setTimeout(function () {
          img.src = lugar[(first + step) % lugar.length];
          img.style.opacity = "1";
        }, 1100);
      });
    }, 6000);
  }

  /* food gallery */
  var gallery = document.getElementById("gallery-comida");
  if (gallery) {
    var SLOTS = 4;
    var queue = [];   // fotos que todavía no se están mostrando
    var slot = 0;
    discover("assets/Comida/comida", 12, function (src) {
      if (gallery.children.length >= SLOTS) { queue.push(src); return; }
      var item = document.createElement("div");
      item.className = "g-item";
      var img = document.createElement("img");
      img.src = src;
      img.alt = "Plato de Barro Comedor";
      img.loading = "lazy";
      item.appendChild(img);
      gallery.appendChild(item);
    });

    if (!reduceMotion) {
      // rota las fotos que no están a la vista, sin repetir
      setInterval(function () {
        if (!queue.length) return;
        var im = gallery.querySelectorAll(".g-item img")[slot];
        slot = (slot + 1) % SLOTS;
        var next = queue.shift();
        queue.push(im.getAttribute("src"));
        im.style.opacity = "0";
        setTimeout(function () {
          im.src = next;
          im.style.opacity = "1";
        }, 1600);
      }, 4200);
    }
  }

  document.getElementById("year").textContent = new Date().getFullYear();
})();
