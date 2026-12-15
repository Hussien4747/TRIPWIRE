// Motion for the Project landing page: headline reveal, the tripwire sweep over the 579 dots,
// a live feed screened by the real model, count-ups, scroll reveals and bar fills.
(function () {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;   // static page for reduced motion
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const onLanding = () => document.body.classList.contains("view-project") && !document.hidden;

    // ---------- 1. headline, word by word ----------
    const h1 = document.querySelector(".lp-hero h1");
    if (h1) {
        let n = 0;
        const wrap = node => {
            if (node.nodeType === 3) {
                const frag = document.createDocumentFragment();
                node.textContent.split(/(\s+)/).forEach(part => {
                    if (!part.trim()) { frag.append(part); return; }
                    const w = document.createElement("span");
                    w.className = "w";
                    w.style.setProperty("--i", n++);
                    w.textContent = part;
                    frag.append(w);
                });
                node.replaceWith(frag);
            } else {
                [...node.childNodes].forEach(wrap);
            }
        };
        [...h1.childNodes].forEach(wrap);
    }

    // ---------- 2. dots pop in diagonally ----------
    const grid = document.getElementById("dotGrid");
    const visual = document.querySelector(".lp-hero-visual");
    const dots = grid ? $$("i", grid) : [];
    dots.forEach((d, k) => d.style.setProperty("--k", k));
    // after the pop-in finishes, drop the entrance animation so it does not replay when "flash" is removed
    setTimeout(() => grid?.classList.add("ready"), 1900);
    grid?.addEventListener("animationend", e => { if (e.target.classList.contains("flash")) e.target.classList.remove("flash"); });

    // ---------- 3. scroll reveal, count-ups, bar fills ----------
    const groups = [".lp-head", ".lp-stats", ".lp-v", ".pipeline li", ".project-row > .card", ".lp-decisions > div", ".lp-try-card", ".lp-foot"];
    const bars = $$(".lp-bar i, .importance b");
    bars.forEach(b => { b.dataset.w = b.style.width; b.style.width = "0"; });

    function countUp(el) {
        const tn = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.nodeValue));
        const m = tn && tn.nodeValue.match(/^(\D*)([\d,]*\.?\d+)([\s\S]*)$/);
        if (!m) return;
        const [, pre, numStr, post] = m;
        const target = parseFloat(numStr.replace(/,/g, ""));
        const dec = (numStr.split(".")[1] || "").length;
        const fmt = v => v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: numStr.includes(",") });
        const t0 = performance.now(), dur = 1300;
        (function step(t) {
            const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
            tn.nodeValue = pre + (p < 1 ? fmt(target * e) : numStr) + post;
            if (p < 1) requestAnimationFrame(step);
        })(t0);
    }

    function play(el) {
        el.classList.add("in");
        $$(".lp-stats b, .lp-v .big, .lp-v dd, .matrix b", el).concat(el.matches(".lp-stats b, .matrix b") ? [el] : []).forEach(countUp);
        $$(".lp-bar i, .importance b", el).forEach(b => { b.style.width = b.dataset.w; });
    }

    const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { play(e.target); io.unobserve(e.target); }
    }), { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });

    groups.forEach(sel => $$(sel).forEach(el => {
        el.classList.add("rv");
        el.style.setProperty("--d", [...el.parentNode.children].indexOf(el) * 90 + "ms");
        io.observe(el);
    }));

    // ---------- 4. the tripwire sweeps the 579 charges ----------
    if (grid && visual) {
        const line = document.createElement("div"); line.className = "scan";
        const tag = document.createElement("div"); tag.className = "scan-tag"; tag.textContent = "Tripped the wire";
        grid.append(line, tag);
        const caption = visual.querySelector(".lp-caption");
        const idle = caption ? caption.lastChild.textContent : "";
        let inView = true;
        new IntersectionObserver(es => { inView = es[0].isIntersecting; }, { threshold: 0.3 }).observe(visual);

        const sweep = () => new Promise(done => {
            const fraud = grid.querySelector(".fraud");
            const order = dots.map(d => ({ d, x: d.offsetLeft })).sort((a, b) => a.x - b.x);
            const width = grid.clientWidth, dur = 3400, t0 = performance.now();
            let at = 0;
            visual.classList.remove("tripped");
            if (caption) caption.lastChild.textContent = " Screening 579 charges...";
            line.style.opacity = 1;
            (function frame(t) {
                const x = Math.min(1, (t - t0) / dur) * (width + 12);
                line.style.transform = `translateX(${x}px)`;
                while (at < order.length && order[at].x <= x) {
                    const d = order[at++].d;
                    d.classList.add("flash");
                    if (d === fraud) {
                        tag.style.left = Math.min(fraud.offsetLeft - 8, width - 120) + "px";
                        tag.style.top = fraud.offsetTop - 30 + "px";
                        visual.classList.add("tripped");
                        if (caption) caption.lastChild.textContent = " Tripped the wire. Blocked.";
                    }
                }
                if (t - t0 < dur) requestAnimationFrame(frame);
                else { line.style.opacity = 0; done(); }
            })(t0);
        });

        (async function loop() {
            await wait(2400);
            for (;;) {
                if (onLanding() && inView) {
                    await sweep();
                    await wait(5200);
                    visual.classList.remove("tripped");
                    if (caption) caption.lastChild.textContent = idle;
                    await wait(600);
                } else {
                    await wait(800);
                }
            }
        })();
    }

    // ---------- 5. live feed, screened by the real XGBoost model ----------
    if (visual && typeof runModelOnRow === "function" && typeof SAMPLES !== "undefined") {
        const feed = document.createElement("div");
        feed.className = "lp-feed";
        feed.innerHTML = `<div class="lp-feed-head"><span class="live-dot"></span> Live screening <em>simulated charges, real model</em></div><ul id="lpFeed"></ul>`;
        visual.append(feed);
        const list = feed.querySelector("ul");
        let id = 9047;

        const makeCharge = () => {
            const r = Math.random();
            const kind = r < 0.14 ? "fraud" : r < 0.26 ? "odd" : "legit";
            const base = kind === "fraud" ? pick([SAMPLES.fraud, SAMPLES.highValueFraud]) : kind === "odd" ? SAMPLES.odd : pick([SAMPLES.legit, SAMPLES.coffeePurchase]);
            const row = base.map(v => v + rand(-0.5, 0.5));
            row[0] = Math.round(rand(0, 170000));
            row[29] = +(kind === "fraud" && Math.random() < 0.5 ? rand(0, 5) : Math.exp(rand(0, kind === "odd" ? 7.8 : 6.5))).toFixed(2);
            return row;
        };

        const push = () => {
            const row = makeCharge();
            const prob = runModelOnRow(row);
            const state = prob >= 0.5 ? "blocked" : prob >= (typeof REVIEW_LINE === "number" ? REVIEW_LINE : 0.1) ? "held" : "approved";
            const li = document.createElement("li");
            li.className = state;
            li.innerHTML = `<span>TXN-${id++}</span><span>$${row[29].toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span><span>${(prob * 100).toFixed(1)}%</span><b>${state}</b>`;
            list.prepend(li);
            while (list.children.length > 5) list.lastElementChild.remove();
        };

        for (let i = 0; i < 4; i++) push();
        setInterval(() => { if (onLanding()) push(); }, 1500);
    }

    // ---------- 6. soft spotlight on cards ----------
    $$(".lp-try-card, .lp-decisions > div, .lp-v, .lp-stats > div").forEach(el => {
        el.addEventListener("pointermove", e => {
            const box = el.getBoundingClientRect();
            el.style.setProperty("--mx", e.clientX - box.left + "px");
            el.style.setProperty("--my", e.clientY - box.top + "px");
        });
    });
})();