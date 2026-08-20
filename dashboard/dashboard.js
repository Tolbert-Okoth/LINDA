import { runTriage } from '../src/logic/runTriage.js';

let fullDashboardData = null;
let currentVerifierModule = 'diarrhoea';

async function loadDashboard() {
  try {
    const response = await fetch('./data.json?t=' + Date.now());
    if (!response.ok) {
      throw new Error(`Failed to load data.json: ${response.status}`);
    }
    const data = await response.json();
    fullDashboardData = data;
    renderDashboard(data);
    initLiveVerifier();
    initGlobalSearch();
  } catch (err) {
    console.error('Error loading dashboard data:', err);
    document.getElementById('last_refreshed').textContent = 'Refresh needed (node scripts/generate_dashboard_data.js)';
  }
}

function renderDashboard(data) {
  // Top metadata strip & footer
  const dateObj = new Date(data.metadata.lastRefreshed);
  document.getElementById('last_refreshed').textContent = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  document.getElementById('live_date_subtitle').textContent = `Kenya Child Health Safety & Clinical Triage Telemetry • ${dateObj.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}`;

  // Top Strip Metrics
  document.getElementById('strip_tests_count').textContent = `${data.buildHealth.tests.totalTests}/${data.buildHealth.tests.totalTests}`;
  
  const totalCombinations = data.buildHealth.tests.combinatorialDiarrhoea + 
                            data.buildHealth.tests.combinatorial3StateClinical + 
                            data.buildHealth.tests.combinatorialBreathing;
  document.getElementById('strip_combinations').textContent = totalCombinations.toLocaleString();
  document.getElementById('strip_mutations').textContent = `${data.buildHealth.mutations.caught}/${data.buildHealth.mutations.totalTested} Killed`;

  // Hero Dials
  document.getElementById('dial_test_rate').textContent = `${data.buildHealth.tests.passingRate}%`;

  // Render Phase Matrix Grids
  renderPhaseMatrix('engineering_phases_list', data.phaseProgress.engineeringPhases.phases);
  renderPhaseMatrix('post_build_phases_list', data.phaseProgress.postBuildPhases.phases);

  // Render Mutation Table
  renderMutationTable(data.buildHealth.mutations.log);

  // Render Clinical QA Full Table
  renderClinicalTermsTable(data.clinicalReview.terms);

  // Render Usability Status
  renderUsabilityTesting(data.usabilityTesting);
}

function renderPhaseMatrix(containerId, phases) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  phases.forEach(phase => {
    if (phase.total === 0) return;

    const cell = document.createElement('div');
    cell.className = 'phase-cell';

    const pct = Math.round((phase.completed / phase.total) * 100);
    const isDone = pct === 100;

    cell.innerHTML = `
      <div class="phase-header-row">
        <strong style="font-size: 0.9rem; color: var(--text-pure);">${phase.name}</strong>
        <span class="status-badge-dull ${isDone ? 'badge-green' : 'badge-amber'}">
          ${isDone ? 'COMPLETED' : `${phase.completed}/${phase.total} TASKS`}
        </span>
      </div>
      <div class="phase-bar-track">
        <div class="phase-bar-fill" style="width: ${pct}%; background-color: ${isDone ? 'var(--muted-green)' : 'var(--muted-amber)'};"></div>
      </div>
      <div style="font-size: 0.72rem; color: var(--text-muted); display: flex; justify-content: space-between;">
        <span>${phase.items.length} checklist items</span>
        <span style="font-weight: 600; color: ${isDone ? 'var(--muted-green-text)' : 'var(--muted-amber-text)'};">${pct}%</span>
      </div>
    `;
    container.appendChild(cell);
  });
}

