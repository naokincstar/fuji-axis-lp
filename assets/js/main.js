/* ============================================================
   Fuji Axis — interactions & i18n engine
   ============================================================ */
(function () {
  "use strict";

  var SUPPORTED = ["ja", "en", "zh"];
  var STORAGE_KEY = "fa-lang";
  var I18N = window.FA_I18N || {};
  var ICONS = window.FA_ICONS || {};
  var CONFIG = window.FA_CONFIG || {};

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* Resolve "a.b.0.c" against a nested object/array. Returns undefined if absent. */
  function resolve(obj, path) {
    if (!obj) return undefined;
    var parts = path.split(".");
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function normLang(l) {
    l = l || "ja";
    if (l.indexOf("zh") === 0) return "zh";
    if (l.indexOf("en") === 0) return "en";
    return "ja";
  }
  function currentDict() {
    return I18N[normLang(document.documentElement.getAttribute("lang"))] || I18N.ja || null;
  }

  // mobile menu accessible name + icon, kept in sync with state and language
  var navToggle = null;
  function setMenuLabel(open) {
    if (!navToggle) return;
    var d = currentDict();
    var label = d ? resolve(d, open ? "a11y.menu_close" : "a11y.menu_open") : null;
    if (label) navToggle.setAttribute("aria-label", label);
    var span = navToggle.querySelector(".icon");
    var glyph = ICONS[open ? "close" : "menu"];
    if (span && glyph) span.innerHTML = glyph;
  }

  /* ---------- icon injection ---------- */
  function injectIcons() {
    $all("[data-icon]").forEach(function (el) {
      var key = el.getAttribute("data-icon");
      var svg = ICONS[key];
      if (svg && !el.getAttribute("data-icon-done")) {
        el.innerHTML = svg;
        el.setAttribute("data-icon-done", "1");
      }
    });
  }

  /* ---------- i18n ---------- */
  function detectLang() {
    var stored = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (stored && SUPPORTED.indexOf(stored) !== -1) return stored;
    var nav = (navigator.language || "ja").toLowerCase();
    if (nav.indexOf("zh") === 0) return "zh";
    if (nav.indexOf("en") === 0) return "en";
    return "ja";
  }

  function applyLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = "ja";
    var dict = I18N[lang] || null;

    // Text content ("\n" in a dictionary value marks a preferred line break)
    $all("[data-i18n]").forEach(function (el) {
      var val = dict ? resolve(dict, el.getAttribute("data-i18n")) : undefined;
      if (typeof val !== "string") return;
      if (val.indexOf("\n") === -1) {
        el.textContent = val;
        return;
      }
      el.textContent = "";
      val.split("\n").forEach(function (part, i) {
        if (i) el.appendChild(document.createElement("br"));
        el.appendChild(document.createTextNode(part));
      });
    });

    // Attributes: data-i18n-attr="attr:key.path;attr2:key.path"
    $all("[data-i18n-attr]").forEach(function (el) {
      var spec = el.getAttribute("data-i18n-attr");
      spec.split(";").forEach(function (pair) {
        var bits = pair.split(":");
        if (bits.length !== 2) return;
        var attr = bits[0].trim();
        var val = dict ? resolve(dict, bits[1].trim()) : undefined;
        if (typeof val === "string") el.setAttribute(attr, val);
      });
    });

    // <html lang> + page metadata
    document.documentElement.setAttribute("lang", lang === "zh" ? "zh-Hans" : lang);
    if (dict) {
      var t = resolve(dict, "meta.title");
      if (t) document.title = t;
    }

    // active state on switch buttons
    $all(".lang-switch__btn").forEach(function (btn) {
      var on = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    // keep the mobile-menu accessible name in the active language & state
    setMenuLabel(document.body.classList.contains("nav-open"));

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
  }

  function initLangSwitch() {
    $all(".lang-switch__btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.getAttribute("data-lang"));
      });
    });
  }

  /* ---------- mobile nav ---------- */
  function initNav() {
    var toggle = $("#nav-toggle");
    var nav = $("#primary-nav");
    var header = $("#site-header");
    if (!toggle || !nav) return;
    navToggle = toggle;

    var mqMobile = window.matchMedia("(max-width: 920px)");
    var outsides = [document.getElementById("main"), document.querySelector(".site-footer")];

    function setOpen(open, returnFocus) {
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      setMenuLabel(open);

      // The open drawer covers main + footer on mobile: take them out of the
      // tab order / a11y tree so focus cannot land behind the overlay.
      var hide = open && mqMobile.matches;
      outsides.forEach(function (el) {
        if (!el) return;
        if (hide) { el.setAttribute("inert", ""); el.setAttribute("aria-hidden", "true"); }
        else { el.removeAttribute("inert"); el.removeAttribute("aria-hidden"); }
      });

      if (open && mqMobile.matches) {
        var first = nav.querySelector("a");
        if (first) first.focus();
      } else if (!open && returnFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(!document.body.classList.contains("nav-open"), true);
    });
    // close on link click (let the in-page navigation take focus)
    $all("a", nav).forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false, false); });
    });
    // close on Escape, returning focus to the toggle
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) setOpen(false, true);
    });
    // if resized up to desktop while open, restore a clean state
    (mqMobile.addEventListener ? mqMobile.addEventListener.bind(mqMobile, "change") : mqMobile.addListener.bind(mqMobile))(function () {
      if (!mqMobile.matches && document.body.classList.contains("nav-open")) setOpen(false, false);
    });

    // header shrink on scroll
    if (header) {
      var onScroll = function () {
        header.classList.toggle("is-scrolled", window.scrollY > 16);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
  }

  /* ---------- scroll reveal (subtle, respects reduced motion) ---------- */
  function initReveal() {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var targets = $all("[data-reveal]");
    if (reduce || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    targets.forEach(function (el) { io.observe(el); });
  }

  function tagReveal() {
    var sel = ".section__head, .card, .feature, .panel, .case, .rep__photo, .rep__body, .company-table, .contact-form, .faq__item";
    $all(sel).forEach(function (el, i) {
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--reveal-delay", (Math.min(i % 4, 3) * 60) + "ms");
    });
  }

  /* ---------- contact form ---------- */
  function initForm() {
    var form = $("#contact-form");
    if (!form) return;
    var statusEl = $("#form-status");
    var submitBtn = $("#form-submit");

    function lang() { return document.documentElement.getAttribute("lang") || "ja"; }
    function dict() { var l = lang(); return I18N[l.indexOf("zh") === 0 ? "zh" : l] || I18N.ja || {}; }
    function msg(key) { return resolve(dict(), "contact.form." + key) || ""; }

    function setStatus(kind, text) {
      if (!statusEl) return;
      statusEl.hidden = false;
      statusEl.className = "form-status form-status--" + kind;
      statusEl.textContent = text;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var data = {};
      $all("input, select, textarea", form).forEach(function (el) {
        if (el.name) data[el.name] = el.value;
      });

      var provider = (CONFIG.FORM_PROVIDER || "generic").toLowerCase();
      var endpoint = CONFIG.FORM_ENDPOINT || "";
      var subject = (CONFIG.SUBJECT_PREFIX || "Inquiry") + " / " + (data.company || "") + " " + (data.name || "");

      // Not configured -> graceful fallback. Also catch the case where the
      // provider was changed to formspree/generic but the default Web3Forms
      // endpoint was left in place (which would silently POST to the wrong API).
      var usingDefaultEndpoint = endpoint === "https://api.web3forms.com/submit";
      var notConfigured =
        (provider === "web3forms" && !CONFIG.WEB3FORMS_ACCESS_KEY) ||
        (provider !== "web3forms" && (!endpoint || usingDefaultEndpoint));

      if (notConfigured) {
        if (CONFIG.CONTACT_EMAIL) {
          var body = Object.keys(data).map(function (k) { return k + ": " + data[k]; }).join("\n");
          window.location.href = "mailto:" + CONFIG.CONTACT_EMAIL +
            "?subject=" + encodeURIComponent(subject) +
            "&body=" + encodeURIComponent(body);
          return;
        }
        setStatus("error", msg("error") || "Form is not connected yet.");
        return;
      }

      var payload, headers;
      if (provider === "web3forms") {
        payload = JSON.stringify(Object.assign({
          access_key: CONFIG.WEB3FORMS_ACCESS_KEY,
          subject: subject,
          from_name: data.name || ""
        }, data));
        headers = { "Content-Type": "application/json", Accept: "application/json" };
      } else {
        payload = JSON.stringify(Object.assign({ _subject: subject }, data));
        headers = { "Content-Type": "application/json", Accept: "application/json" };
      }

      var original = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = msg("sending") || "..."; }

      fetch(endpoint, { method: "POST", headers: headers, body: payload })
        .then(function (res) { return res.ok ? res.json().catch(function () { return {}; }) : Promise.reject(res); })
        .then(function () {
          form.reset();
          setStatus("success", msg("success") || "Thank you.");
        })
        .catch(function () {
          setStatus("error", msg("error") || "Submission failed.");
        })
        .then(function () {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = original; }
        });
    });
  }

  /* ---------- misc ---------- */
  function initYear() {
    var y = $("#year");
    if (y) {
      var d = new Date();
      var yr = d.getFullYear();
      y.textContent = yr < 2026 ? 2026 : yr;
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    injectIcons();
    tagReveal();
    applyLang(detectLang());
    initLangSwitch();
    initNav();
    initReveal();
    initForm();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
