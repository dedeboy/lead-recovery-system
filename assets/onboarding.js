(function () {
  "use strict";

  // Refuse to run inside a third-party frame.
  try {
    if (window.top !== window.self) {
      document.documentElement.hidden = true;
      return;
    }
  } catch (e) {
    document.documentElement.hidden = true;
    return;
  }

  var form = document.getElementById("onboarding-form");
  if (!form) return;

  var summary = document.getElementById("summary");
  var output = document.getElementById("summary-output");
  var status = document.getElementById("form-status");
  var copyButton = document.getElementById("copy-summary");
  var printButton = document.getElementById("print-summary");

  function clean(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function labelFor(control) {
    if (control.id) {
      var explicit = form.querySelector('label[for="' + control.id + '"]');
      if (explicit) return clean(explicit.textContent);
    }
    var parentLabel = control.closest("label");
    return parentLabel ? clean(parentLabel.textContent) : control.name || "Field";
  }

  function buildSummary() {
    var lines = [];
    lines.push("NEXORA STUDIO — CLIENT ONBOARDING SUMMARY");
    lines.push("Generated locally: " + new Date().toLocaleString());
    lines.push("");

    var controls = Array.prototype.slice.call(form.querySelectorAll("input[id], select[id], textarea[id]"));
    controls.forEach(function (control) {
      if (control.type === "checkbox" || control.type === "radio") return;
      var value = typeof control.value === "string" ? control.value.trim() : "";
      if (!value) return;
      lines.push(labelFor(control) + ": " + value);
    });

    var sources = Array.prototype.slice.call(form.querySelectorAll('input[name="lead_source"]:checked')).map(function (input) {
      return input.value;
    });
    if (sources.length) lines.push("Lead sources: " + sources.join(", "));

    return lines.join("\n");
  }

  function missingRequired() {
    var requiredIds = ["legal_name", "owner_name", "mobile", "email", "main_phone"];
    return requiredIds.filter(function (id) {
      var field = document.getElementById(id);
      return !field || !field.value.trim();
    });
  }

  function showSummary() {
    var missing = missingRequired();
    if (missing.length) {
      status.textContent = "Complete the required fields first.";
      var first = document.getElementById(missing[0]);
      if (first) first.focus();
      return false;
    }
    output.textContent = buildSummary();
    summary.classList.add("is-visible");
    copyButton.disabled = false;
    status.textContent = "Summary generated locally. Nothing has been uploaded.";
    return true;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (showSummary()) summary.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  copyButton.addEventListener("click", function () {
    var text = output.textContent || "";
    if (!text) return;
    function done() {
      status.textContent = "Summary copied. Paste it into your message to Nexora Studio.";
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  });

  function fallbackCopy(text, done) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(area);
    done();
  }

  function preparePrint() {
    if (!summary.classList.contains("is-visible")) {
      if (!showSummary()) return false;
    }
    document.body.classList.add("printing-summary");
    return true;
  }

  printButton.addEventListener("click", function () {
    if (preparePrint()) window.print();
  });

  window.addEventListener("beforeprint", function () {
    preparePrint();
  });
  window.addEventListener("afterprint", function () {
    document.body.classList.remove("printing-summary");
  });
})();
