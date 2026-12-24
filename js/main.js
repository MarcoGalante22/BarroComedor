/* Barro Comedor — home */
(function () {
  "use strict";

  /* decorative side leaves (subtle SVG, low opacity) */
  var leafSvg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='90' height='220' viewBox='0 0 90 220'>" +
    "<g fill='none' stroke='%23DEC9B8' stroke-width='1.6'>" +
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
  burger.addEventListener("click", function () { setMenu(true); });
  closeBtn.addEventListener("click", function () { setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });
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

  /* hero crossfade slider */
  var heroSlider = document.getElementById("hero-slider");
  if (heroSlider) {
    var heroSrcs = ["assets/Lugar/lugar-2.jpg", "assets/Lugar/lugar-3.jpg"];
    var slides = [];
    heroSrcs.forEach(function (src) {
      var d = document.createElement("div");
      d.className = "slide";
      var img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.onerror = function () { d.remove(); };
      d.appendChild(img);
      heroSlider.appendChild(d);
      slides.push(d);
    });
    var cur = 0, started = false;
    function startRot() {
      if (started || !slides.length) return;
      started = true;
      slides[0].classList.add("is-active");
      if (slides.length > 1) {
        setInterval(function () {
          slides[cur].classList.remove("is-active");
          cur = (cur + 1) % slides.length;
          slides[cur].classList.add("is-active");
        }, 5200);
      }
    }
    Promise.all(heroSrcs.map(function (s) {
      return new Promise(function (res) {
        var im = new Image();
        im.onload = res; im.onerror = res; im.src = s;
      });
    })).then(startRot);
    if (!slides.length) startRot();
  }

  /* rotating "stack" images in El Lugar */
  document.querySelectorAll("[data-rot]").forEach(function (img) {
    var base = img.getAttribute("data-rot");       // e.g. assets/Lugar/lugar-2.jpg
    var m = base.match(/^(.*)-(\d+)\.jpg$/);
    if (!m) return;
    var sibling = m[1] + "-" + (parseInt(m[2], 10) + 1) + ".jpg"; // hermana numerada (lugar-2 <-> lugar-3)
    var list = [base], idx = 0;
    var probe = new Image();
    probe.onload = function () { list.push(sibling); start(); };
    probe.onerror = start;
    probe.src = sibling;
    function start() {
      if (list.length < 2) return;
      setInterval(function () {
        img.style.opacity = "0";
        setTimeout(function () {
          idx = (idx + 1) % list.length;
          img.src = list[idx];
          img.style.transition = "opacity 1.2s ease";
          img.style.opacity = "1";
        }, 1100);
      }, 6000);
    }
    img.style.transition = "opacity 1.1s ease";
  });

  /* food gallery */
  var gallery = document.getElementById("gallery-comida");
  if (gallery) {
    var pool = [];
    discover("assets/Comida/comida", 12, function (src) {
      var item = document.createElement("div");
      item.className = "g-item";
      var img = document.createElement("img");
      img.src = src;
      img.alt = "Plato de Barro Comedor";
      img.loading = "lazy";
      img.style.transition = "opacity 1.1s ease";
      item.appendChild(img);
      gallery.appendChild(item);
      pool.push(src);
      if (pool.length === 4) {
        // gentle crossfade rotation among the loaded food images
        setInterval(function () {
          var imgs = gallery.querySelectorAll(".g-item img");
          if (!imgs.length) return;
          var im = imgs[Math.floor(Math.random() * imgs.length)];
          var next = pool[Math.floor(Math.random() * pool.length)];
          if (im.getAttribute("src") === next) return;
          im.style.opacity = "0";
          setTimeout(function () {
            im.src = next;
            im.style.opacity = "1";
          }, 1050);
        }, 4200);
      }
    });
  }

  document.getElementById("year").textContent = new Date().getFullYear();
})();
