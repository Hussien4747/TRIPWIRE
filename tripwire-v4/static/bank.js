// The bank's side of a suspicious charge: hold it, ask the customer, let an analyst decide.
// Below REVIEW_LINE a charge is approved, at or above the wire it is declined, in between it is held.
const REVIEW_LINE = 0.10;

const $ = id => document.getElementById(id);
const money = n => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const wireNow = () => parseFloat(slider.value);

// blend two sample rows to get transactions that are neither clearly good nor clearly bad
function blend(a, b, t, amount) {
    const row = SAMPLES[a].map((v, k) => +(v + (SAMPLES[b][k] - v) * t).toFixed(4));
    row[0] = Math.round(row[0]);
    row[29] = amount;
    return row;
}
SAMPLES.odd = blend("legit", "fraud", 0.44, 2450);

function stateOf(item) {
    if (item.decision) return item.decision;
    if (item.prob >= wireNow()) return "declined";
    return item.prob >= REVIEW_LINE ? "held" : "approved";
}

let current = null;

// ---------- the slip, the card and the phone ----------
function paintCurrent(print) {
    const state = stateOf(current);
    const box = $("resultBox");
    const declined = state === "declined";
    box.classList.toggle("over", declined);
    box.classList.toggle("held", state === "held");
    asciiThreatMode = declined;
    document.body.classList.toggle("threat-active", declined);
    vCard.classList.remove("state-legit", "state-fraud", "state-held");
    vCard.classList.add({ approved: "state-legit", declined: "state-fraud", held: "state-held" }[state]);
    $("vcardStatus").textContent = { approved: "VERIFIED • APPROVED", declined: "CARD FROZEN • BLOCKED", held: "ON HOLD" }[state];
    $("verdictBanner").className = "verdict-banner " + ({ approved: "legit", declined: "fraud", held: "held" }[state]);
    $("statusBadge").textContent = { approved: "Approved", declined: "Declined", held: "Held" }[state];
    $("verdictSub").textContent = current.by
        ? `Decided by the ${current.by}`
        : state === "held" ? "Waiting for the customer or an analyst"
        : declined ? `Risk is at or above the ${wireNow().toFixed(2)} wire` : `Cleared under the review line`;
    if (print) {
        const panel = box.closest(".result-panel");
        panel.classList.remove("printing");
        void panel.offsetWidth;
        panel.classList.add("printing");
    }
    if (state !== "held") $("phone").hidden = true;
}

const printSlip = renderVerdict;
renderVerdict = function (prob, threshold, execMs, features) {
    printSlip(prob, threshold, execMs, features);
    const isNew = execMs !== null;
    if (isNew) {
        // reuse the ledger row when this charge came from a batch, so one decision covers both
        current = batchRows.find(r => r.vals.every((v, i) => v === features[i])) || { vals: features, prob };
    }
    if (!current) return;
    paintCurrent(false);
    if (isNew && stateOf(current) === "held") {
        $("smsAmount").textContent = money(current.vals[29]);
        $("phone").hidden = false;
    }
};

function decide(item, decision, by) {
    item.decision = decision;
    item.by = by;
    if (item === current) paintCurrent(true);
    playFeedbackTone(decision);
    renderCost();
}
$("smsYes").onclick = () => decide(current, "approved", "customer");
$("smsNo").onclick = () => decide(current, "declined", "customer");
$("phoneClose").onclick = () => { $("phone").hidden = true; };

// ---------- what the wire costs ----------
function renderCost() {
    const labelled = batchRows.filter(r => r.label === 0 || r.label === 1);
    $("costBox").hidden = !batchRows.length;
    const missed = labelled.filter(r => r.label === 1 && stateOf(r) === "approved");
    const blocked = labelled.filter(r => r.label === 0 && stateOf(r) === "declined");
    const sum = list => list.reduce((total, r) => total + r.vals[29], 0);
    const known = labelled.length > 0;
    $("costMissed").textContent = known ? missed.length : "–";
    $("costBlocked").textContent = known ? blocked.length : "–";
    $("costMissedAmt").textContent = known ? `${money(sum(missed))} lost` : "needs a Class column";
    $("costBlockedAmt").textContent = known ? `${money(sum(blocked))} refused` : "needs a Class column";
    $("costHeld").textContent = batchRows.filter(r => stateOf(r) === "held").length;
    const simulated = ($("csvFile").files[0]?.name || "").startsWith("tripwire_sample_ledger");
    $("costNote").textContent = !known ? "Upload a ledger with a Class column (1 = fraud) to count mistakes."
        : simulated ? "Simulated ledger built from a few samples. These counts show the idea, not the model's accuracy."
        : `Counted against the Class column of your file (${labelled.length} labelled rows).`;
}

const scanLedger = processCsvLedgerText;
processCsvLedgerText = function (text) {
    scanLedger(text);
    renderCost();
};
slider.addEventListener("input", renderCost);