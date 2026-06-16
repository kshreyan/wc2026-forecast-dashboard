
const state = {
  data: null,
  filtered: [],
  filters: { search: "", group: "", status: "", confidence: "" }
};

const $ = (id) => document.getElementById(id);
const pct = (v) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v))) ? "—" : `${Number(v).toFixed(1)}%`;
const safe = (v) => (v === null || v === undefined || v === "") ? "—" : v;

function readableResult(v) {
  const map = { home_win: "Home Win", away_win: "Away Win", draw: "Draw" };
  return map[v] || v || "—";
}

function dateLabel(dateString) {
  if (!dateString) return "Date TBA";
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function loadGroupOptions(groups) {
  const groupFilter = $("groupFilter");
  groups.forEach(g => {
    const opt = document.createElement("option");
    opt.value = g;
    opt.textContent = `Group ${g}`;
    groupFilter.appendChild(opt);
  });
}

function setKpis(meta) {
  $("totalMatches").textContent = meta.total_matches;
  $("predictedMatches").textContent = meta.predicted_matches;
  $("marketMatches").textContent = meta.market_matches;
  $("modelVersion").textContent = meta.model_version;
  $("generatedAt").textContent = `Generated at: ${meta.generated_at || "not provided"}`;
}

function setFeatured(matches) {
  const candidates = matches
    .filter(m => m.status === "scheduled" && m.predicted_exact_score)
    .sort((a, b) => (Number(b.confidence || 0) - Number(a.confidence || 0)));
  const m = candidates[0] || matches.find(x => x.predicted_exact_score) || matches[0];
  if (!m) return;
  $("featuredMatch").innerHTML = `
    <div class="teams">${m.home_flag || ""} ${m.home_team}<br><span class="muted">vs</span><br>${m.away_flag || ""} ${m.away_team}</div>
    <div class="score">${safe(m.predicted_exact_score)}</div>
    <div class="details">
      ${dateLabel(m.date)} • Group ${safe(m.group)}<br>
      Predicted result: <strong>${readableResult(m.predicted_result)}</strong><br>
      Confidence: <strong>${pct(m.confidence_pct)}</strong>
    </div>
  `;
}

function renderBarChart(containerId, matches, valueKey, type = "confidence") {
  const el = $(containerId);
  const top = matches
    .filter(m => m.status === "scheduled" && m[valueKey] !== null && m[valueKey] !== undefined)
    .sort((a,b) => Number(b[valueKey] || 0) - Number(a[valueKey] || 0))
    .slice(0, 8);

  el.innerHTML = top.map(m => {
    const value = Number(m[valueKey] || 0);
    const label = `${m.home_team} vs ${m.away_team}`;
    return `
      <div class="bar-row" title="${label}">
        <div class="bar-label">${label}</div>
        <div class="bar-shell"><div class="bar-fill ${type === "upset" ? "upset" : ""}" style="width:${Math.max(2, Math.min(100, value))}%"></div></div>
        <div class="bar-value">${value.toFixed(1)}%</div>
      </div>
    `;
  }).join("");
}

function probabilityRows(m) {
  const homePct = Number(m.final_home_win_pct || 0);
  const drawPct = Number(m.final_draw_pct || 0);
  const awayPct = Number(m.final_away_win_pct || 0);
  const max = Math.max(homePct, drawPct, awayPct);

  const row = (label, value, cls) => `
    <div class="prob-row">
      <span>${label}</span>
      <div class="prob-track">
        <div class="prob-bar ${value === max ? "win" : cls}" style="width:${Math.max(0, Math.min(100, value))}%"></div>
      </div>
      <span>${value ? value.toFixed(1) + "%" : "—"}</span>
    </div>
  `;

  if (!m.predicted_exact_score) {
    return `<div class="prob-row"><span>Model</span><div class="prob-track"><div class="prob-bar" style="width:0%"></div></div><span>—</span></div>`;
  }

  return `
    ${row("Home", homePct, "")}
    ${row("Draw", drawPct, "draw")}
    ${row("Away", awayPct, "")}
  `;
}

function scorelineDetails(m) {
  if (!m.top_scorelines || !m.top_scorelines.length) return "";
  return `
    <details class="scorelines">
      <summary>Top scoreline alternatives</summary>
      <div class="score-chip-wrap">
        ${m.top_scorelines.map(s => `<span class="score-chip">${s.score} • ${pct(s.prob)}</span>`).join("")}
      </div>
    </details>
  `;
}

function matchCard(m) {
  const completed = m.status === "completed";
  const scoreLabel = completed ? "Actual score" : "Predicted exact score";
  const scoreValue = completed
    ? `${safe(m.actual_home_score)}-${safe(m.actual_away_score)}`
    : safe(m.predicted_exact_score);

  const badge = completed
    ? `<span class="badge completed">Completed</span>`
    : (m.market_available ? `<span class="badge market">Market enhanced</span>` : `<span class="badge">Model forecast</span>`);

  return `
    <article class="match-card">
      <div class="match-meta">
        <span>${dateLabel(m.date)} • Group ${safe(m.group)}</span>
        ${badge}
      </div>

      <div class="teams-line">
        <div class="team">
          <span class="team-flag">${m.home_flag || ""}</span>
          <span class="team-name">${m.home_team}</span>
        </div>
        <span class="vs">VS</span>
        <div class="team away">
          <span class="team-flag">${m.away_flag || ""}</span>
          <span class="team-name">${m.away_team}</span>
        </div>
      </div>

      <div class="predicted-score">
        <span class="label">${scoreLabel}</span>
        <span class="value">${scoreValue}</span>
      </div>
      <div class="predicted-result">Predicted result: ${readableResult(m.predicted_result)}</div>

      <div class="probabilities">${probabilityRows(m)}</div>

      <div class="card-footer">
        <span>Confidence: <strong>${pct(m.confidence_pct)}</strong></span>
        <span>Upset risk: <strong>${pct(m.upset_risk_pct)}</strong></span>
      </div>

      ${scorelineDetails(m)}
    </article>
  `;
}

function applyFilters() {
  const search = state.filters.search.trim().toLowerCase();
  state.filtered = state.data.matches.filter(m => {
    const haystack = `${m.home_team} ${m.away_team} group ${m.group} ${m.predicted_result} ${m.status}`.toLowerCase();
    const matchesSearch = !search || haystack.includes(search);
    const matchesGroup = !state.filters.group || m.group === state.filters.group;
    const matchesStatus = !state.filters.status || m.status === state.filters.status;
    const matchesConfidence = !state.filters.confidence || m.confidence_label === state.filters.confidence;
    return matchesSearch && matchesGroup && matchesStatus && matchesConfidence;
  });
  renderMatches();
}

function renderMatches() {
  $("matchCount").textContent = `${state.filtered.length} matches shown`;
  $("matchGrid").innerHTML = state.filtered.map(matchCard).join("") || `
    <div class="notice-card">
      <h3>No matches found</h3>
      <p>Try clearing filters or searching for another team.</p>
    </div>
  `;
}

function bindFilters() {
  $("searchInput").addEventListener("input", (e) => { state.filters.search = e.target.value; applyFilters(); });
  $("groupFilter").addEventListener("change", (e) => { state.filters.group = e.target.value; applyFilters(); });
  $("statusFilter").addEventListener("change", (e) => { state.filters.status = e.target.value; applyFilters(); });
  $("confidenceFilter").addEventListener("change", (e) => { state.filters.confidence = e.target.value; applyFilters(); });
  $("resetFilters").addEventListener("click", () => {
    state.filters = { search: "", group: "", status: "", confidence: "" };
    $("searchInput").value = "";
    $("groupFilter").value = "";
    $("statusFilter").value = "";
    $("confidenceFilter").value = "";
    applyFilters();
  });
}

async function init() {
  const response = await fetch("data/predictions.json");
  state.data = await response.json();
  loadGroupOptions(state.data.meta.groups);
  setKpis(state.data.meta);
  setFeatured(state.data.matches);
  renderBarChart("confidenceChart", state.data.matches, "confidence_pct", "confidence");
  renderBarChart("upsetChart", state.data.matches, "upset_risk_pct", "upset");
  state.filtered = state.data.matches;
  renderMatches();
  bindFilters();
}

init().catch(err => {
  document.body.innerHTML = `<pre style="padding:24px;color:white;background:#07111f">Could not load prediction data. ${err}</pre>`;
});
