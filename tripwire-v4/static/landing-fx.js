// Landing FX: playable dot grid and count-up stats.
(function () {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = s => document.querySelector(s);
    const watch = (el, cb, threshold = 0.3) => {
        const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { threshold });
        io.observe(el);
        return io;
    };

    // ---------- 1. hero dots: click to screen a charge ----------
    const grid = $("#dotGrid"), visual = $(".lp-hero-visual");
    if (grid && visual) {
        const dots = [...grid.querySelectorAll("i")];
        const meter = document.createElement("p");
        meter.className = "fx-meter";
        meter.textContent = "Click any dot to screen it.";
        (visual.querySelector(".lp-caption") || grid).after(meter);
        let pts = null, t0 = 0, screened = 0;
        const measure = () => {
            const r = grid.getBoundingClientRect();
            pts = dots.map(d => { const b = d.getBoundingClientRect(); return [b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top]; });
        };
        addEventListener("resize", () => { pts = null; });
        grid.addEventListener("click", e => {
            const dot = e.target.closest("i");
            if (!dot) return;
            if (!pts) measure();
            const k = dots.indexOf(dot), [x, y] = pts[k], isFraud = dot.classList.contains("fraud");
            if (!t0) t0 = performance.now();
            screened++;
            const t = document.createElement("span");
            t.className = "fx-dot-tag" + (isFraud ? " bad" : "");
            t.textContent = isFraud ? "BLOCKED · risk 0.99" : `CLEARED · risk 0.0${Math.floor(Math.random() * 40).toString().padStart(2, "0")}`;
            t.style.left = x + "px"; t.style.top = y + "px";
            grid.appendChild(t);
            setTimeout(() => t.remove(), 1500);
            if (isFraud) {
                const ring = document.createElement("span");
                ring.className = "fx-ring";
                ring.style.left = x + "px"; ring.style.top = y + "px";
                grid.appendChild(ring);
                setTimeout(() => ring.remove(), 1000);
                visual.classList.remove("fx-trip"); void visual.offsetWidth; visual.classList.add("fx-trip");
                const secs = ((performance.now() - t0) / 1000).toFixed(1);
                meter.textContent = `Fraud caught after ${screened} click${screened > 1 ? "s" : ""} and ${secs}s. The model needs 0.3 ms.`;
                t0 = 0; screened = 0;
            } else {
                dot.classList.add("fx-ok");
                meter.textContent = `${screened} screened. At 0.3 ms a charge, the model does all 600 in about 0.18 s.`;
            }
        });
    }

    // ---------- 2. headline numbers count up ----------
    if (!reduce) {
        document.querySelectorAll("#lpStats b").forEach(b => {
            const m = b.textContent.trim().match(/^([\d,]+(?:\.(\d+))?)(%?)$/);
            if (!m) return;
            const end = parseFloat(m[1].replace(/,/g, "")), dec = m[2] ? m[2].length : 0, final = b.textContent;
            const fmt = n => n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
            b.textContent = fmt(0);
            const io = watch(b, on => {
                if (!on) return;
                io.disconnect();
                const t0 = performance.now(), run = now => {
                    const p = Math.min(1, (now - t0) / 1200);
                    b.textContent = p < 1 ? fmt(end * (1 - Math.pow(1 - p, 3))) : final;
                    if (p < 1) requestAnimationFrame(run);
                };
                requestAnimationFrame(run);
            }, 0.6);
        });
    }
})();