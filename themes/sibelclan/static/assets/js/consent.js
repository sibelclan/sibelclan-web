// Consentimiento de cookies (mismo patrón que exeal.es). Los scripts de analítica y publicidad van en
// <template data-consent="categoría"> y solo se activan si la persona acepta esa categoría.
// La elección se guarda 6 meses en la cookie sibelclan_consent.
(function () {
  var CATEGORIES = ["medicion", "publicidad"];

  // Google Consent Mode: todo denegado hasta que se acepte (Google ni siquiera se carga hasta entonces).
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });

  var current = [];
  // Para scripts en línea que mandan eventos por su cuenta (p. ej. el clic de las landings).
  window.sibelConsent = { has: function (c) { return current.indexOf(c) !== -1; } };

  var readConsent = function () {
    var match = document.cookie.match(/(?:^|; )sibelclan_consent=v1\.([a-z.]*)/);
    return match ? match[1].split(".").filter(function (c) { return CATEGORIES.indexOf(c) !== -1; }) : null;
  };

  var activate = function (template) {
    var content = template.content.cloneNode(true);
    // Un <script> clonado de un template no se ejecuta: hay que crearlo de nuevo.
    content.querySelectorAll("script").forEach(function (old) {
      var script = document.createElement("script");
      Array.prototype.forEach.call(old.attributes, function (a) { script.setAttribute(a.name, a.value); });
      script.textContent = old.textContent;
      old.parentNode.replaceChild(script, old);
    });
    template.parentNode.replaceChild(content, template);
  };

  var applyConsent = function (consent) {
    current = consent;
    var granted = function (c) { return consent.indexOf(c) !== -1 ? "granted" : "denied"; };
    gtag("consent", "update", {
      analytics_storage: granted("medicion"),
      ad_storage: granted("publicidad"),
      ad_user_data: granted("publicidad"),
      ad_personalization: granted("publicidad"),
    });
    document.querySelectorAll("template[data-consent]").forEach(function (template) {
      if (consent.indexOf(template.dataset.consent) !== -1) activate(template);
    });
  };

  // Cookies que dejan los scripts de cada categoría.
  var COOKIES = {
    medicion: /^(_ga|_gid|_gat|_clck|_clsk|_mc)/, // Google Analytics, Microsoft Clarity, Metricool
    publicidad: /^(_gcl|_fbp|_fbc)/, // Google Ads, Meta Pixel
  };
  // Borra las cookies de las categorías no aceptadas.
  var forgetTracking = function (consent) {
    var ours = function (name) {
      return CATEGORIES.some(function (c) { return consent.indexOf(c) === -1 && COOKIES[c].test(name); });
    };
    var parts = location.hostname.split(".");
    var domains = [""].concat(parts.map(function (_, i) { return "; domain=." + parts.slice(i).join("."); }));
    document.cookie.split("; ").map(function (c) { return c.split("=")[0]; })
      .filter(ours)
      .forEach(function (name) {
        domains.forEach(function (d) { document.cookie = name + "=; path=/; max-age=0" + d; });
      });
  };

  var box = document.getElementById("cookies");
  if (!box) return;
  var form = box.querySelector("form");

  var saveConsent = function (consent) {
    var before = readConsent() || [];
    var secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = "sibelclan_consent=v1." + consent.join(".") + "; path=/; max-age=15552000; SameSite=Lax" + secure;
    box.hidden = true;
    // Lo que ya se ejecutó no se puede parar: se borran sus cookies y se recarga.
    if (before.some(function (c) { return consent.indexOf(c) === -1; })) { forgetTracking(consent); location.reload(); return; }
    applyConsent(consent);
  };

  var saved = readConsent();
  // Restos de visitas anteriores o de scripts que escribieron una cookie justo antes de recargar.
  forgetTracking(saved || []);
  box.hidden = Boolean(saved);
  applyConsent(saved || []);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    saveConsent(CATEGORIES.filter(function (c) { return form.elements[c].checked; }));
  });
  document.querySelectorAll("[data-cookies]").forEach(function (button) {
    button.addEventListener("click", function () {
      var action = button.dataset.cookies;
      if (action === "all") saveConsent(CATEGORIES);
      if (action === "none") saveConsent([]);
      if (action === "open") {
        var consent = readConsent() || [];
        CATEGORIES.forEach(function (c) { form.elements[c].checked = consent.indexOf(c) !== -1; });
        form.querySelector("details").open = true;
        box.hidden = false;
        form.querySelector("summary").focus();
      }
    });
  });
})();
