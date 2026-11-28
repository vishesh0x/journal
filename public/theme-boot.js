/* Runs before first paint (see index.html). Re-applies the last-known appearance from localStorage so
   returning visitors never see a flash of the wrong palette or theme. The app replaces it as soon as
   the real settings arrive. Plain ES5 on purpose: no build step, no CSP surprises (same-origin file). */
(function () {
  try {
    var root = document.documentElement;
    root.classList.add("js");
    var raw = localStorage.getItem("journal-appearance");
    var cache = raw ? JSON.parse(raw) : null;
    var mode = "system";
    var toggle = true;
    if (cache) {
      mode = cache.mode || "system";
      toggle = cache.toggle !== false;
      var style = document.createElement("style");
      style.id = "journal-appearance";
      style.textContent = cache.css || "";
      document.head.appendChild(style);
      for (var k in cache.attrs) if (Object.prototype.hasOwnProperty.call(cache.attrs, k)) root.setAttribute(k, cache.attrs[k]);
    }
    var stored = toggle ? localStorage.getItem("journal-theme") : null;
    var prefers = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var dark = stored ? stored === "dark" : mode === "system" ? prefers : mode === "dark";
    root.classList.toggle("dark", dark);
  } catch (e) {}
})();
