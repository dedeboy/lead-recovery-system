(function () {
  "use strict";

  // Do not run inside third-party frames.
  try {
    if (window.top !== window.self) return;
  } catch (e) {
    return;
  }

  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var selector = [
    ".topbar",
    ".hero > .eyebrow",
    ".hero h1",
    ".hero .lede",
    ".hero .actions",
    "main section > h2",
    "main section > .note",
    ".card",
    ".step-icon",
    ".form-card > .form-section-title",
    ".form-card .field",
    ".form-card > .note",
    ".form-card .form-actions",
    "footer"
  ].join(", ");

  var isReserve = document.body.classList.contains("reserve-page");
  if (isReserve) {
    selector += ", .card > .ribbon, .card > h3, .card > p, .card > ul > li, .card > .small, .cta-panel > h2, .cta-panel > p, .cta-panel > .actions";
  }

  var elements = Array.prototype.slice.call(document.querySelectorAll(selector)).filter(function (el) {
    return !el.closest(".summary");
  });
  if (!elements.length) return;

  document.documentElement.classList.add("motion-ready");

  elements.forEach(function (el) {
    el.classList.add("reveal");
    var parent = el.parentElement;
    if (!parent) return;
    var siblings = Array.prototype.slice.call(parent.children).filter(function (child) {
      return child.classList && child.classList.contains("reveal");
    });
    var index = Math.max(0, siblings.indexOf(el));
    el.style.setProperty("--reveal-delay", Math.min(index, 6) * 32 + "ms");
  });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

  elements.forEach(function (el) { observer.observe(el); });
})();
