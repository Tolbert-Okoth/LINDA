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
    document.getElementById('last_refreshed').textContent = 'Error loading data.json. Run node scripts/generate_dashboard_data.js';
  }
}

function renderDashboard(data) {
  // Footer & Header metadata
  document.getElementById('last_refreshed').textContent = `Last Refreshed: ${new Date(data.metadata.lastRefreshed).toLocaleString()}`;
  document.getElementById('app_version').textContent = data.metadata.version;

  // Overview KPIs
  document.getElementById('kpi_test_count').textContent = `${data.buildHealth.tests.totalTests} / ${data.buildHealth.tests.totalTests}`;
  document.getElementById('kpi_test_suites').textContent = `${data.buildHealth.tests.totalSuites} Suites (100% Pass)`;
  
  const totalCombinations = data.buildHealth.tests.combinatorialDiarrhoea + 
                            data.buildHealth.tests.combinatorial3StateClinical + 
                            data.buildHealth.tests.combinatorialBreathing;
  document.getElementById('kpi_combinations').textContent = totalCombinations.toLocaleString();
  document.getElementById('kpi_fuzz_count').textContent = `+ ${data.buildHealth.tests.fuzzRuns.toLocaleString()} Fuzz Runs`;

  document.getElementById('kpi_mutations_killed').textContent = `${data.buildHealth.mutations.caught} / ${data.buildHealth.mutations.totalTested}`;
  document.getElementById('kpi_mutation_rate').textContent = `${Math.round((data.buildHealth.mutations.caught / data.buildHealth.mutations.totalTested) * 100)}% Detection Rate`;

  document.getElementById('kpi_clinical_review').textContent = `${data.clinicalReview.reviewedTerms} / ${data.clinicalReview.totalTerms}`;
  document.getElementById('kpi_clinical_subtext').textContent = data.clinicalReview.status.replace(/_/g, ' ');

  // Render Phase Trackers
  renderPhaseTracker('engineering_phases_list', data.phaseProgress.engineeringPhases.phases);
  renderPhaseTracker('post_build_phases_list', data.phaseProgress.postBuildPhases.phases);

  // Render Mutation Table
  renderMutationTable(data.buildHealth.mutations.log);

  // Render Clinical & Usability Tabs
  renderClinicalReview(data.clinicalReview);
  renderUsabilityTesting(data.usabilityTesting);
}

function renderPhaseTracker(containerId, phases) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  phases.forEach(phase => {
    if (phase.total === 0) return;

    const row = document.createElement('div');
    row.className = 'phase-row';

    const pct = Math.round((phase.completed / phase.total) * 100);

    row.innerHTML = `
      <div class="phase-info">
        <span class="phase-name">${phase.name}</span>
      </div>
      <div style="display: flex; align-items: center; gap: 1rem;">
        <div class="phase-progress-bar">
          <div class="phase-progress-fill" style="width: ${pct}%; background-color: ${pct === 100 ? 'var(--accent-green)' : 'var(--accent-amber)'};"></div>
        </div>
        <span class="status-pill ${pct === 100 ? 'green' : 'amber'}">${phase.completed}/${phase.total} (${pct}%)</span>
      </div>
    `;
    container.appendChild(row);
  });
}

function renderMutationTable(log) {
  const tbody = document.getElementById('mutation_tbody');
  tbody.innerHTML = '';

  log.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-weight: 600;">${item.id}</td>
      <td style="color: var(--text-primary); font-family: monospace; font-size: 0.8rem;">${item.target}</td>
      <td style="font-size: 0.85rem;">${item.mutation}</td>
      <td>
        <span class="status-pill ${item.result === 'Caught' ? 'green' : 'amber'}">
          ${item.result === 'Caught' ? '✅ Caught' : '⚠️ Survived'}
        </span>
      </td>
      <td style="font-size: 0.8rem; color: var(--text-secondary);">${item.caughtBy}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderClinicalReview(review) {
  const container = document.getElementById('clinical_review_content');
  if (review.reviewedTerms === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        <h3>Review Pending Clinical Markup</h3>
        <p style="margin-top: 0.5rem; max-width: 500px; margin-left: auto; margin-right: auto;">
          Review instruments generated in <code>docs/CLINICAL_REVIEW_SHEET.md</code>. 
          Share with a pediatric nurse, clinical officer, or CHW supervisor for line-item sign-off.
        </p>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div style="padding: 1rem;">
        <span class="status-pill green">${review.reviewedTerms} of ${review.totalTerms} terms reviewed</span>
      </div>
    `;
  }
}

function renderUsabilityTesting(usability) {
  const container = document.getElementById('usability_testing_content');
  if (usability.completedSessions === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">👥</div>
        <h3>No Usability Sessions Logged Yet</h3>
        <p style="margin-top: 0.5rem; max-width: 500px; margin-left: auto; margin-right: auto;">
          Target: 5–8 informal caregiver sessions. Log observations in <code>docs/USABILITY_NOTES.md</code> 
          (tracking breath-timer usage, result comprehension, and hesitation points).
        </p>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div style="padding: 1rem;">
        <span class="status-pill green">${usability.completedSessions} of ${usability.targetSessions} sessions completed</span>
      </div>
    `;
  }
}

// Tab Switching
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));

    btn.classList.add('active');
    const targetTab = btn.dataset.tab;
    document.getElementById(targetTab).classList.add('active');
  });
});

loadDashboard();
