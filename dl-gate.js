/* Modé Ani — email before the card download.
   The card links (#card-dl, #card-png, #card-pdf) stay as they are; until the visitor has left a
   valid email in a gate form above them, a click opens the gate instead of the file. Once an email
   is left (kept in localStorage "modeani-dl-email"), the gates hide and the downloads work directly.
   The email goes to MODEANI_CONFIG.plusEndpoint, the same endpoint as the Tarjeta Plus sign-up. */
(function () {
  var CFG = window.MODEANI_CONFIG || {};
  var KEY = "modeani-dl-email";
  var gates = [].slice.call(document.querySelectorAll("form.dl-gate"));
  var ok = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };
  var saved = function () { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } };
  var unlocked = function () { return !!saved(); };
  var gateFor = function (id) {
    return gates.filter(function (g) { return g.getAttribute("data-for").split(" ").indexOf(id) >= 0; })[0];
  };
  var refresh = function () { gates.forEach(function (g) { g.hidden = unlocked(); }); };
  var sendLead = function (email) {
    if (!CFG.plusEndpoint) return;
    var body = new URLSearchParams({ name: "", email: email, country: "", whatsapp: "", optin: "0",
      lang: document.documentElement.lang || "es", page: location.href.split("#")[0], source: "descarga", website: "" });
    fetch(CFG.plusEndpoint, { method: "POST", body: body }).catch(function () {});
  };
  var fire = function (a) {
    var x = document.createElement("a");
    x.href = a.getAttribute("href");
    x.setAttribute("download", a.getAttribute("download") || "");
    document.body.appendChild(x); x.click(); x.remove();
  };
  gates.forEach(function (g) {
    g.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = g.elements.email, v = input.value.trim(), err = g.querySelector(".dl-gate-err");
      if (!ok(v)) { err.hidden = false; input.focus(); return; }
      err.hidden = true;
      try { localStorage.setItem(KEY, v); } catch (x) {}
      sendLead(v);
      refresh();
      var link = document.getElementById(g.getAttribute("data-for").split(" ")[0]);
      if (link) fire(link);
    });
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("#card-dl,#card-png,#card-pdf");
    if (!a || unlocked()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var g = gateFor(a.id);
    if (g) { g.hidden = false; g.elements.email.focus(); g.scrollIntoView({ behavior: "smooth", block: "center" }); }
  }, true);
  refresh();
})();
