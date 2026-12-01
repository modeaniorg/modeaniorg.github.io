/* Modé Ani — measurement + consent (tracking.js). Loaded on every page.
   - Nothing is measured until the visitor accepts (localStorage "modeani-consent" = "granted").
     The banner asks once; "No, gracias" keeps everything off. This is for all visitors (EU/UK included).
   - Meta Pixel 1546042517331811 loads only after "granted" (same base code Meta publishes: fbevents.js + init + PageView).
   - Events go to Meta (fbq) AND to GA4 (gtag, already on the page as G-X4LJ0YL733), with the same names.
   - Exposed as window.ModeAniTrack(name, params, kind) — kind "custom" for custom events (CardDownload).
     Standard events: PageView, ViewContent, Lead. Testimonial is wired but NOT called anywhere yet:
     the testimonial form has no backend, so it must not count as a real testimonial.
*/
(function () {
  var PIXEL_ID = "1546042517331811", KEY = "modeani-consent";
  var lang = ((document.documentElement.getAttribute("lang") || "es") + "").slice(0, 2).toLowerCase();
  function consent() { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
  function setConsent(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var loaded = false;

  function loadPixel() {
    if (loaded) return; loaded = true;
    /* Meta Pixel base code (standard), executed only after consent */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }

  function gaEvent(name, params) {
    try { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); } catch (e) {}
  }

  /* kind: "standard" (fbq track) or "custom" (fbq trackCustom). GA4 gets a snake_case mirror. */
  var GA_NAME = { ViewContent: "view_card", Lead: "generate_lead", CardDownload: "card_download", Testimonial: "testimonial" };
  window.ModeAniTrack = function (name, params, kind) {
    if (consent() !== "granted") return;
    try {
      params = params || {}; params.lang = params.lang || lang;
      if (window.fbq && loaded) window.fbq(kind === "custom" ? "trackCustom" : "track", name, params);
      gaEvent(GA_NAME[name] || name.replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase(), params);
    } catch (e) {}
  };

  /* ---------- consent banner ---------- */
  var T = {
    es: { text: "Medimos si esta web sirve (Meta y Google). ¿Aceptás esas cookies?", yes: "Aceptar", no: "No, gracias" },
    en: { text: "We measure whether this site helps (Meta and Google). Do you accept those cookies?", yes: "Accept", no: "No, thanks" }
  };
  function showBanner() {
    var L = T[lang] ? lang : "en", t = T[L], dark = L !== "es";
    var css = document.createElement("style");
    css.textContent = ".ma-cons{position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:999;" +
      "max-width:560px;margin:0 auto;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:14px;" +
      "font:15px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);" +
      (dark ? "background:#1b1440;color:#fff1c2;border:1px solid #a8762a;" : "background:#fffaf1;color:#2b2236;border:1px solid #e6d9bf;") + "}" +
      ".ma-cons p{margin:0;flex:1 1 260px}" +
      ".ma-cons button{font:inherit;font-weight:600;border-radius:999px;padding:8px 16px;cursor:pointer;border:0}" +
      ".ma-cons .ma-y{background:" + (dark ? "#e8b65a;color:#1b1440" : "#1b1440;color:#fffaf1") + "}" +
      ".ma-cons .ma-n{background:transparent;color:inherit;border:1px solid currentColor!important}";
    document.head.appendChild(css);
    var box = document.createElement("div"); box.className = "ma-cons"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Cookies");
    box.innerHTML = '<p></p><button type="button" class="ma-n"></button><button type="button" class="ma-y"></button>';
    box.querySelector("p").textContent = t.text;
    box.querySelector(".ma-n").textContent = t.no;
    box.querySelector(".ma-y").textContent = t.yes;
    box.querySelector(".ma-y").addEventListener("click", function () { setConsent("granted"); box.remove(); loadPixel(); });
    box.querySelector(".ma-n").addEventListener("click", function () { setConsent("denied"); box.remove(); });
    document.body.appendChild(box);
  }

  /* ---------- automatic events ---------- */
  function wire() {
    /* ViewContent: the printable-card section, once per page view */
    var card = document.querySelector("section.print");
    if (card && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0] && es[0].isIntersecting) { io.disconnect(); window.ModeAniTrack("ViewContent", { content_name: "Tarjeta Modé Ani", content_category: "printable_card" }); }
      }, { threshold: 0.5 });
      io.observe(card);
    }
    /* CardDownload (custom): any click on a card file (PDF/JPG), page or popup */
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href*="assets/cards/"]');
      if (!a) return;
      window.ModeAniTrack("CardDownload", { content_name: (a.getAttribute("href") || "").split("/").pop(), file: a.id || "" }, "custom");
    }, true);
  }

  var c = consent();
  if (c === "granted") loadPixel();
  if (c !== "granted" && c !== "denied") {
    /* after load: the site has set its language by then (the banner speaks the visitor's language) */
    if (document.readyState === "complete") setTimeout(showBanner, 0); else window.addEventListener("load", function () { setTimeout(showBanner, 0); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
})();
