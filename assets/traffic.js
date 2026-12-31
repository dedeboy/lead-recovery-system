/* Nexora Studio traffic tracker: cookie-free page views and CTA clicks.
   Uses Abacus counters only; no personal data, no cookies, no third-party scripts. */
(function () {
  var NS = "nexora-studio";
  var END = "https://abacus.jasoncameron.dev/hit/" + NS + "/";

  function hit(key) {
    if (!key) return;
    try {
      var img = new Image(1, 1);
      img.src = END + encodeURIComponent(key) + "?t=" + Date.now();
    } catch (e) {}
  }

  function pageKey() {
    var path = (location.pathname || "").split("/").pop() || "index.html";
    if (!path || path === "/") path = "index.html";
    if (path === "index.html") return "home";
    if (path === "reserve.html") return "reserve";
    if (path === "onboarding.html") return "onboarding";
    if (path === "next-step.html") return "next-step";
    return "other";
  }

  function referrerKey() {
    try {
      var r = document.referrer;
      if (!r) return "direct";
      var h = new URL(r).hostname.replace(/^www\./, "");
      if (h.indexOf("linkedin.") >= 0) return "linkedin";
      if (h.indexOf("tiktok.") >= 0) return "tiktok";
      if (h.indexOf("pinterest.") >= 0) return "pinterest";
      if (h.indexOf("reddit.") >= 0) return "reddit";
      if (h.indexOf("youtube.") >= 0) return "youtube";
      if (h.indexOf("google.") >= 0) return "google";
      if (h.indexOf("is.gd") >= 0) return "shortlink";
      if (h.indexOf("raw.githack") >= 0) return "internal";
      return "other";
    } catch (e) {
      return "other";
    }
  }

  var page = pageKey();
  if (document.visibilityState !== "prerender") {
    var ref = referrerKey();
    var now = new Date();
    function pad2(n) { return (n < 10 ? "0" : "") + n; }
    var day = now.getUTCFullYear() + "-" + pad2(now.getUTCMonth() + 1) + "-" + pad2(now.getUTCDate());
    hit("pv-total");
    hit("pv-" + page);
    hit("day-" + day);
    hit("day-" + page + "-" + day);
    hit("ref-" + ref);
    hit("ref-" + page + "-" + ref);
    hit("last-" + page + "-" + (location.hash || "none").replace(/[^a-z0-9_-]/gi, "").slice(0, 20));
    try {
      var params = new URLSearchParams(location.search || "");
      var utm = (params.get("utm_source") || params.get("src") || params.get("ref") || "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "")
        .slice(0, 24);
      if (utm) hit("utm-" + utm);
      var campaign = (params.get("utm_campaign") || "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "")
        .slice(0, 24);
      if (campaign) hit("campaign-" + campaign);
    } catch (e) {}
  }

  document.addEventListener(
    "click",
    function (e) {
      var el = e.target && e.target.closest ? e.target.closest("a") : null;
      if (!el) return;
      var href = (el.getAttribute("href") || "").toLowerCase();
      var cat = "";
      if (href.indexOf("reserve.html") >= 0) cat = "click-reserve";
      else if (href.indexOf("onboarding.html") >= 0) cat = "click-onboarding";
      else if (href.indexOf("linkedin.com") >= 0) cat = "click-linkedin";
      else if (href.indexOf("tiktok.com") >= 0) cat = "click-tiktok";
      else if (href.indexOf("youtube.com") >= 0 || href.indexOf("youtu.be") >= 0) cat = "click-youtube";
      else if (href.indexOf("pinterest.") >= 0) cat = "click-pinterest";
      else if (href.indexOf("business.google.com") >= 0 || href.indexOf("google.com") >= 0) cat = "click-google";
      else if (href.indexOf("mailto:") >= 0) cat = "click-email";
      if (cat) {
        hit(cat);
        hit(cat + "-" + page);
      }
      if (el.hasAttribute("data-run-numbers")) hit("click-run-numbers");
    },
    true
  );
})();
