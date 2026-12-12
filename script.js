/* Grand Rapids Veterinary Clinic — concept preview motion system
   Vanilla JS. Scroll-scrubbed parallax planes, 3D frame tilts tied to
   scroll progress, clip-path ScrollExpand panel, magnetic buttons,
   headline blur-in, counters, FAQ, form validation.
   transform + opacity only; respects prefers-reduced-motion. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- nav ---------- */
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    var href = (a.getAttribute("href") || "").toLowerCase();
    if (href === page || (page === "" && href === "index.html")) a.classList.add("active");
  });

  /* ---------- headline blur-in ---------- */
  document.querySelectorAll(".blur-in").forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach(function (word, i) {
      var s = document.createElement("span");
      s.className = "w";
      s.style.setProperty("--i", i);
      s.textContent = word;
      el.appendChild(s);
      el.appendChild(document.createTextNode(" "));
    });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { el.classList.add("go"); });
    });
  });

  /* ---------- reveal on scroll ---------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealIO.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".reveal").forEach(function (el, i) {
    el.style.transitionDelay = (i % 3) * 90 + "ms";
    revealIO.observe(el);
  });

  /* ---------- counters ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = (el.getAttribute("data-count").split(".")[1] || "").length;
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduced) { el.textContent = target.toFixed(decimals) + suffix; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        countIO.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll("[data-count]").forEach(function (el) { countIO.observe(el); });

  /* ---------- scroll scrub: parallax planes, 3D tilts, expand ---------- */
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var tiltEls = Array.prototype.slice.call(document.querySelectorAll("[data-tilt-scroll]"));
  var expandEl = document.querySelector(".expand-panel");
  var ticking = false;

  function progressThrough(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight;
    /* 0 when element top hits viewport bottom, 1 when bottom leaves top */
    return Math.min(Math.max((vh - r.top) / (vh + r.height), 0), 1);
  }

  function scrub() {
    ticking = false;
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 24);
    if (reduced) return;
    var vh = window.innerHeight;
    /* gentler motion on phones so floating cards/tilts never overlap content */
    var mobile = window.innerWidth <= 720;
    var motionScale = mobile ? 0.3 : 1;

    parallaxEls.forEach(function (el) {
      var speed = (parseFloat(el.getAttribute("data-parallax")) || 0.1) * motionScale;
      var r = el.parentElement.getBoundingClientRect();
      var offset = (r.top + r.height / 2 - vh / 2) * -speed;
      el.style.transform = "translate3d(0," + offset.toFixed(1) + "px,0)";
    });

    tiltEls.forEach(function (el) {
      var p = progressThrough(el);
      /* tilt in as it enters, settle flat near centre, ease away as it leaves */
      var rx = (0.5 - p) * 14 * motionScale;
      var ry = (parseFloat(el.getAttribute("data-tilt-scroll")) || 0) * motionScale;
      var ryNow = ry * (1 - Math.abs(0.5 - p) * 2) * 0.6 + ry * 0.4;
      el.style.transform =
        "perspective(1100px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ryNow.toFixed(2) + "deg)";
    });

    if (expandEl) {
      var ep = progressThrough(expandEl);
      /* expand from inset card to full-bleed through the middle of its travel;
         much smaller insets on phones so the panel content keeps its width */
      var t = Math.min(Math.max((ep - 0.12) / 0.45, 0), 1);
      var eased = 1 - Math.pow(1 - t, 3);
      var insetY = (mobile ? 2.5 : 6) * (1 - eased);
      var insetX = (mobile ? 2 : 9) * (1 - eased);
      var radius = 32 * (1 - eased) + 8 * eased;
      expandEl.style.clipPath =
        "inset(" + insetY.toFixed(2) + "% " + insetX.toFixed(2) + "% " +
        insetY.toFixed(2) + "% " + insetX.toFixed(2) + "% round " + radius.toFixed(1) + "px)";
    }
  }
  function requestScrub() {
    if (!ticking) { ticking = true; requestAnimationFrame(scrub); }
  }
  window.addEventListener("scroll", requestScrub, { passive: true });
  window.addEventListener("resize", requestScrub);
  scrub();

  /* ---------- pointer tilt on hero frame stack ---------- */
  var stack = document.querySelector(".frame-stack");
  if (stack && !reduced && window.matchMedia("(pointer:fine)").matches) {
    var heroVisual = stack.parentElement;
    heroVisual.addEventListener("pointermove", function (e) {
      var r = heroVisual.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      stack.style.transition = "transform .18s ease-out";
      stack.style.transform =
        "rotateY(" + (x * 9).toFixed(2) + "deg) rotateX(" + (-y * 7).toFixed(2) + "deg)";
    });
    heroVisual.addEventListener("pointerleave", function () {
      stack.style.transition = "transform .6s cubic-bezier(.2,.7,.2,1)";
      stack.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (!reduced && window.matchMedia("(pointer:fine)").matches) {
    document.querySelectorAll(".magnetic").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2;
        var y = e.clientY - r.top - r.height / 2;
        btn.style.transform = "translate(" + x * 0.18 + "px," + y * 0.28 + "px)";
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.transition = "transform .45s cubic-bezier(.2,.7,.2,1)";
        btn.style.transform = "translate(0,0)";
        setTimeout(function () { btn.style.transition = ""; }, 460);
      });
    });
  }

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq-item").forEach(function (item) {
    var q = item.querySelector(".faq-q");
    var a = item.querySelector(".faq-a");
    q.addEventListener("click", function () {
      var open = item.classList.toggle("open");
      a.style.maxHeight = open ? a.scrollHeight + "px" : "0px";
      q.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* ---------- highlight today's hours ---------- */
  var dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var today = dayNames[new Date().getDay()];
  document.querySelectorAll(".hours-table tr[data-day]").forEach(function (row) {
    if (row.getAttribute("data-day") === today) row.classList.add("today");
  });

  /* ---------- appointment form ---------- */
  var form = document.querySelector("#appt-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var valid = true;
      form.querySelectorAll("[required]").forEach(function (input) {
        var field = input.closest(".field");
        var ok = input.value.trim().length > 0;
        if (ok && input.type === "email") {
          ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
        }
        if (field) field.classList.toggle("invalid", !ok);
        if (!ok) valid = false;
      });
      if (!valid) {
        var firstBad = form.querySelector(".field.invalid input, .field.invalid select");
        if (firstBad) firstBad.focus();
        return;
      }
      form.style.display = "none";
      var success = document.querySelector(".form-success");
      if (success) {
        success.classList.add("show");
        success.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      }
    });
    form.querySelectorAll("[required]").forEach(function (input) {
      input.addEventListener("input", function () {
        var field = input.closest(".field");
        if (field) field.classList.remove("invalid");
      });
    });
  }

  /* ---------- footer year ---------- */
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
