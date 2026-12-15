// Living background: faint tripwires that sway, with a red signal running along one now and then.
// When the demo blocks a fraud (body.threat-active) the wires turn red and the signals speed up.
(function () {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cv = document.createElement("canvas");
    cv.className = "fx-bg";
    cv.setAttribute("aria-hidden", "true");
    document.body.prepend(cv);
    const ctx = cv.getContext("2d");
    const LINES = 9, STEP = 16;
    let W = 0, H = 0, pulses = [], nextPulse = 600, last = performance.now();

    const size = () => {
        const dpr = Math.min(2, devicePixelRatio || 1);
        W = innerWidth; H = innerHeight;
        cv.width = W * dpr; cv.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const yAt = (i, x, t) => ((i + 1) / (LINES + 1)) * H + Math.sin(x * 0.004 + t * 0.0004 * (1 + i * 0.07) + i * 1.7) * (10 + (i % 3) * 5);

    function draw(t, dt) {
        const threat = document.body.classList.contains("threat-active");
        ctx.clearRect(0, 0, W, H);
        ctx.lineWidth = 1;
        ctx.strokeStyle = threat ? "rgba(194, 51, 18, 0.2)" : "rgba(21, 24, 29, 0.09)";
        for (let i = 0; i < LINES; i++) {
            ctx.beginPath();
            for (let x = 0; x <= W + STEP; x += STEP) x ? ctx.lineTo(x, yAt(i, x, t)) : ctx.moveTo(x, yAt(i, x, t));
            ctx.stroke();
        }
        if (reduce) return;
        nextPulse -= dt;
        if (nextPulse <= 0) {
            pulses.push({ line: Math.floor(Math.random() * LINES), x: -120 });
            nextPulse = threat ? 700 : 2500 + Math.random() * 2500;
        }
        pulses = pulses.filter(p => (p.x += dt * 0.42) < W + 120);
        pulses.forEach(p => {
            ctx.beginPath();
            for (let x = p.x - 120; x <= p.x; x += 8) x > p.x - 120 ? ctx.lineTo(x, yAt(p.line, x, t)) : ctx.moveTo(x, yAt(p.line, x, t));
            ctx.strokeStyle = "rgba(194, 51, 18, 0.5)"; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = "rgba(194, 51, 18, 0.8)";
            ctx.beginPath(); ctx.arc(p.x, yAt(p.line, p.x, t), 3.5, 0, 7); ctx.fill();
        });
    }

    function frame(now) {
        const dt = Math.min(64, now - last);
        last = now;
        if (!document.hidden) draw(now, dt);
        requestAnimationFrame(frame);
    }

    size();
    addEventListener("resize", () => { size(); if (reduce) draw(0, 0); });
    if (reduce) draw(0, 0); else requestAnimationFrame(frame);
})();