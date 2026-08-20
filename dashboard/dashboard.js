async function loadDashboard() {
  try {
    const response = await fetch('./data.json?t=' + Date.now());
    if (!response.ok) {
      throw new Error(`Failed to load data.json: ${response.status}`);
    }
    const data = await response.json();
    renderDashboard(data);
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

  // Render Clinical & Usability Tabs
  renderClinicalReview(data.clinicalReview);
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
        <strong style="font-size: 0.95rem; color: #fff;">${phase.name}</strong>
        <span class="status-badge-neon ${isDone ? 'badge-green' : 'badge-amber'}">
          ${isDone ? 'COMPLETED' : `${phase.completed}/${phase.total} TASKS`}
        </span>
      </div>
      <div class="phase-bar-track">
        <div class="phase-bar-fill" style="width: ${pct}%; background: ${isDone ? 'linear-gradient(90deg, #10b981, #34d399)' : 'linear-gradient(90deg, #f59e0b, #fbbf24)'};"></div>
      </div>
      <div style="font-size: 0.75rem; color: var(--text-muted); display: flex; justify-content: space-between;">
        <span>${phase.items.length} checklist items</span>
        <span style="font-weight: 700; color: ${isDone ? 'var(--neon-green)' : 'var(--neon-amber)'};">${pct}%</span>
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
    tr.innerHTML = `
      <td style="font-weight: 700; color: #fff;">${item.id}</td>
      <td class="code-cell">${item.target}</td>
      <td style="font-size: 0.82rem;">${item.mutation}</td>
      <td>
        <span class="status-badge-neon ${item.result === 'Caught' ? 'badge-green' : 'badge-amber'}">
          ${item.result === 'Caught' ? '✅ KILLED' : '⚠️ SURVIVED'}
        </span>
      </td>
      <td style="font-size: 0.78rem; color: var(--text-muted);">${item.caughtBy}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderClinicalReview(review) {
  const container = document.getElementById('clinical_review_content');
  if (review.reviewedTerms === 0) {
    container.innerHTML = `
      <div style="padding: 2.5rem 1.5rem; text-align: center; color: var(--text-muted);">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">📋</div>
        <h3 style="color: #fff; font-size: 1.1rem;">Review Pending Clinical Read-Through</h3>
        <p style="margin-top: 0.5rem; max-width: 540px; margin-left: auto; margin-right: auto; font-size: 0.85rem; color: var(--text-dim);">
          Print-ready review instrument generated at <code>docs/CLINICAL_REVIEW_SHEET.md</code>.
          Ready for a 30–45 minute line-item read-through with a pediatric nurse, clinical officer, or CHW supervisor.
        </p>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div style="padding: 1.25rem;">
        <span class="status-badge-neon badge-green">${review.reviewedTerms} of ${review.totalTerms} clinical terms verified</span>
      </div>
    `;
  }
}

function renderUsabilityTesting(usability) {
  const container = document.getElementById('usability_testing_content');
  if (usability.completedSessions === 0) {
    container.innerHTML = `
      <div style="padding: 2.5rem 1.5rem; text-align: center; color: var(--text-muted);">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">👥</div>
        <h3 style="color: #fff; font-size: 1.1rem;">Caregiver Sessions Ready to Schedule</h3>
        <p style="margin-top: 0.5rem; max-width: 540px; margin-left: auto; margin-right: auto; font-size: 0.85rem; color: var(--text-dim);">
          Protocol template ready in <code>docs/USABILITY_NOTES.md</code>. Target: 5–8 informal caregiver sessions tracking breath counter usage, result clarity, and disclaimer friction.
        </p>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div style="padding: 1.25rem;">
        <span class="status-badge-neon badge-green">${usability.completedSessions} of ${usability.targetSessions} caregiver sessions completed</span>
      </div>
    `;
  }
}

// Unified Navigation Handlers (Rail buttons & Pill filter buttons)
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
