/* Theme switch: "the wire switch". Saved choice > system preference > light. */
(function () {
    var KEY = "tripwire-theme";
    var root = document.documentElement;
    function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function current() { return root.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
    function apply(mode, announce) {
        root.setAttribute("data-theme", mode);
        var btn = document.getElementById("themeToggle");
        if (btn) {
            btn.setAttribute("aria-checked", mode === "dark" ? "true" : "false");
            btn.setAttribute("aria-label", mode === "dark" ? "Dark mode on. Switch to light mode" : "Light mode on. Switch to dark mode");
            btn.title = mode === "dark" ? "Switch to light mode" : "Switch to dark mode";
        }
        var meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute("content", mode);
        if (announce) window.dispatchEvent(new CustomEvent("themechange", { detail: mode }));
    }
    window.toggleTheme = function () {
        var next = current() === "dark" ? "light" : "dark";
        var btn = document.getElementById("themeToggle");
        if (btn) { btn.classList.remove("tripped"); void btn.offsetWidth; btn.classList.add("tripped"); }
        try { localStorage.setItem(KEY, next); } catch (e) {}
        apply(next, true);
    };
    document.addEventListener("DOMContentLoaded", function () { apply(current(), false); });
    /* follow the system only while the visitor hasn't chosen */
    if (window.matchMedia) {
        window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
            if (!saved()) apply(e.matches ? "dark" : "light", true);
        });
    }
})();
