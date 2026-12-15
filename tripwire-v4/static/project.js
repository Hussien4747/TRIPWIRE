// The Project tab
const IMPORTANCE = [["V14", 44.5], ["V12", 10.8], ["V10", 8.3], ["V4", 6.4], ["V8", 2.9], ["V17", 2.6], ["V11", 1.9], ["V1", 1.7], ["V18", 1.7], ["V3", 1.6]];

document.getElementById("dotGrid").innerHTML = Array.from({ length: 600 }, (_, i) => `<i${i === 301 ? ' class="fraud"' : ""}></i>`).join("");

document.getElementById("importance").innerHTML = IMPORTANCE.map(([name, share]) =>
    `<li><span>${name}</span><i><b style="width:${(share / IMPORTANCE[0][1]) * 100}%"></b></i><em>${share}%</em></li>`).join("");

(function renderReport() {
    const box = document.getElementById("report");
    const models = window.RESULTS?.models;
    if (!models?.length) {
        box.innerHTML = `<p class="sub-text">No results yet. Run the Colab cell, then replace <code>static/results.js</code> with the downloaded file.</p>`;
        return;
    }
    const pct = v => `${(v * 100).toFixed(1)}%`;
    const best = models.reduce((a, b) => (b.pr_auc > a.pr_auc ? b : a));
    box.innerHTML = `<p class="sub-text">Test set: ${window.RESULTS.test_rows.toLocaleString()} transactions, ${window.RESULTS.test_frauds} fraud. Click a model to see its confusion matrix.</p>
        <div class="table-scroll"><table class="models"><thead><tr><th>Model</th><th>Precision</th><th>Recall</th><th>F1</th><th>PR-AUC</th></tr></thead><tbody></tbody></table></div>
        <div id="matrix"></div>`;
    const body = box.querySelector("tbody");
    const show = model => {
        const [[tn, fp], [fn, tp]] = model.matrix;
        document.getElementById("matrix").innerHTML = `<h3></h3><div class="matrix">
            <div class="good"><b>${tp.toLocaleString()}</b>fraud caught</div>
            <div class="bad"><b>${fn.toLocaleString()}</b>fraud missed</div>
            <div class="bad"><b>${fp.toLocaleString()}</b>good charges blocked</div>
            <div class="good"><b>${tn.toLocaleString()}</b>good charges approved</div></div>`;
        document.querySelector("#matrix h3").textContent = model.name;
        [...body.rows].forEach((row, i) => row.classList.toggle("picked", models[i] === model));
    };
    models.forEach(model => {
        const row = body.insertRow();
        row.tabIndex = 0;
        [model.name + (model === best ? " (best PR-AUC)" : ""), pct(model.precision), pct(model.recall), pct(model.f1), pct(model.pr_auc)]
            .forEach(text => { row.insertCell().textContent = text; });
        row.onclick = () => show(model);
        row.onkeydown = e => { if (e.key === "Enter") show(model); };
    });
    show(best);
})();

// Landing page: headline numbers and the "accuracy lies" comparison, both from results.js
(function renderLanding() {
    const R = window.RESULTS;
    const best = R?.models?.length ? R.models.reduce((a, b) => (b.pr_auc > a.pr_auc ? b : a)) : null;
    const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`;
    const num = n => n.toLocaleString("en-US");

    const stats = [["283,726", "unique card transactions"], ["473", "of them fraud (0.17%)"]];
    if (best) stats.push([pct(best.pr_auc), `PR-AUC, ${best.name}`], [pct(best.recall), "of test-set fraud caught"]);
    document.getElementById("lpStats").innerHTML = stats.map(([value, label]) => `<div><b>${value}</b><span>${label}</span></div>`).join("");

    const box = document.getElementById("lpVersus");
    if (!best) { box.hidden = true; return; }
    const [[tn, fp], [fn, tp]] = best.matrix;
    const total = R.test_rows, frauds = R.test_frauds;
    const cards = [
        { cls: "bad", title: "Approve everything", caught: 0, accuracy: (total - frauds) / total, blocked: 0 },
        { cls: "good", title: `Tripwire (${best.name})`, caught: tp, accuracy: (tn + tp) / total, blocked: fp }
    ];
    box.innerHTML = cards.map(c => `
        <div class="lp-v ${c.cls}">
            <h3>${c.title}</h3>
            <div class="big">${num(c.caught)}<small> of ${num(frauds)} fraud caught</small></div>
            <div class="lp-bar"><i style="width:${(c.caught / frauds) * 100}%"></i></div>
            <dl>
                <div><dt>Accuracy</dt><dd>${pct(c.accuracy, 2)}</dd></div>
                <div><dt>Fraud missed</dt><dd>${num(frauds - c.caught)}</dd></div>
                <div><dt>Good customers blocked</dt><dd>${num(c.blocked)}</dd></div>
            </dl>
        </div>`).join("");
})();