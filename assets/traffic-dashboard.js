/* Nexora Studio live traffic dashboard — reads real counters from Abacus. */
(function () {
  "use strict";

  var NS = "nexora-studio";
  var BASE = "https://abacus.jasoncameron.dev/get/" + NS + "/";

  var REFS = [
    ["linkedin", "LinkedIn"],
    ["tiktok", "TikTok"],
    ["pinterest", "Pinterest"],
    ["reddit", "Reddit"],
    ["direct", "Direct"],
    ["other", "Other"]
  ];
  var PAGES = [
    ["home", "Home"],
    ["reserve", "Reserve page"],
    ["onboarding", "Onboarding form"],
    ["next-step", "Next step page"]
  ];
  var CTAS = [
    ["click-reserve", "Reserve clicks"],
    ["click-onboarding", "Onboarding clicks"],
    ["click-linkedin", "LinkedIn outbound"],
    ["click-tiktok", "TikTok outbound"]
  ];
  var UTMS = [
    ["linkedin", "LinkedIn linked visits"],
    ["tiktok", "TikTok linked visits"],
    ["pinterest", "Pinterest linked visits"],
    ["reddit", "Reddit linked visits"],
    ["threads", "Threads linked visits"],
    ["youtube", "YouTube linked visits"]
  ];

  var lastData = null;
  var loading = false;

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function utcDate(d) {
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  function lastDays(count) {
    var out = [];
    var now = new Date();
    for (var i = count - 1; i >= 0; i--) {
      var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      out.push(utcDate(d));
    }
    return out;
  }

  function fetchValue(key) {
    return fetch(BASE + encodeURIComponent(key), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      })
      .then(function (j) {
        return Number(j && j.value) || 0;
      })
      .catch(function () {
        return 0;
      });
  }

  function animateNumber(el, target) {
    if (!el) return;
    var start = Number(el.getAttribute("data-current") || 0);
    var end = Number(target) || 0;
    if (start === end) {
      el.textContent = end.toLocaleString();
      return;
    }
    el.setAttribute("data-current", String(end));
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = end.toLocaleString();
      return;
    }
    var t0 = performance.now();
    var dur = 900;
    function tick(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var value = Math.round(start + (end - start) * eased);
      el.textContent = value.toLocaleString();
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function renderBars(container, items, variant) {
    if (!container) return;
    var total = items.reduce(function (sum, item) {
      return sum + item[1];
    }, 0);
    var max = Math.max.apply(
      null,
      items.map(function (item) {
        return item[1];
      })
    );
    if (!max) max = 1;
    container.innerHTML = "";
    items.forEach(function (item, i) {
      var value = item[1];
      var pct = value > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
      var share = total > 0 ? Math.round((value / total) * 100) : 0;
      var row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML =
        '<div class="bar-meta"><span>' +
        item[0] +
        "</span><strong>" +
        value.toLocaleString() +
        (total > 0 ? ' <span style="color:var(--muted);font-weight:500">· ' + share + "%</span>" : "") +
        '</strong></div><div class="bar-track"><div class="bar-fill ' +
        (variant || "") +
        '" style="--w:' +
        pct +
        "%;animation-delay:" +
        (i * 0.08).toFixed(2) +
        's"></div></div>';
      container.appendChild(row);
    });
  }

  function niceMax(max) {
    if (max <= 5) return 5;
    var exp = Math.floor(Math.log10(max));
    var base = Math.pow(10, exp);
    var scaled = max / base;
    var step;
    if (scaled <= 1.2) step = 1.2;
    else if (scaled <= 1.6) step = 1.6;
    else if (scaled <= 2) step = 2;
    else if (scaled <= 2.5) step = 2.5;
    else if (scaled <= 3) step = 3;
    else if (scaled <= 4) step = 4;
    else if (scaled <= 5) step = 5;
    else if (scaled <= 6) step = 6;
    else if (scaled <= 8) step = 8;
    else step = 10;
    return step * base;
  }

  function buildChart(days, counts) {
    var wrap = document.getElementById("chartWrap");
    var empty = document.getElementById("chartEmpty");
    var old = wrap.querySelector("svg");
    if (old) old.remove();
    var total = counts.reduce(function (a, b) {
      return a + b;
    }, 0);
    if (empty) empty.style.display = total > 0 ? "none" : "grid";

    var W = 900,
      H = 280;
    var padL = 54,
      padR = 24,
      padT = 26,
      padB = 40;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var max = niceMax(Math.max.apply(null, counts.concat([1])));
    var n = counts.length;
    var xAt = function (i) {
      return padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    };
    var yAt = function (v) {
      return padT + (1 - v / max) * plotH;
    };

    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Daily page views for the last 14 days");

    var defs = document.createElementNS(ns, "defs");
    defs.innerHTML =
      '<linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d9ef86"/><stop offset="55%" stop-color="#5fd7bd"/><stop offset="100%" stop-color="#f4673a"/></linearGradient>' +
      '<linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d9ef86" stop-opacity=".34"/><stop offset="100%" stop-color="#d9ef86" stop-opacity="0"/></linearGradient>';
    svg.appendChild(defs);

    var gridG = document.createElementNS(ns, "g");
    gridG.setAttribute("class", "chart-grid");
    for (var g = 0; g <= 4; g++) {
      var val = (max / 4) * g;
      var y = yAt(val);
      var line = document.createElementNS(ns, "line");
      line.setAttribute("x1", padL);
      line.setAttribute("x2", W - padR);
      line.setAttribute("y1", y);
      line.setAttribute("y2", y);
      line.setAttribute("stroke", "rgba(255,255,255,.1)");
      line.setAttribute("stroke-dasharray", "3 7");
      gridG.appendChild(line);
      var label = document.createElementNS(ns, "text");
      label.setAttribute("x", padL - 12);
      label.setAttribute("y", y + 4);
      label.setAttribute("text-anchor", "end");
      label.setAttribute("fill", "rgba(203,216,208,.72)");
      label.setAttribute("font-size", "11");
      label.setAttribute("font-family", "system-ui,sans-serif");
      label.textContent = Math.round(val).toLocaleString();
      gridG.appendChild(label);
    }
    svg.appendChild(gridG);

    var xLabels = document.createElementNS(ns, "g");
    xLabels.setAttribute("class", "chart-grid");
    days.forEach(function (day, i) {
      if (i % 2 !== 0 && i !== n - 1) return;
      var dt = new Date(day + "T00:00:00Z");
      var label = document.createElementNS(ns, "text");
      label.setAttribute("x", xAt(i));
      label.setAttribute("y", H - 14);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("fill", "rgba(203,216,208,.62)");
      label.setAttribute("font-size", "10.5");
      label.setAttribute("font-family", "system-ui,sans-serif");
      label.textContent = (dt.getUTCMonth() + 1) + "/" + dt.getUTCDate();
      xLabels.appendChild(label);
    });
    svg.appendChild(xLabels);

    var coords = counts.map(function (v, i) {
      return [xAt(i), yAt(v)];
    });
    var linePath = coords
      .map(function (pt, i) {
        return (i === 0 ? "M" : "L") + pt[0].toFixed(1) + " " + pt[1].toFixed(1);
      })
      .join(" ");
    var areaPath =
      linePath +
      " L" +
      xAt(n - 1).toFixed(1) +
      " " +
      yAt(0).toFixed(1) +
      " L" +
      xAt(0).toFixed(1) +
      " " +
      yAt(0).toFixed(1) +
      " Z";

    var area = document.createElementNS(ns, "path");
    area.setAttribute("d", areaPath);
    area.setAttribute("fill", "url(#areaGradient)");
    area.setAttribute("class", "chart-area");
    svg.appendChild(area);

    var line = document.createElementNS(ns, "path");
    line.setAttribute("d", linePath);
    line.setAttribute("class", "chart-line");
    svg.appendChild(line);

    coords.forEach(function (pt, i) {
      var circle = document.createElementNS(ns, "circle");
      circle.setAttribute("cx", pt[0].toFixed(1));
      circle.setAttribute("cy", pt[1].toFixed(1));
      circle.setAttribute("r", counts[i] > 0 ? "5.5" : "3");
      circle.setAttribute("fill", counts[i] > 0 ? "#d9ef86" : "rgba(217,239,134,.45)");
      circle.setAttribute("stroke", "rgba(7,17,14,.9)");
      circle.setAttribute("stroke-width", "2");
      circle.setAttribute("class", "chart-point");
      circle.style.animationDelay = (0.45 + i * 0.045).toFixed(2) + "s";
      circle.style.cursor = "pointer";
      circle.addEventListener("pointerenter", function (ev) {
        var tip = document.getElementById("chartTip");
        var rect = wrap.getBoundingClientRect();
        tip.textContent = days[i] + " · " + counts[i].toLocaleString() + " views";
        tip.style.left = Math.min(rect.width - 170, Math.max(10, ev.clientX - rect.left + 12)) + "px";
        tip.style.top = Math.max(10, ev.clientY - rect.top - 46) + "px";
        tip.classList.add("show");
      });
      circle.addEventListener("pointerleave", function () {
        document.getElementById("chartTip").classList.remove("show");
      });
      svg.appendChild(circle);
    });

    wrap.insertBefore(svg, wrap.firstChild);
  }

  function render(values) {
    var total = values["pv-total"] || 0;
    var home = values["pv-home"] || 0;
    var reserve = values["pv-reserve"] || 0;
    var onboarding = values["pv-onboarding"] || 0;
    var ctaTotal = CTAS.reduce(function (sum, item) {
      return sum + (values[item[0]] || 0);
    }, 0);

    var kpis = document.querySelectorAll("[data-kpi]");
    for (var i = 0; i < kpis.length; i++) {
      var key = kpis[i].getAttribute("data-kpi");
      if (key === "total") animateNumber(kpis[i], total);
      if (key === "home") animateNumber(kpis[i], home);
      if (key === "cta") animateNumber(kpis[i], ctaTotal);
    }

    var refItems = REFS.map(function (r) {
      return [r[1], values["ref-" + r[0]] || 0];
    });
    var pageItems = PAGES.map(function (p) {
      return [p[1], values["pv-" + p[0]] || 0];
    });
    var ctaItems = CTAS.map(function (c) {
      return [c[1], values[c[0]] || 0];
    });

    var top = refItems.reduce(function (best, item) {
      return item[1] > best[1] ? item : best;
    }, ["—", 0]);
    var topEl = document.querySelector('[data-kpi="source"]');
    if (topEl) topEl.textContent = top[1] > 0 ? top[0] : "—";
    var noteEl = document.querySelector('[data-kpi-note="source"]');
    if (noteEl) noteEl.textContent = top[1] > 0 ? top[1].toLocaleString() + " visits" : "Waiting for visits";

    var refTotal = refItems.reduce(function (sum, item) {
      return sum + item[1];
    }, 0);
    var sparkPct = {
      total: total > 0 ? 100 : 0,
      home: total > 0 ? Math.round((home / total) * 100) : 0,
      cta: total > 0 ? Math.min(100, Math.round((ctaTotal / total) * 100)) : 0,
      source: refTotal > 0 ? Math.round((top[1] / refTotal) * 100) : 0
    };
    var sparks = document.querySelectorAll("[data-spark]");
    for (var s = 0; s < sparks.length; s++) {
      var sk = sparks[s].getAttribute("data-spark");
      sparks[s].style.width = (sparkPct[sk] || 0) + "%";
    }

    var socialItems = UTMS.map(function (u) {
      return [u[1], values["utm-" + u[0]] || 0];
    });
    var socialTotal = socialItems.reduce(function (sum, item) {
      return sum + item[1];
    }, 0);
    var socialPct = total > 0 ? Math.min(100, Math.round((socialTotal / total) * 100)) : 0;
    var ring = document.getElementById("socialRing");
    if (ring) ring.style.strokeDashoffset = (125.66 * (1 - socialPct / 100)).toFixed(2);
    var pctEl = document.getElementById("socialPct");
    if (pctEl) pctEl.textContent = socialPct + "%";
    renderBars(document.getElementById("socialBars"), socialItems, "orange");
    renderBars(document.getElementById("sourceBars"), refItems, "teal");
    renderBars(document.getElementById("pageBars"), pageItems, "");
    renderBars(document.getElementById("ctaBars"), ctaItems, "orange");

    var days = lastDays(7);
    var counts = days.map(function (day) {
      return values["day-" + day] || 0;
    });
    buildChart(days, counts);

    var updated = document.getElementById("updated");
    if (updated) updated.textContent = new Date().toLocaleTimeString();
  }

  function load() {
    if (loading) return;
    loading = true;
    var btn = document.getElementById("refreshBtn");
    if (btn) {
      btn.classList.add("loading");
      btn.disabled = true;
    }
    var days = lastDays(7);
    var keys = ["pv-total", "pv-home", "pv-reserve", "pv-onboarding", "pv-next-step"];
    REFS.forEach(function (r) {
      keys.push("ref-" + r[0]);
    });
    CTAS.forEach(function (c) {
      keys.push(c[0]);
    });
    UTMS.forEach(function (u) {
      keys.push("utm-" + u[0]);
    });
    days.forEach(function (d) {
      keys.push("day-" + d);
    });

    // Fetch in two small batches so the free counter rate limit stays healthy.
    var results = {};
    function runBatch(batch) {
      return Promise.all(
        batch.map(function (k) {
          return fetchValue(k).then(function (v) {
            results[k] = v;
          });
        })
      );
    }
    runBatch(keys.slice(0, 14))
      .then(function () {
        if (btn) btn.classList.remove("loading");
        // The second batch runs right after the first, still inside the allowed rate window.
        return runBatch(keys.slice(14));
      })
      .then(function () {
        var values = {};
        keys.forEach(function (k) {
          values[k] = results[k] || 0;
        });
        lastData = values;
        render(values);
      })
      .catch(function () {
        if (lastData) render(lastData);
      })
      .then(function () {
        loading = false;
        if (btn) {
          btn.classList.remove("loading");
          btn.disabled = false;
        }
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    load();
    var btn = document.getElementById("refreshBtn");
    if (btn) btn.addEventListener("click", load);
  });
})();
