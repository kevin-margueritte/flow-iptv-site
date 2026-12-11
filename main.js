/* Flow IPTV — comportement de la page d'accueil. Aucun appel réseau tiers, aucune mesure. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var DICT = window.FLOW_I18N || {};
  // Captures disponibles par langue (les autres langues utilisent les captures anglaises).
  var SHOT_LOCALES = { fr: "fr", en: "en", de: "de", es: "es", it: "it", pt: "pt" };
  // Vidéos disponibles (assets/video/flow-xx.mp4).
  var VIDEO_LOCALES = ["fr", "en", "es", "de", "it", "pt"];
  var HTML_LANG = { en: "en", fr: "fr", de: "de", es: "es", it: "it", pt: "pt-BR" };

  // Textes anglais d'origine, lus dans la page, pour pouvoir revenir à l'anglais sans recharger.
  var EN = { text: {}, attr: {} };
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    EN.text[el.getAttribute("data-i18n")] = el.innerHTML;
  });
  document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
    el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
      var p = pair.split(":"); EN.attr[p[1]] = el.getAttribute(p[0]);
    });
  });

  function t(lang, key, fallback) {
    var d = DICT[lang];
    return d && d[key] != null ? d[key] : fallback;
  }

  /* ---------- Images selon la langue ---------- */
  function fillShots(lang) {
    var loc = SHOT_LOCALES[lang] || "en";
    document.querySelectorAll("picture[data-shot]").forEach(function (pic) {
      if (pic.getAttribute("data-loc") === loc) return;
      var name = pic.getAttribute("data-shot");
      var widths = pic.getAttribute("data-w").split(",");
      var sizes = pic.getAttribute("data-sizes") || "100vw";
      var base = "assets/shots/" + loc + "/" + name + "-";
      var set = function (ext) { return widths.map(function (w) { return base + w + "." + ext + " " + w + "w"; }).join(", "); };
      var src = pic.querySelector("source") || document.createElement("source");
      src.type = "image/avif"; src.sizes = sizes; src.srcset = set("avif");
      var img = pic.querySelector("img");
      if (!src.parentNode) pic.insertBefore(src, img);
      img.sizes = sizes; img.srcset = set("webp"); img.src = base + widths[0] + ".webp";
      pic.setAttribute("data-loc", loc);
    });
  }

  function videoLocale(lang) { return VIDEO_LOCALES.indexOf(lang) >= 0 ? lang : "en"; }

  /* ---------- Application de la langue ---------- */
  function apply(lang) {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      el.innerHTML = lang === "en" ? EN.text[k] : t(lang, k, EN.text[k]);
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":");
        el.setAttribute(p[0], lang === "en" ? EN.attr[p[1]] : t(lang, p[1], EN.attr[p[1]]));
      });
    });
    doc.lang = HTML_LANG[lang] || "en";
    document.title = lang === "en" ? EN.text["meta.title"] : t(lang, "meta.title", EN.text["meta.title"]);
    var sel = document.getElementById("lang-select");
    if (sel) sel.value = lang;
    fillShots(lang);
    var poster = document.getElementById("film-poster");
    if (poster) poster.src = "assets/video/poster-" + videoLocale(lang) + ".webp";
    // Liens vers les pages légales : ancre française pour le français.
    document.querySelectorAll('a[href^="privacy.html"], a[href^="support.html"]').forEach(function (a) {
      a.setAttribute("href", a.getAttribute("href").split("#")[0] + (lang === "fr" ? "#francais" : ""));
    });
    window.FLOW_LANG = lang;
    doc.classList.remove("i18n-wait");
  }

  apply(window.FLOW_LANG || "en");

  var select = document.getElementById("lang-select");
  if (select) select.addEventListener("change", function () {
    var lang = select.value;
    try { localStorage.setItem("flow-lang", lang); } catch (e) {}
    try {
      var u = new URL(location.href);
      if (u.searchParams.has("lang")) { u.searchParams.set("lang", lang); history.replaceState(null, "", u); }
    } catch (e) {}
    apply(lang);
  });

  /* ---------- Barre de navigation ---------- */
  var nav = document.querySelector(".nav");
  var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Apparition au défilement ---------- */
  var reveals = document.querySelectorAll(".reveal");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("IntersectionObserver" in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Film (dialogue) ---------- */
  var dialog = document.getElementById("film-dialog");
  var video = document.getElementById("film-video");
  function openFilm() {
    var v = videoLocale(window.FLOW_LANG);
    var src = "assets/video/flow-" + v + ".mp4";
    if (video.getAttribute("src") !== src) {
      video.setAttribute("src", src);
      video.setAttribute("poster", "assets/video/poster-" + v + ".webp");
    }
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  }
  function closeFilm() {
    video.pause();
    if (dialog.close) dialog.close(); else dialog.removeAttribute("open");
  }
  document.querySelectorAll("[data-open-film]").forEach(function (b) { b.addEventListener("click", openFilm); });
  document.querySelectorAll("[data-close-film]").forEach(function (b) { b.addEventListener("click", closeFilm); });
  dialog.addEventListener("click", function (e) { if (e.target === dialog) closeFilm(); });
  dialog.addEventListener("close", function () { video.pause(); });
})();
