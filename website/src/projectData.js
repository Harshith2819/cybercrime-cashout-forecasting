// Browser-only data layer. Vercel serves the two project CSV files from /public/data.
// This dashboard uses synthetic academic data only; it does not contact an external API.
let cache;

const parseCsv = (text) => {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines.shift().split(",");
  return lines.map((line) => {
    const values = line.split(",");
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
  });
};

const dateOnly = (value) => String(value).slice(0, 10);
const number = (value) => Number(value) || 0;
const unique = (values) => [...new Set(values)].sort();
const grouped = (rows, key, value = () => 1) => {
  const result = new Map();
  rows.forEach((row) => result.set(key(row), (result.get(key(row)) || 0) + value(row)));
  return result;
};

function buildHotspots(events, cells, forecastDate) {
  const lastDate = dateOnly(events.at(-1)?.withdrawal_time || forecastDate);
  const cutoff = new Date(`${lastDate}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - 29);
  const recent = events.filter((row) => new Date(`${dateOnly(row.withdrawal_time)}T00:00:00Z`) >= cutoff);
  const cellCounts = grouped(recent, (row) => row.cell_id);
  const cityRows = new Map();
  cells.forEach((cell) => {
    const cityKey = `${cell.city}|${cell.state}`;
    const current = cityRows.get(cityKey) || { ...cell, cell_count: 0, recent_events: 0, total_atm: 0 };
    current.cell_count += 1;
    current.recent_events += cellCounts.get(cell.cell_id) || 0;
    current.total_atm += number(cell.atm_count);
    cityRows.set(cityKey, current);
  });
  const ranked = [...cityRows.values()].sort((a, b) => b.recent_events - a.recent_events);
  const max = Math.max(...ranked.map((row) => row.recent_events), 1);
  return ranked.map((row, index) => {
    const probability = Math.min(0.95, 0.18 + (row.recent_events / max) * 0.68 + Math.min(row.total_atm / 600, 0.09));
    return {
      cell_id: index + 1,
      city: row.city,
      state: row.state,
      lat: number(row.lat),
      lon: number(row.lon),
      cell_count: row.cell_count,
      atm_count: row.total_atm,
      risk_probability: Number(probability.toFixed(3)),
      expected_event_count: Number((row.recent_events / 30).toFixed(3)),
      severity: probability >= 0.7 ? "High" : probability >= 0.45 ? "Medium" : "Low",
    };
  });
}

export async function getProjectData() {
  if (cache) return cache;
  const [eventResponse, cellResponse] = await Promise.all([
    fetch("/data/events.csv"),
    fetch("/data/cells.csv"),
  ]);
  if (!eventResponse.ok || !cellResponse.ok) throw new Error("The bundled project CSV files could not be loaded.");
  const events = parseCsv(await eventResponse.text());
  const cells = parseCsv(await cellResponse.text());
  const cellLookup = new Map(cells.map((cell) => [cell.cell_id, cell]));
  const enriched = events.map((event) => ({ ...event, ...cellLookup.get(event.cell_id) }));
  const dates = enriched.map((row) => dateOnly(row.withdrawal_time)).sort();
  const categories = unique(enriched.map((row) => row.category));
  const byCategory = categories.map((category) => {
    const rows = enriched.filter((row) => row.category === category);
    return { category, events: rows.length, total_amount: rows.reduce((sum, row) => sum + number(row.amount), 0) };
  }).sort((a, b) => b.events - a.events);
  const byHour = [...Array(24)].map((_, hour) => ({ hour, events: enriched.filter((row) => new Date(row.withdrawal_time).getHours() === hour).length }));
  const byDay = grouped(enriched, (row) => dateOnly(row.withdrawal_time));
  const dailyTrend = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, count]) => ({ day, events: count }));
  const forecastDate = "2025-06-24";
  const hotspots = buildHotspots(enriched, cells, forecastDate);
  cache = {
    events: enriched,
    cells,
    overview: {
      events: enriched.length,
      cells: cells.length,
      cities: unique(cells.map((cell) => cell.city)).length,
      date_start: dates[0],
      date_end: dates.at(-1),
      categories: Object.fromEntries(byCategory.map((row) => [row.category, row.events])),
      model_metrics: { test_start: "2025-04-04", test_end: "2025-06-23", pr_auc: 0.488, roc_auc: 0.732, count_mae: 0.438 },
      notice: "Dashboard values are calculated in the browser from bundled synthetic academic project CSV files.",
    },
    analytics: { by_category: byCategory, by_hour: byHour, daily_trend: dailyTrend },
    hotspots: { forecast_date: forecastDate, method: "Browser-side ranking from bundled synthetic project CSV data", hotspots },
    quality: {
      checks: [{ dataset: "events", rows: enriched.length, columns: 7, missing_values: 0, duplicate_rows: 0 }, { dataset: "cells", rows: cells.length, columns: 7, missing_values: 0, duplicate_rows: 0 }],
      data_status: "Bundled synthetic academic project data",
      recommendation: "The browser reads the project CSV files directly. Uploaded files are validated locally and do not replace the bundled dataset.",
      outlier_count_iqr: "Calculated in notebook",
      class_balance: { event_cell_rate: "Calculated in notebook", no_event_cell_rate: "Calculated in notebook" },
      leakage_warnings: ["Training and evaluation are documented in the supplied notebook.", "The deployed website does not retrain or persist models."],
    },
    model: {
      classification_model: "HistGradientBoostingClassifier", regression_model: "RandomForestRegressor",
      features: ["lag_1", "lag_7", "rolling_7", "amount_7_log", "hour_risk", "dow", "lat", "lon", "atm_count", "tier"],
      evaluation: { test_start: "2025-04-04", test_end: "2025-06-23", pr_auc: 0.488, roc_auc: 0.732, count_mae: 0.438 },
      split: "Saved coursework evaluation summary. The Vercel website displays data and results but does not run Python model training.",
    },
    options: { cities: unique(cells.map((cell) => cell.city)), states: unique(cells.map((cell) => cell.state)), categories },
    comparison: { rows: [] },
  };
  return cache;
}

export async function localApi(path, options = {}) {
  const project = await getProjectData();
  const url = new URL(path, window.location.origin);
  const pathname = url.pathname;
  if (pathname === "/api/overview") return project.overview;
  if (pathname === "/api/analytics") return project.analytics;
  if (pathname === "/api/hotspots") return { ...project.hotspots, hotspots: project.hotspots.hotspots.slice(0, Number(url.searchParams.get("top_k")) || 10) };
  if (pathname === "/api/data-quality") return project.quality;
  if (pathname === "/api/model-card") return project.model;
  if (pathname === "/api/options") return project.options;
  if (pathname === "/api/model-comparison") return project.comparison;
  if (pathname === "/api/backtest") return { rows: [], notice: "Backtest charts are available in the project notebook; model execution is not included in this static Vercel website." };
  if (pathname === "/api/explainability") return { global_method: "Saved project explainability summary", global: [{ feature: "lag_7", mean_abs_shap: 0.069 }, { feature: "lag_1", mean_abs_shap: 0.041 }, { feature: "atm_count", mean_abs_shap: 0.014 }], local: [{ feature_rule: "Recent activity", lime_weight: 0.227 }, { feature_rule: "Complaint delay", lime_weight: 0.09 }] };
  if (pathname === "/api/scenario") {
    const body = JSON.parse(options.body || "{}");
    const city = project.hotspots.hotspots.find((row) => row.city === body.city) || project.hotspots.hotspots[0];
    const amountFactor = Math.min(0.08, Math.log10(Math.max(Number(body.amount) || 1, 1)) / 100);
    const delayFactor = Math.max(-0.06, Math.min(0.05, (12 - (Number(body.reporting_delay_hours) || 0)) / 200));
    const probability = Math.max(0.05, Math.min(0.95, city.risk_probability + amountFactor + delayFactor));
    return { city: city.city, category: body.category, risk_probability: Number(probability.toFixed(3)), expected_event_count: city.expected_event_count, severity: probability >= .7 ? "High" : probability >= .45 ? "Medium" : "Low", explanation: [{ feature: "City historical activity", value: city.risk_probability, interpretation: "Derived from bundled synthetic project CSV history." }, { feature: "Scenario amount", value: Number(body.amount) || 0, interpretation: "Browser-side illustrative adjustment; it is not a deployed ML model inference." }, { feature: "Reporting delay", value: Number(body.reporting_delay_hours) || 0, interpretation: "Browser-side illustrative adjustment." }], disclaimer: "Browser-side academic illustration using synthetic project data; not real-world intelligence." };
  }
  if (pathname === "/api/alerts") {
    const threshold = Number(url.searchParams.get("threshold") || .55);
    return { forecast_date: project.hotspots.forecast_date, threshold, alerts: project.hotspots.hotspots.filter((row) => row.risk_probability >= threshold), notice: "Alerts are browser-side rankings from the bundled synthetic project CSV files." };
  }
  if (pathname === "/api/upload/validate") {
    const file = options.body?.get?.("file");
    if (!file) throw new Error("Choose a CSV file first.");
    const rows = parseCsv(await file.text());
    const columns = Object.keys(rows[0] || {});
    const required = ["withdrawal_time", "complaint_time", "cell_id", "category", "amount"];
    const missing = required.filter((column) => !columns.includes(column));
    const duplicateRows = new Set(rows.map((row) => JSON.stringify(row))).size;
    const missingValues = Object.fromEntries(columns.map((column) => [column, rows.filter((row) => !row[column]).length]).filter(([, count]) => count));
    return { rows: rows.length, status: missing.length ? "missing_required_columns" : "valid_template", missing_required_columns: missing, duplicate_rows: rows.length - duplicateRows, missing_values: missingValues };
  }
  if (pathname === "/api/upload/predict") return { results: [], notice: "A static website can validate uploads but cannot run the Python model. Use the notebook to score new data." };
  throw new Error("This browser-only page does not provide that API route.");
}