function renderMutationTable(log) {
  const tbody = document.getElementById('mutation_tbody');
  tbody.innerHTML = '';

  log.forEach(item => {
    const tr = document.createElement('tr');
    const isCaught = item.result === 'Caught';
    tr.innerHTML = `
      <td style="font-weight: 700; color: var(--text-pure);">${item.id}</td>
      <td class="code-cell">${item.target}</td>
      <td style="font-size: 0.8rem;">${item.mutation}</td>
      <td>
        <span class="status-badge-dull ${isCaught ? 'badge-green' : 'badge-amber'}">
          ${isCaught ? 'KILLED' : 'SURVIVED'}
        </span>
      </td>
      <td style="font-size: 0.75rem; color: var(--text-muted);">${item.caughtBy}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderClinicalTermsTable(terms) {
  const tbody = document.getElementById('clinical_terms_tbody');
  tbody.innerHTML = '';

  if (!terms || terms.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">No clinical terms loaded.</td></tr>`;
    return;
  }

  terms.forEach(term => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="code-cell">${term.key}</td>
      <td style="font-size: 0.75rem; color: var(--text-muted);">${term.section}</td>
      <td style="color: var(--text-pure); font-size: 0.82rem;">${term.english}</td>
      <td style="color: var(--text-dim); font-size: 0.82rem;">${term.swahili}</td>
      <td>
        <span class="status-badge-dull ${term.reviewed ? 'badge-green' : 'badge-amber'}">
          ${term.reviewed ? 'VERIFIED' : 'PENDING'}
        </span>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderUsabilityTesting(usability) {
  const container = document.getElementById('usability_testing_content');
  if (usability.completedSessions === 0) {
    container.innerHTML = `
      <div style="padding: 2rem 1.5rem; text-align: center; color: var(--text-muted);">
        <div style="margin-bottom: 0.5rem; color: var(--muted-slate-text);">
          <svg class="icon-lg" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
        <h3 style="color: var(--text-pure); font-size: 1rem; font-weight: 600;">Caregiver Sessions Protocol Active</h3>
        <p style="margin-top: 0.4rem; max-width: 500px; margin-left: auto; margin-right: auto; font-size: 0.8rem; color: var(--text-dim);">
          Field protocol template ready in <code>docs/USABILITY_NOTES.md</code>. Target: 5–8 caregiver sessions evaluating breath counter precision and result clarity.
        </p>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div style="padding: 1rem;">
        <span class="status-badge-dull badge-green">${usability.completedSessions} of ${usability.targetSessions} caregiver sessions completed</span>
      </div>
    `;
  }
}

// -------------------------------------------------------------
// Real Engine Live Triage Verifier Logic
// -------------------------------------------------------------
function initLiveVerifier() {
  const ageSlider = document.getElementById('input_verifier_age');
  const ageLabel = document.getElementById('val_verifier_age');
  const btnDiarrhoea = document.getElementById('btn_vmod_diarrhoea');
  const btnBreathing = document.getElementById('btn_vmod_breathing');
  const groupDiarrhoea = document.getElementById('vgroup_diarrhoea');
  const groupBreathing = document.getElementById('vgroup_breathing');
  const btnExec = document.getElementById('btn_execute_verifier');

  ageSlider.addEventListener('input', (e) => {
    ageLabel.textContent = e.target.value;
    executeLiveTriage();
  });

  btnDiarrhoea.addEventListener('click', () => {
    currentVerifierModule = 'diarrhoea';
    btnDiarrhoea.classList.add('active');
    btnBreathing.classList.remove('active');
    groupDiarrhoea.style.display = 'block';
    groupBreathing.style.display = 'none';
    executeLiveTriage();
  });

  btnBreathing.addEventListener('click', () => {
    currentVerifierModule = 'breathing';
    btnBreathing.classList.add('active');
    btnDiarrhoea.classList.remove('active');
    groupDiarrhoea.style.display = 'none';
    groupBreathing.style.display = 'block';
    executeLiveTriage();
  });

  // Pre-configured Scenarios
  document.getElementById('btn_load_scenario_red').addEventListener('click', () => {
    ageSlider.value = 1;
    ageLabel.textContent = '1';
    btnBreathing.click();
    document.getElementById('v_respiratory_rate').value = 65;
    document.getElementById('v_chest_indrawing').checked = true;
    document.getElementById('v_convulsions').checked = false;
    executeLiveTriage();
  });

  document.getElementById('btn_load_scenario_yellow').addEventListener('click', () => {
    ageSlider.value = 18;
    ageLabel.textContent = '18';
    btnDiarrhoea.click();
    document.getElementById('v_duration_days').value = 4;
    document.getElementById('v_sunken_eyes').checked = true;
    document.getElementById('v_drinks_eagerly').checked = true;
    document.getElementById('v_blood_in_stool').checked = false;
    document.getElementById('v_convulsions').checked = false;
    executeLiveTriage();
  });

  document.getElementById('btn_load_scenario_green').addEventListener('click', () => {
    ageSlider.value = 14;
    ageLabel.textContent = '14';
    btnDiarrhoea.click();
    document.getElementById('v_duration_days').value = 2;
    document.getElementById('v_blood_in_stool').checked = false;
    document.getElementById('v_sunken_eyes').checked = false;
    document.getElementById('v_drinks_poorly').checked = false;
    document.getElementById('v_drinks_eagerly').checked = false;
    document.getElementById('v_skin_pinch_very_slow').checked = false;
    document.getElementById('v_skin_pinch_slow').checked = false;
    document.getElementById('v_convulsions').checked = false;
    document.getElementById('v_vomits_everything').checked = false;
    document.getElementById('v_lethargic').checked = false;
    document.getElementById('v_not_feeding_well').checked = false;
    executeLiveTriage();
  });

  btnExec.addEventListener('click', executeLiveTriage);

  // Initial execution
  executeLiveTriage();
}

function executeLiveTriage() {
  const age = parseFloat(document.getElementById('input_verifier_age').value);
  const answers = {
    convulsions: document.getElementById('v_convulsions').checked,
    vomits_everything: document.getElementById('v_vomits_everything').checked,
    lethargic_or_unconscious: document.getElementById('v_lethargic').checked,
    not_feeding_well: document.getElementById('v_not_feeding_well').checked
  };

  if (currentVerifierModule === 'diarrhoea') {
    answers.duration_days = parseFloat(document.getElementById('v_duration_days').value) || 2;
    answers.blood_in_stool = document.getElementById('v_blood_in_stool').checked;
    answers.sunken_eyes = document.getElementById('v_sunken_eyes').checked;
    answers.drinks_poorly_or_unable = document.getElementById('v_drinks_poorly').checked;
    answers.drinks_eagerly_thirsty = document.getElementById('v_drinks_eagerly').checked;
    answers.skin_pinch_very_slow = document.getElementById('v_skin_pinch_very_slow').checked;
    answers.skin_pinch_slow = document.getElementById('v_skin_pinch_slow').checked;
  } else {
    answers.respiratoryRate = parseInt(document.getElementById('v_respiratory_rate').value, 10) || 38;
    answers.chest_indrawing = document.getElementById('v_chest_indrawing').checked;
    answers.stridor_calm = document.getElementById('v_stridor_calm').checked;
  }

  // Execute real engine
  const result = runTriage(currentVerifierModule, age, answers);

  // Render Result UI
  const badge = document.getElementById('voutput_badge');
  badge.className = `status-badge-dull ${result.tier === 'RED' ? 'badge-red' : result.tier === 'YELLOW' ? 'badge-amber' : 'badge-green'}`;
  badge.textContent = `TIER: ${result.tier}`;

  document.getElementById('voutput_classification').textContent = result.classification || 'unknown';
  document.getElementById('voutput_reasons').textContent = result.reasons.map(r => `• ${r}`).join(' ');

  const dosingBlock = document.getElementById('voutput_dosing_block');
  const dosingText = document.getElementById('voutput_dosing_text');
  if (result.dosing) {
    dosingBlock.style.display = 'block';
    let text = [];
    if (result.dosing.zinc) text.push(`Zinc: ${result.dosing.zinc.dose_mg_per_day}mg x ${result.dosing.zinc.duration_days}d`);
    if (result.dosing.ors) text.push(`ORS: ${result.dosing.ors.min_ml_per_stool}-${result.dosing.ors.max_ml_per_stool}mL`);
    dosingText.textContent = text.join(' | ');
  } else {
    dosingBlock.style.display = 'none';
  }

  document.getElementById('voutput_json').textContent = JSON.stringify(result, null, 2);
}

// -------------------------------------------------------------
// Global Search Filter
// -------------------------------------------------------------
function initGlobalSearch() {
  const searchInput = document.getElementById('global_search');
  searchInput.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    if (!q) {
      if (fullDashboardData) {
        renderMutationTable(fullDashboardData.buildHealth.mutations.log);
        renderClinicalTermsTable(fullDashboardData.clinicalReview.terms);
      }
      return;
    }

    // Filter mutations
    if (fullDashboardData && fullDashboardData.buildHealth.mutations.log) {
      const filteredMutations = fullDashboardData.buildHealth.mutations.log.filter(m => 
        m.target.toLowerCase().includes(q) ||
        m.mutation.toLowerCase().includes(q) ||
        m.caughtBy.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
      );
      renderMutationTable(filteredMutations);
    }

    // Filter clinical terms
    if (fullDashboardData && fullDashboardData.clinicalReview.terms) {
      const filteredTerms = fullDashboardData.clinicalReview.terms.filter(t => 
        t.key.toLowerCase().includes(q) ||
        t.english.toLowerCase().includes(q) ||
        t.swahili.toLowerCase().includes(q) ||
        t.section.toLowerCase().includes(q)
      );
      renderClinicalTermsTable(filteredTerms);
    }
  });
}

// Unified Navigation Handlers
function switchTab(tabId) {
  document.querySelectorAll('.rail-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.pill-filter').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-pane').forEach(p => {
    p.classList.toggle('active', p.id === tabId);
  });
}

document.querySelectorAll('.rail-btn[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.querySelectorAll('.pill-filter[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('btn_refresh').addEventListener('click', () => {
  loadDashboard();
});

loadDashboard();
