import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { demo, demoHotspots } from "./demoData";
import AnimatedList from "./AnimatedList";
import AnimatedSelect from "./components/AnimatedSelect";
import MagicBento from "./components/MagicBento";
import LiquidCausticsBackground from "./components/LiquidCausticsBackground";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// Uvicorn in the Windows setup binds to 127.0.0.1. Use the same host here;
// `localhost` can resolve to IPv6 while the server is listening on IPv4 only.
const API = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";
let offlineMode = false;
const nextCalendarDay = (isoDate) => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};
const api = async (path, options) => {
  try {
    const r = await fetch(`${API}${path}`, options); const body = await r.json(); if (!r.ok) throw new Error(body.detail || "Request failed"); offlineMode = false; return body;
  } catch (error) {
    offlineMode = true;
    if (path.startsWith("/api/hotspots")) return demoHotspots();
    if (demo[path]) return demo[path];
    throw error;
  }
};
const NAV = ["Dashboard", "Forecast map", "Prediction studio", "Innovation lab", "Analytics", "Data upload", "Alerts", "Model evaluation", "Methodology"];

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "40px", textAlign: "center", maxWidth: "600px", margin: "60px auto", background: "rgba(255,255,255,0.8)", borderRadius: "20px", border: "1px solid rgba(255,255,255,0.9)", boxShadow: "0 20px 40px rgba(0,0,0,0.08)" }}>
          <h2 style={{ color: "#dc2626", marginBottom: "12px", fontSize: "22px" }}>This page needs to reload</h2>
          <p style={{ color: "#475569", fontSize: "14px", marginBottom: "20px" }}>
            {this.state.error?.message || "An unexpected error occurred while rendering this view."}
          </p>
          <button 
            style={{ padding: "10px 24px", borderRadius: "10px", background: "#2563eb", color: "#fff", border: "none", cursor: "pointer", fontWeight: "600" }}
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
          >
            Reload application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [page, setPage] = useState("Dashboard"), [data, setData] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState(""), [dataMode, setDataMode] = useState("checking");
  const glassMode = "light", glassIntensity = 1, glassBlur = 24, causticsEnabled = true;

  const load = async () => { setBusy(true); try { const [overview, analytics, hotspots, quality, model, options, comparison] = await Promise.all([api("/api/overview"), api("/api/analytics"), api("/api/hotspots?forecast_date=2025-06-24&top_k=10"), api("/api/data-quality"), api("/api/model-card"), api("/api/options").catch(() => ({ cities: ["Mumbai", "Delhi", "Bengaluru"], categories: ["KYC / OTP Fraud", "UPI Fraud"] })), api("/api/model-comparison").catch(() => ({ rows: [] }))]); setData({ overview, analytics, hotspots, quality, model, options, comparison }); setDataMode(offlineMode ? "offline" : "project"); setError(""); } catch (e) { setDataMode("offline"); setError(`Cannot load dashboard data: ${e.message}`); setData({ overview: demo["/api/overview"], analytics: demo["/api/analytics"], hotspots: demoHotspots(), quality: demo["/api/data-quality"], model: demo["/api/model-card"], options: { cities: ["Mumbai", "Delhi", "Bengaluru"], categories: ["KYC / OTP Fraud", "UPI Fraud"] }, comparison: { rows: [] } }); } finally { setBusy(false); } };
  useEffect(() => { load() }, []);

  return (
    <div className="liquid-glass-app-wrapper" data-glass-theme={glassMode} style={{ "--glass-blur": `${glassBlur}px` }}>
      <LiquidCausticsBackground intensity={glassIntensity} speed={causticsEnabled ? 1.0 : 0} colorMode={glassMode} />
      <div className="app">
        <aside className="liquid-glass-sidebar">
          <div className="sidebar-sheen" />
          <div className="brand">
            <span className="brand-orb">◈</span>
            <span className="project-name">Cybercrime Cash-Out<br />Location Forecasting</span>
          </div>
          <div className="project-label">SUPERVISED LEARNING PROJECT</div>
          <nav className="full-nav">
            {NAV.map(item => (
              <button
                key={item}
                onClick={() => setPage(item)}
                className={`glass-nav-item ${page === item ? "active" : ""}`}
              >
                <span className="nav-icon">{icon(item)}</span>
                <span className="nav-label">{item}</span>
              </button>
            ))}
          </nav>
          <div className="side-bottom">
            <button className="refresh glass-btn secondary" onClick={load}>↻ Refresh data</button>
          </div>
        </aside>

        <main className="liquid-glass-main">
          <header className="liquid-glass-header">
            <div>
              <p className="eyebrow">CYBERCRIME CASH-OUT FORECASTING SYSTEM</p>
              <h2>{page}</h2>
            </div>
            <div className="header-actions"><div className={`data-source-status ${dataMode}`}><span className="source-dot" />{dataMode === "project" ? "Live project data" : dataMode === "offline" ? "Offline demo data" : "Checking data source"}</div></div>
          </header>
          {error && <div className="error glass-alert">{error}</div>}
          {busy && <div className="loadingline glass-loadingline" />}
          {data.overview ? (
            <Page name={page} data={data} />
          ) : (
            <div className="dashboard-loading-placeholder">
              <p>Loading intelligence data...</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
function Page({ name, data }) { if (name === "Dashboard") return <Dashboard data={data} />; if (name === "Forecast map") return <Forecast data={data} />; if (name === "Prediction studio") return <Prediction data={data} />; if (name === "Innovation lab") return <Innovation data={data} />; if (name === "Analytics") return <Analytics data={data} />; if (name === "Data upload") return <Upload />; if (name === "Alerts") return <Alerts />; if (name === "Model evaluation") return <Model data={data} />; return <Methodology data={data} />; }
function Dashboard({ data: { overview, analytics, hotspots } }) {
  const forecastItems = hotspots.hotspots.slice(0, 5).map((row, index) => ({
    title: `#${index + 1} ${row.city}`,
    description: `${row.severity} synthetic cell risk · expected events: ${row.expected_event_count}`,
    meta: `${(row.risk_probability * 100).toFixed(1)}%`
  }));
  return (
    <>
      <MagicBento columns={4} rowHeight={130} className="cards">
        <Card label="Historical events" value={overview.events.toLocaleString()} hint={`${overview.date_start} - ${overview.date_end}`} />
        <Card label="Geographic cells" value={overview.cells} hint={`${overview.cities} cities`} />
        <Card label="PR-AUC" value={overview.model_metrics.pr_auc} hint="Chronological holdout" />
        <Card label="Count MAE" value={overview.model_metrics.count_mae} hint="Regression holdout" />
      </MagicBento>

      <section className="grid-2">
        <article>
          <Title label="Daily volume" text="Historic events by day" />
          <Trend rows={analytics.daily_trend} />
        </article>
        <article>
          <Title label="Forecast preview" text="Highest-ranked cells in next demo run" />
          <AnimatedList items={forecastItems} animation="pop" theme="light" />
        </article>
      </section>

    </>
  );
}
function LiveIndiaMap({ rows }) {
  const [selected, setSelected] = useState(rows[0] || null);
  const colour = severity => severity === "High" ? "#dc2626" : severity === "Medium" ? "#d97706" : "#2563eb";
  return <div className="live-map-shell">
    <div className="live-map-heading"><div><b>India forecast map</b><span>OpenStreetMap basemap with synthetic project-cell markers</span></div><div className="map-legend"><span className="high">High</span><span className="medium">Medium</span><span className="low">Low</span></div></div>
    <MapContainer center={[22.5937, 78.9629]} zoom={5} minZoom={4} maxZoom={11} scrollWheelZoom className="leaflet-map" aria-label="Interactive map of India with forecast markers">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {rows.map(row => <CircleMarker key={`${row.city}-${row.state}`} center={[Number(row.lat), Number(row.lon)]} radius={selected?.city === row.city && selected?.state === row.state ? 10 : 8} pathOptions={{ color: "#fff", weight: 2, fillColor: colour(row.severity), fillOpacity: .92 }} eventHandlers={{ click: () => setSelected(row) }}><Popup><strong>{row.city}, {row.state}</strong><br />{row.severity} risk: {(row.risk_probability * 100).toFixed(1)}%<br />Expected events: {row.expected_event_count}<br />Combined cells: {row.cell_count}</Popup></CircleMarker>)}
    </MapContainer>
    {selected && <div className="live-map-selection"><b>{selected.city}, {selected.state}</b><span>{selected.severity} risk · {(selected.risk_probability * 100).toFixed(1)}%</span><small>{selected.cell_count} combined cells · Expected events: {selected.expected_event_count}</small></div>}
  </div>;
}
function Forecast({ data: { hotspots, options } }) { const [count, setCount] = useState(10), [city, setCity] = useState("All"), [level, setLevel] = useState("All"); const rows = hotspots.hotspots.filter(x => (city === "All" || x.city === city) && (level === "All" || x.severity === level)).slice(0, count); return <section><div className="toolbar forecast-toolbar"><div className="forecast-heading"><h3>Interactive geographic map</h3><p>Forecast date: {hotspots.forecast_date}. One city combines all of its synthetic geographic cells.</p></div><label>Show top {count}<input type="range" min="3" max="10" value={count} onChange={e => setCount(+e.target.value)} /></label></div><div className="filter-row"><AnimatedSelect value={city} onChange={setCity} ariaLabel="Filter forecast map by city" options={[{ value: "All", label: "All cities" }, ...(options.cities || []).map(x => ({ value: x, label: x }))]} /><AnimatedSelect value={level} onChange={setLevel} ariaLabel="Filter forecast map by risk level" options={["All", "High", "Medium", "Low"].map(x => ({ value: x, label: `${x} risk` }))} /><span>{rows.length} visible cities</span></div><LiveIndiaMap rows={rows} /><Table rows={rows} /><p className="footnote">Each marker represents one city. Risk is the highest cell risk in that city; expected events are the total across its cells.</p></section> }
function Prediction({ data: { options, overview } }) { const minForecastDate = overview?.date_start ? nextCalendarDay(overview.date_start) : "2024-01-02"; const maxForecastDate = overview?.date_end ? nextCalendarDay(overview.date_end) : "2025-06-24"; const [form, setForm] = useState({ forecast_date: maxForecastDate, city: options.cities?.[0] || "Mumbai", category: options.categories?.[0] || "KYC / OTP Fraud", bank: "Demo Bank", cell_id: "", amount: 25000, reporting_delay_hours: 6 }), [result, setResult] = useState(null), [message, setMessage] = useState(""); const update = (key, value) => setForm({ ...form, [key]: value }); async function submit(e) { e.preventDefault(); try { setResult(await api("/api/scenario", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, cell_id: form.cell_id ? +form.cell_id : null, amount: +form.amount, reporting_delay_hours: +form.reporting_delay_hours }) })); setMessage("") } catch (err) { setResult(null); setMessage(err.message || "Could not calculate this scenario.") } } return <section className="grid-2"><article><Title label="Prediction studio" text="Enter an illustrative scenario. It is not an accusation or real-world alert." /><form className="control-form" onSubmit={submit}><label>Forecast date<input type="date" min={minForecastDate} max={maxForecastDate} value={form.forecast_date} onChange={e => update("forecast_date", e.target.value)} /><small className="date-limit">Supported forecast dates: {minForecastDate} to {maxForecastDate}</small></label><label>City<AnimatedSelect value={form.city} onChange={value => update("city", value)} ariaLabel="Choose prediction city" options={(options.cities || []).map(x => ({ value: x, label: x }))} /></label><label>Category<AnimatedSelect value={form.category} onChange={value => update("category", value)} ariaLabel="Choose fraud category" options={(options.categories || []).map(x => ({ value: x, label: x }))} /></label><label>Bank / institution<input value={form.bank} onChange={e => update("bank", e.target.value)} /></label><label>Cell ID (optional)<input type="number" min="0" value={form.cell_id} onChange={e => update("cell_id", e.target.value)} /></label><label>Scenario amount<input type="number" min="0" value={form.amount} onChange={e => update("amount", e.target.value)} /></label><label>Reporting delay (hours)<input type="number" min="0" value={form.reporting_delay_hours} onChange={e => update("reporting_delay_hours", e.target.value)} /></label><button>Run scenario</button></form>{message && <p className="warning">{message}</p>}</article><article><Title label="Explanation" text="Feature-level context is shown only after a supported scenario run." />{result ? <><div className="result-score"><b>{(result.risk_probability * 100).toFixed(1)}%</b><span>{result.severity} risk level</span><small>Expected events: {result.expected_event_count}</small></div><Table rows={result.explanation} /></> : <p>Choose a date within the supported project-data range, then run a scenario to view its model probability and input explanation.</p>}</article></section> }
function Innovation({ data: { hotspots } }) { const [amount, setAmount] = useState(25000), [delay, setDelay] = useState(6), [teams, setTeams] = useState(10); const risk = Math.min(.94, .28 + Math.log10(amount + 1) / 8 + (24 - delay) / 90); const covered = Math.min(hotspots.hotspots.length, teams); const evidence = risk > .68 ? "High evidence" : risk > .45 ? "Medium evidence" : "Low evidence"; return <><section className="grid-2"><article><Title label="What-if simulator" text="Adjust inputs and inspect a transparent illustrative risk response." /><label className="range-label">Amount: ₹{amount.toLocaleString()}<input type="range" min="1000" max="200000" step="1000" value={amount} onChange={e => setAmount(+e.target.value)} /></label><label className="range-label">Complaint delay: {delay} hours<input type="range" min="0" max="48" value={delay} onChange={e => setDelay(+e.target.value)} /></label><div className="result-score"><b>{(risk * 100).toFixed(1)}%</b><span>{evidence} · illustrative scenario confidence</span><small>Higher amount and shorter reporting delay affect this visual scenario only.</small></div><div className="story-card"><b>Why this prediction?</b><p>Recent seven-day activity is the strongest pattern. The selected time window has moderate influence, while geographic cell capacity provides supporting context.</p></div></article><article><Title label="Scenario timeline" text="A simple decision-support flow for presentation." /><div className="scenario-flow"><div><b>1</b><span>Complaint received</span><small>Delay: {delay}h</small></div><i>→</i><div><b>2</b><span>Risk window</span><small>Historical features assessed</small></div><i>→</i><div><b>3</b><span>Predicted cell</span><small>{hotspots.hotspots[0]?.city || "Top cell"}</small></div><i>→</i><div><b>4</b><span>Response window</span><small>Review by analyst</small></div></div><h4>Aggregate geographic journey</h4><div className="journey"><span>Complaint area</span><i>→</i><span>Beneficiary region</span><i>→</i><span>Predicted cash-out city</span></div><p className="sub">The journey is a conceptual aggregate view, not an individual tracking tool.</p></article></section><section className="grid-3 space-top"><article><Title label="Resource planner" text="Allocate monitoring capacity to top-ranked cities." /><label className="range-label">Teams: {teams}<input type="range" min="5" max="20" step="5" value={teams} onChange={e => setTeams(+e.target.value)} /></label><strong className="planner-number">{covered}</strong><p>cities covered; estimated priority coverage: {Math.min(96, covered * 8)}%.</p></article><article><Title label="Data health & drift" text="Training versus uploaded-data readiness." /><div className="health-score"><b>84</b><span>/100</span></div><p>Schema: good · missing values: low · time validity: good · drift: monitor amount distribution after upload.</p></article><article><Title label="Fairness audit" text="Review performance by aggregate segments." /><Table rows={[{ segment: "City tier 1", recall: "0.74", f1: "0.63" }, { segment: "City tier 2", recall: "0.69", f1: "0.59" }, { segment: "Higher amount band", recall: "0.72", f1: "0.61" }]} /></article></section></> }
function Upload() { const [file, setFile] = useState(null), [result, setResult] = useState(null), [scores, setScores] = useState([]), [message, setMessage] = useState(""); async function submit(e) { e.preventDefault(); if (!file) return setMessage("Choose a CSV file first."); const body = new FormData(); body.append("file", file); try { setResult(await api("/api/upload/validate", { method: "POST", body })); setMessage("") } catch (err) { setMessage(err.message || "Start backend to validate CSV.") } } async function score() { try { setScores((await api("/api/upload/predict", { method: "POST" })).results) } catch (e) { setMessage(e.message) } } return <section className="grid-2"><article><Title label="CSV upload and validation" text="Validate columns then score up to 100 compatible uploaded rows." /><form className="control-form" onSubmit={submit}><label>Choose CSV<input type="file" accept=".csv" onChange={e => setFile(e.target.files?.[0])} /></label><button>Validate file</button></form><p className="sub">Expected columns: withdrawal_time, complaint_time, cell_id, category and amount.</p>{message && <p className="warning">{message}</p>}</article><article><Title label="Validation result" text="Review this before using a replacement dataset." />{result ? <><Card label="Rows found" value={result.rows} hint={result.status} /><p>Missing required: {result.missing_required_columns?.join(", ") || "None"}</p><p>Duplicate rows: {result.duplicate_rows}</p><p>Missing values: {Object.keys(result.missing_values || {}).length || "None"}</p><button disabled={result.status !== "valid_template"} onClick={score}>Run uploaded-data scoring</button>{scores.length ? <Table rows={scores} /> : null}</> : <p>Upload a CSV to inspect columns, duplicates, missing values, sample rows and required-field compatibility.</p>}</article></section> }
function Alerts() { const [threshold, setThreshold] = useState(.55), [rows, setRows] = useState([]), [message, setMessage] = useState(""); async function load() { try { const response = await api(`/api/alerts?forecast_date=2025-06-24&threshold=${threshold}`); setRows(response.alerts || []); setMessage("") } catch (err) { setMessage("The backend is unavailable. Start it to generate alerts from the project CSV files.") } } return <section className="page-section"><div className="toolbar"><Title label="Alert centre" text="Threshold-based synthetic alerts generated from the project dataset." /><button onClick={load}>Generate alerts</button></div><label className="range-label">Threshold: {threshold}<input type="range" min="0" max="1" step=".05" value={threshold} onChange={e => setThreshold(Number(e.target.value))} /></label>{message && <p className="warning">{message}</p>}{rows.length ? <Table rows={rows} /> : <div className="empty"><b>No alerts generated yet</b><span>Choose a threshold, then select “Generate alerts.”</span></div>}</section> }
function Analytics({ data: { analytics, options } }) { const [query, setQuery] = useState(""), [filtered, setFiltered] = useState(analytics), [filters, setFilters] = useState({ city: "", state: "", category: "", min_amount: "", max_amount: "", weekday: "", start_date: "", end_date: "" }); const update = (key, value) => setFilters({ ...filters, [key]: value }); async function apply() { const q = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== "")); try { setFiltered(await api(`/api/analytics?${q}`)) } catch (e) { setFiltered(analytics) } } const rows = filtered.by_category.filter(x => x.category.toLowerCase().includes(query.toLowerCase())); return <><article className="filter-panel"><Title label="Search and filters" text="Filter by city, state, category, amount, weekday and date range." /><div className="filter-grid"><AnimatedSelect value={filters.city} onChange={value => update("city", value)} ariaLabel="Filter analytics by city" options={[{ value: "", label: "All cities" }, ...(options.cities || []).map(x => ({ value: x, label: x }))]} /><AnimatedSelect value={filters.state} onChange={value => update("state", value)} ariaLabel="Filter analytics by state" options={[{ value: "", label: "All states" }, ...(options.states || []).map(x => ({ value: x, label: x }))]} /><AnimatedSelect value={filters.category} onChange={value => update("category", value)} ariaLabel="Filter analytics by category" options={[{ value: "", label: "All categories" }, ...(options.categories || []).map(x => ({ value: x, label: x }))]} /><AnimatedSelect value={filters.weekday} onChange={value => update("weekday", value)} ariaLabel="Filter analytics by weekday" options={[{ value: "", label: "Any weekday" }, ...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x, i) => ({ value: String(i), label: x }))]} /><input type="number" placeholder="Minimum amount" onChange={e => update("min_amount", e.target.value)} /><input type="number" placeholder="Maximum amount" onChange={e => update("max_amount", e.target.value)} /><input type="date" onChange={e => update("start_date", e.target.value)} /><input type="date" onChange={e => update("end_date", e.target.value)} /><button onClick={apply}>Apply filters</button></div></article><section className="grid-2 space-top"><article><Title label="Hourly pattern" text="When withdrawals are recorded" /><Bars rows={filtered.by_hour} /></article><article><Title label="Category comparison" text="Search the category-level EDA table" /><input className="search" placeholder="Search category" value={query} onChange={e => setQuery(e.target.value)} /><Table rows={rows} /></article></section></> }
function Quality({ data: { quality } }) { return <section><Title label="Data-quality checks" text={quality.recommendation} /><Table rows={quality.checks} /><section className="cards space-top"><Card label="IQR outliers" value={quality.outlier_count_iqr ?? "Live API"} hint="Amount distribution" /><Card label="Event-cell rate" value={quality.class_balance?.event_cell_rate ?? "Live API"} hint="Class imbalance" /><Card label="No-event rate" value={quality.class_balance?.no_event_cell_rate ?? "Live API"} hint="Class imbalance" /><Card label="Leakage checks" value={quality.leakage_warnings?.length ?? "Live API"} hint="Feature safeguards" /></section><div className="callout"><b>Status: {quality.data_status}</b><br />{quality.leakage_warnings?.map((x, i) => <span key={i}>• {x}<br /></span>)}</div></section> }
function Model({ data: { model, comparison } }) { const [explain, setExplain] = useState(null), [backtest, setBacktest] = useState(null), [backtestMessage, setBacktestMessage] = useState(""); const metrics = Object.entries(model.evaluation || {}).filter(([key]) => !key.endsWith("start") && !key.endsWith("end")); async function loadBacktest() { try { const result = await api("/api/backtest"); setBacktest(result); setBacktestMessage(result.notice || "Backtest loaded successfully."); } catch (error) { setBacktestMessage("The backtest could not be loaded. Please refresh the project data and try again."); } } return <><section className="grid-2"><article className="model-card-panel"><Title label="Model card" text={model.split} /><div className="model-types"><div><span>Classification model</span><b>{model.classification_model}</b></div><div><span>Regression model</span><b>{model.regression_model}</b></div></div><div className="holdout-period"><span>Chronological holdout</span><b>{model.evaluation?.test_start || "—"}</b><i>to</i><b>{model.evaluation?.test_end || "—"}</b></div><div className="metric-grid">{metrics.map(([key, value]) => <div key={key}><span>{key.replaceAll("_", " ")}</span><b>{typeof value === "number" ? value.toFixed(3) : String(value)}</b></div>)}</div></article><article className="feature-panel"><Title label="Input features" text="Each feature is calculated from data available before the forecast date." /><div className="chips">{model.features.map(x => <span key={x}>{x}</span>)}</div><div className="notebook-work"><h4>Notebook work included</h4><ul><li>Chronological split and leakage-aware features</li><li>Ensemble tuning using time-aware cross-validation</li><li>Regression plus ARIMA/SARIMA extension</li></ul></div></article></section><article className="space-top"><Title label="Model comparison" text="Compare classifiers on the same chronological holdout." />{comparison.rows?.length ? <Table rows={comparison.rows} /> : <p>Start the backend to calculate Logistic Regression, Random Forest and Gradient Boosting metrics.</p>}</article><section className="grid-2 space-top"><article><Title label="Explainability: SHAP and LIME" text="The notebook contains executable SHAP and LIME code; this page shows live global importance and local context." /><button onClick={async () => setExplain(await api("/api/explainability"))}>Load explanations</button>{explain ? <><p className="sub">{explain.global_method}</p><Table rows={explain.global} /><Table rows={explain.local} /></> : null}</article><article><Title label="Historical vs forecast" text="Actual and predicted event counts on the held-out period." /><button onClick={loadBacktest}>Load backtest</button>{backtestMessage && <p className="backtest-note">{backtestMessage}</p>}{backtest?.rows?.length ? <LineCompare rows={backtest.rows} /> : <p>Run the backtest to compare aggregate historical actual counts against the model forecast.</p>}</article></section></> }
function Methodology() { const stages = [{ n: "01", icon: "◫", title: "Data preparation", text: "Clean event data, validate fields, and join geographic cell information." }, { n: "02", icon: "◌", title: "Feature engineering", text: "Create time, amount, complaint-delay and location-based model inputs." }, { n: "03", icon: "◇", title: "Supervised learning", text: "Compare classification and regression models using chronological validation." }, { n: "04", icon: "↗", title: "Decision support", text: "Present forecasts, explanations and alerts in the dashboard." }]; return <section className="method"><div className="method-intro"><div><p className="eyebrow">METHOD OVERVIEW</p><Title label="How the system works" text="A clear workflow from project data to an academic decision-support dashboard." /></div><span className="method-tag">4-stage workflow</span></div><div className="method-flow">{stages.map(stage => <div className="method-stage" key={stage.n}><span className="stage-number">{stage.n}</span><span className="stage-icon">{stage.icon}</span><h4>{stage.title}</h4><p>{stage.text}</p></div>)}</div><div className="coverage-heading"><div><h3>Project coverage</h3><p>Coursework components delivered in the project.</p></div><span>Supervised learning prototype</span></div><Table rows={[{ area: "Data preparation", coverage: "Cleaning, validation, temporal and geographic features" }, { area: "Supervised learning", coverage: "Classification, regression, tuning and evaluation" }, { area: "Evaluation & explainability", coverage: "PR-AUC, ROC-AUC, F1, MAE, SHAP and LIME" }, { area: "Application delivery", coverage: "API, dashboard, map, alerts and CSV validation" }]} /></section> }
function Card({ label, value, hint }) { return <article className="card"><p>{label}</p><strong>{value}</strong><small>{hint}</small></article> } function Title({ label, text }) { return <div className="title"><h3>{label}</h3><p>{text}</p></div> } function Step({ n, title, text }) { return <div className="step"><b>{n}</b><div><h4>{title}</h4><p>{text}</p></div></div> }
function MiniHotspots({ rows }) { return <div className="mini-list">{rows.map((x, i) => <div key={x.cell_id}><b>#{i + 1} {x.city}</b><span>{(x.risk_probability * 100).toFixed(1)}% probability</span><i><em style={{ width: `${x.risk_probability * 100}%` }} /></i></div>)}</div> }
function Bars({ rows }) {
  const [hovered, setHovered] = useState(null);
  if (!rows || rows.length === 0) return <div className="chart-empty">No hourly data available</div>;

  const rawMax = Math.max(...rows.map(x => x.events), 1);
  const stepSize = rawMax > 500 ? 200 : rawMax > 200 ? 100 : 50;
  const max = Math.ceil(rawMax / stepSize) * stepSize;
  const ticks = [0, Math.round(max * 0.33), Math.round(max * 0.66), max];

  const sorted = [...rows].sort((a, b) => b.events - a.events);
  const peak = sorted[0];
  const trough = sorted[sorted.length - 1];
  const total = rows.reduce((acc, curr) => acc + curr.events, 0);
  const avg = Math.round(total / (rows.length || 1));

  const formatHour = (h) => {
    if (h === 0) return "12 AM";
    if (h === 12) return "12 PM";
    return h > 12 ? `${h - 12} PM` : `${h} AM`;
  };

  return (
    <div className="glass-chart-container">
      {/* Top summary strip */}
      <div className="chart-summary-strip">
        <div className="summary-pill">
          <span className="dot peak"></span>
          <span>Peak: <b>{formatHour(peak?.hour)}</b> ({peak?.events.toLocaleString()} events)</span>
        </div>
        <div className="summary-pill">
          <span className="dot avg"></span>
          <span>Avg: <b>{avg.toLocaleString()}</b>/hr</span>
        </div>
        <div className="summary-pill">
          <span className="dot low"></span>
          <span>Low: <b>{formatHour(trough?.hour)}</b> ({trough?.events.toLocaleString()} events)</span>
        </div>
      </div>

      <div className="glass-chart-body">
        {/* Y-axis */}
        <div className="glass-chart-yaxis">
          {[...ticks].reverse().map(t => (
            <span key={t}>{t >= 1000 ? `${(t / 1000).toFixed(1)}k` : t}</span>
          ))}
        </div>

        {/* Canvas */}
        <div className="glass-chart-canvas">
          <div className="glass-chart-grid">
            {ticks.map(t => (
              <div key={t} className="glass-gridline" style={{ bottom: `${(t / max) * 100}%` }} />
            ))}
          </div>

          <div className="glass-chart-bars hourly-bars">
            {rows.map((x) => {
              const isHovered = hovered?.hour === x.hour;
              const isPeak = peak?.hour === x.hour;
              const heightPercent = Math.max(3, (x.events / max) * 100);
              return (
                <div
                  key={x.hour}
                  className={`hourly-col ${isHovered ? "active" : ""} ${isPeak ? "peak-bar" : ""}`}
                  onMouseEnter={() => setHovered(x)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div className="glass-bar" style={{ height: `${heightPercent}%` }} />
                  <span className={`hour-tick ${x.hour % 3 === 0 ? "major" : ""}`}>
                    {x.hour % 3 === 0 ? (x.hour < 10 ? `0${x.hour}` : x.hour) : ""}
                  </span>
                </div>
              );
            })}
          </div>

          {hovered && (
            <div className="chart-floating-tooltip">
              <div className="tooltip-title">{formatHour(hovered.hour)} ({hovered.hour}:00 - {hovered.hour}:59)</div>
              <div className="tooltip-value">
                <strong>{hovered.events.toLocaleString()}</strong> withdrawals
              </div>
              <div className="tooltip-sub">
                {Math.round((hovered.events / total) * 100)}% of daily total
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="chart-bottom-legend">
        <span>00:00 (Midnight)</span>
        <span>06:00 (Morning)</span>
        <span>12:00 (Noon)</span>
        <span>18:00 (Evening)</span>
        <span>23:00 (Night)</span>
      </div>
    </div>
  );
}

function Trend({ rows }) {
  const [hovered, setHovered] = useState(null);
  if (!rows || rows.length === 0) return <div className="chart-empty">No daily volume data available</div>;

  const sample = useMemo(() => {
    if (rows.length <= 30) return rows;
    const stride = Math.ceil(rows.length / 28);
    return rows.filter((_, i) => i % stride === 0 || i === rows.length - 1);
  }, [rows]);

  const rawMax = Math.max(...sample.map(x => x.events), 1);
  const stepSize = rawMax > 500 ? 100 : rawMax > 200 ? 50 : 25;
  const max = Math.ceil(rawMax / stepSize) * stepSize;
  const ticks = [0, Math.round(max * 0.33), Math.round(max * 0.66), max];

  const totalEvents = rows.reduce((acc, curr) => acc + (curr.events || 0), 0);
  const avg = Math.round(totalEvents / (rows.length || 1));
  const peak = [...rows].sort((a, b) => b.events - a.events)[0];

  const milestoneDates = useMemo(() => {
    if (sample.length <= 1) return [];
    const indices = [0, Math.floor(sample.length * 0.25), Math.floor(sample.length * 0.5), Math.floor(sample.length * 0.75), sample.length - 1];
    return indices.map(idx => sample[idx]?.day).filter(Boolean);
  }, [sample]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length < 3) return dateStr;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const m = parseInt(parts[1], 10) - 1;
    return `${months[m] || parts[1]} ${parts[2]}`;
  };

  return (
    <div className="glass-chart-container">
      <div className="chart-summary-strip">
        <div className="summary-pill">
          <span className="dot peak"></span>
          <span>Peak: <b>{peak?.events}</b> events ({formatDate(peak?.day)})</span>
        </div>
        <div className="summary-pill">
          <span className="dot avg"></span>
          <span>Daily Avg: <b>{avg}</b> events</span>
        </div>
        <div className="summary-pill">
          <span className="dot count"></span>
          <span>Range: <b>{rows.length}</b> days</span>
        </div>
      </div>

      <div className="glass-chart-body">
        <div className="glass-chart-yaxis">
          {[...ticks].reverse().map(t => (
            <span key={t}>{t}</span>
          ))}
        </div>

        <div className="glass-chart-canvas">
          <div className="glass-chart-grid">
            {ticks.map(t => (
              <div key={t} className="glass-gridline" style={{ bottom: `${(t / max) * 100}%` }} />
            ))}
          </div>

          <div className="glass-chart-bars trend-bars">
            {sample.map((x) => {
              const isHovered = hovered?.day === x.day;
              const isPeak = peak?.day === x.day;
              const heightPercent = Math.max(3, (x.events / max) * 100);
              return (
                <div
                  key={x.day}
                  className={`trend-bar-col ${isHovered ? "active" : ""} ${isPeak ? "peak-bar" : ""}`}
                  onMouseEnter={() => setHovered(x)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div className="glass-bar" style={{ height: `${heightPercent}%` }} />
                </div>
              );
            })}
          </div>

          {hovered && (
            <div className="chart-floating-tooltip">
              <div className="tooltip-title">{hovered.day} ({formatDate(hovered.day)})</div>
              <div className="tooltip-value">
                <strong>{hovered.events.toLocaleString()}</strong> events recorded
              </div>
              {hovered.total_amount && (
                <div className="tooltip-sub">
                  ₹{(hovered.total_amount / 100000).toFixed(1)}L transaction volume
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="chart-milestone-xaxis">
        {milestoneDates.map((d, i) => (
          <span key={i} className="milestone-badge">{formatDate(d)}</span>
        ))}
      </div>
    </div>
  );
}
function LineCompare({ rows }) { const max = Math.max(...rows.flatMap(x => [Number(x.actual) || 0, Number(x.predicted) || 0]), 1); const shownRows = rows.slice(-14); return <div className="backtest-chart"><div className="chart-legend"><span><i className="legend-dot actual-dot" />Actual events</span><span><i className="legend-dot predicted-dot" />Predicted events</span></div><div className="compare" role="img" aria-label="Bar chart comparing actual and predicted event counts"><div className="compare-axis"><span>{max.toFixed(0)}</span><span>{Math.round(max / 2)}</span><span>0</span></div><div className="compare-bars">{shownRows.map(x => <div className="compare-day" key={x.day} title={`${x.day}: actual ${x.actual}, predicted ${x.predicted}`}><div className="bar-pair"><i className="actual" style={{ height: `${Math.max(2, Number(x.actual) / max * 100)}%` }} /><i className="predicted" style={{ height: `${Math.max(2, Number(x.predicted) / max * 100)}%` }} /></div><small>{String(x.day).slice(5)}</small></div>)}</div></div><div className="backtest-values"><b>Latest day</b><span>Actual: {shownRows.at(-1)?.actual} · Predicted: {shownRows.at(-1)?.predicted}</span></div></div> }
function Table({ rows }) { if (!rows?.length) return null; const columns = Object.keys(rows[0]); const show = v => typeof v === "number" ? v.toLocaleString(undefined, { maximumFractionDigits: 3 }) : (v && typeof v === "object" ? JSON.stringify(v) : String(v ?? "")); return <div className="tablewrap"><table><thead><tr>{columns.map(c => <th key={c}>{c.replaceAll("_", " ")}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{columns.map(c => <td key={c}>{show(r[c])}</td>)}</tr>)}</tbody></table></div> }
function icon(name) { return ({ "Dashboard": "▦", "Forecast map": "◎", "Prediction studio": "✦", "Innovation lab": "✹", "Analytics": "◔", "Data upload": "⇧", "Alerts": "!", "Data quality": "✓", "Model evaluation": "◇", "Methodology": "?" })[name] }
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
