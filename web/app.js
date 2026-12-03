const field = (id) => document.getElementById(id);
const { parseDate, calculateAPY, calculateProfit, parseAmount } = APYCalculator;

let mode = "apy";

function today() {
  const now = new Date();
  return parseDate(`${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()}`);
}

function toISODate(date) {
  const y = String(date.getUTCFullYear()).padStart(4, "0");
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseISODate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) throw new Error("Choose a valid end date.");
  return parseDate(`${match[3]}-${match[2]}-${match[1]}`);
}

function formatReadableDate(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function formatPercent(value) {
  return `${(value * 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

function formatNumber(value) {
  return value.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function updatePresetHighlight(days) {
  for (const chip of document.querySelectorAll(".chip")) {
    chip.classList.toggle("is-active", Number(chip.dataset.days) === days);
  }
}

function setMode(nextMode) {
  mode = nextMode;
  const isApy = mode === "apy";

  field("tab-apy").classList.toggle("is-active", isApy);
  field("tab-apy").setAttribute("aria-selected", String(isApy));
  field("tab-profit").classList.toggle("is-active", !isApy);
  field("tab-profit").setAttribute("aria-selected", String(!isApy));

  field("profit-group").hidden = !isApy;
  field("apy-group").hidden = isApy;
  field("result-label").textContent = isApy ? "ANNUALIZED RETURN (APY)" : "ESTIMATED NET PROFIT";

  calculate();
}

function calculate(event) {
  if (event) event.preventDefault();
  const start = today();
  field("start-label").textContent = `From today (${formatReadableDate(start)})`;
  field("end").min = toISODate(new Date(start.getTime() + 86400000));

  const resultBox = document.querySelector(".result");
  const errorEl = field("error");
  const metricsEl = field("metrics");

  try {
    const end = parseISODate(field("end").value);
    const principal = parseAmount(field("principal").value);
    const days = (end - start) / 86400000;
    updatePresetHighlight(days);

    if (mode === "apy") {
      const profit = parseAmount(field("profit").value);
      const { apy, periodReturn } = calculateAPY(start, end, principal, profit);
      if (!Number.isFinite(apy * 100)) throw new Error("The annualized return is too large to display.");

      field("result-value").textContent = formatPercent(apy);
      field("metric-days").textContent = `${days.toLocaleString("en-GB")} days`;
      field("metric-return").textContent = formatPercent(periodReturn);
      field("metric-total").textContent = formatNumber(principal + profit);
    } else {
      const apyPercent = parseAmount(field("apy-input").value);
      const { profit, periodReturn, finalValue } = calculateProfit(start, end, principal, apyPercent / 100);

      field("result-value").textContent = formatNumber(profit);
      field("metric-days").textContent = `${days.toLocaleString("en-GB")} days`;
      field("metric-return").textContent = formatPercent(periodReturn);
      field("metric-total").textContent = formatNumber(finalValue);
    }

    resultBox.classList.remove("has-error");
    errorEl.hidden = true;
    errorEl.textContent = "";
    metricsEl.hidden = false;
  } catch (error) {
    updatePresetHighlight(null);
    resultBox.classList.add("has-error");
    field("result-value").textContent = "—";
    errorEl.hidden = false;
    errorEl.textContent = error.message;
    metricsEl.hidden = true;
  }
}

field("end").value = toISODate(new Date(today().getTime() + 365 * 86400000));

for (const btn of document.querySelectorAll(".mode-btn")) {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
}

for (const chip of document.querySelectorAll(".chip")) {
  chip.addEventListener("click", () => {
    const days = Number(chip.dataset.days);
    field("end").value = toISODate(new Date(today().getTime() + days * 86400000));
    calculate();
  });
}

field("calculator").addEventListener("input", calculate);
field("calculator").addEventListener("submit", calculate);
window.addEventListener("focus", calculate);
calculate();
