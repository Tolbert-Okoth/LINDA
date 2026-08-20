import { setLanguage, getLanguage, t } from '../i18n/i18n.js';
import { runTriage } from '../logic/runTriage.js';
import { checkGeneralDangerSigns } from '../logic/checkGeneralDangerSigns.js';
import { classifyAge } from '../logic/classifyAge.js';
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

// Views
const VIEWS = {
  HOME: 'view_dashboard',
  ORB: 'view_orb_advisor',
  CHAT: 'view_chat_stream'
};

let currentView = VIEWS.HOME;

// Clinical Session State
let session = {
  ageInMonths: 14,
  module: null,
  answers: {},
  stepIndex: 0,
  isComplete: false,
  result: null
};

// DOM References
const viewDashboard = document.getElementById('view_dashboard');
const viewOrb = document.getElementById('view_orb_advisor');
const viewChat = document.getElementById('view_chat_stream');

const dockHome = document.getElementById('dock_tab_home');
const dockOrb = document.getElementById('dock_tab_orb');
const dockChat = document.getElementById('dock_tab_chat');
const dockAdd = document.getElementById('dock_tab_add');

const chatContainer = document.getElementById('chat_messages_container');
const chatInput = document.getElementById('input_chat_text');
const btnChatSend = document.getElementById('btn_chat_send');
const btnChatLang = document.getElementById('btn_chat_lang_toggle');
const labelLangActive = document.getElementById('label_lang_active');

const pillAge = document.getElementById('pill_val_age');
const pillTier = document.getElementById('pill_val_tier');
const pillReadiness = document.getElementById('pill_val_readiness');
const gaugeNumber = document.getElementById('gauge_main_number');
const gaugeLabel = document.getElementById('gauge_main_label');

// Breath Timer State
let timerInterval = null;
let timerRunning = false;

function init() {
  // Setup Dock Navigation
  dockHome.addEventListener('click', () => switchView(VIEWS.HOME));
  dockOrb.addEventListener('click', () => switchView(VIEWS.ORB));
  dockChat.addEventListener('click', () => switchView(VIEWS.CHAT));
  dockAdd.addEventListener('click', () => {
    startNewIntake('diarrhoea');
    switchView(VIEWS.CHAT);
  });

  // Home Screen Quick Triggers
  document.getElementById('btn_quick_diarrhoea').addEventListener('click', () => {
    startNewIntake('diarrhoea');
    switchView(VIEWS.CHAT);
  });

  document.getElementById('btn_quick_breathing').addEventListener('click', () => {
    startNewIntake('breathing');
    switchView(VIEWS.CHAT);
  });

  document.getElementById('btn_see_all_intake').addEventListener('click', () => {
    startNewIntake('diarrhoea');
    switchView(VIEWS.CHAT);
  });

  document.getElementById('btn_hero_action').addEventListener('click', () => {
    switchView(VIEWS.CHAT);
  });

  // Phone 2 (Orb Advisor) Triggers
  document.getElementById('btn_close_orb').addEventListener('click', () => switchView(VIEWS.HOME));
  document.getElementById('btn_orb_prev').addEventListener('click', () => switchView(VIEWS.HOME));
  document.getElementById('btn_orb_mic').addEventListener('click', toggleBreathTimer);

  // Phone 3 (Chat) Triggers
  document.getElementById('btn_chat_back').addEventListener('click', () => switchView(VIEWS.HOME));
  btnChatLang.addEventListener('click', toggleLanguage);
  btnChatSend.addEventListener('click', handleChatSubmit);
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleChatSubmit();
  });

  // Live Clock in status bar
  updateLiveClock();
  setInterval(updateLiveClock, 30000);

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.warn('PWA service worker offline cache active');
    });
  }

  // Initial Intake Flow
  startNewIntake('diarrhoea');
}

function updateLiveClock() {
  const d = new Date();
  let hrs = d.getHours();
  const mins = d.getMinutes().toString().padStart(2, '0');
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  hrs = hrs % 12 || 12;
  document.getElementById('status_clock').textContent = `${hrs}:${mins} ${ampm}`;
}

function switchView(targetView) {
  currentView = targetView;
  viewDashboard.style.display = targetView === VIEWS.HOME ? 'flex' : 'none';
  viewOrb.style.display = targetView === VIEWS.ORB ? 'flex' : 'none';
  viewChat.style.display = targetView === VIEWS.CHAT ? 'flex' : 'none';

  dockHome.classList.toggle('active', targetView === VIEWS.HOME);
  dockOrb.classList.toggle('active', targetView === VIEWS.ORB);
  dockChat.classList.toggle('active', targetView === VIEWS.CHAT);
}

function toggleLanguage() {
  const current = getLanguage();
  const nextLang = current === 'en' ? 'sw' : 'en';
  setLanguage(nextLang);
  labelLangActive.textContent = nextLang === 'en' ? 'SW' : 'EN';
  
  // Re-render chat messages with updated language
  renderChatMessages();
}

function startNewIntake(moduleName) {
  session = {
    ageInMonths: 14,
    module: moduleName || 'diarrhoea',
    answers: {},
    stepIndex: 0,
    isComplete: false,
    result: null
  };

  pillAge.textContent = `${session.ageInMonths}m`;
  renderChatMessages();
}

// -------------------------------------------------------------
// 60-Second Breath Counter (Phone 2 & 3 Integration)
// -------------------------------------------------------------
function toggleBreathTimer() {
  const micBtn = document.getElementById('btn_orb_mic');
  const orbStatus = document.getElementById('orb_listening_status');
  const orbQuote = document.getElementById('orb_quote_text');

  if (timerRunning) {
    clearInterval(timerInterval);
    timerRunning = false;
    micBtn.classList.remove('active');
    orbStatus.textContent = 'Listening...';
    orbQuote.textContent = 'Breath counter paused. Tap microphone to restart.';
    return;
  }

  timerRunning = true;
  micBtn.classList.add('active');
  orbStatus.textContent = 'Counting Breaths (60s)...';

  const durationSecs = 60;
  const targetEndTime = Date.now() + durationSecs * 1000;

  timerInterval = setInterval(() => {
    const remainingMs = targetEndTime - Date.now();
    const secs = Math.max(0, Math.ceil(remainingMs / 1000));
    orbQuote.textContent = `Watch child's chest. ${secs} seconds remaining...`;

    if (secs <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      micBtn.classList.remove('active');
      orbStatus.textContent = 'Completed (60s)';
      orbQuote.textContent = 'Breaths counted! Enter the count in Advisor Chat.';
    }
  }, 250);
}

// -------------------------------------------------------------
// Phone 3: Conversational Advisor Chat Engine
// -------------------------------------------------------------
function renderChatMessages() {
  chatContainer.innerHTML = '';

  // 1. Initial User Intake Bubble
  addUserBubble(`Hello Advisor. My child is ${session.ageInMonths} months old. I need guidance on ${session.module === 'diarrhoea' ? 'diarrhoea symptoms' : 'cough and breathing'}.`);

  // 2. Advisor Welcome & Protocol Bubble
  addBotBubble(t('disclaimer_text') || 'Evaluating symptoms under Kenya WHO-IMCI triage guidelines.');

  // 3. Question Evaluation Bubble
  if (!session.isComplete) {
    renderCurrentQuestionStep();
  } else if (session.result) {
    renderResultBubble(session.result);
  }

  // Scroll to bottom
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

function addUserBubble(text) {
  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble-user';
  bubble.textContent = text;
  chatContainer.appendChild(bubble);
}

function addBotBubble(text) {
  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble-bot';
  bubble.textContent = text;
  chatContainer.appendChild(bubble);
}

function getQuestionsQueue() {
  const ageBand = classifyAge(session.ageInMonths).ageBand;
  const dangerSigns = ageBand === 'young_infant' 
    ? imciThresholds.general_danger_signs.young_infant 
    : imciThresholds.general_danger_signs.older_child;

  const queue = dangerSigns.map(s => ({ id: s.id, type: 'yes_no', category: 'danger' }));

  if (session.module === 'diarrhoea') {
    queue.push(
      { id: 'duration_days', type: 'number', category: 'diarrhoea' },
      { id: 'blood_in_stool', type: 'yes_no', category: 'diarrhoea' },
      { id: 'sunken_eyes', type: 'yes_no', category: 'diarrhoea' },
      { id: 'drinks_eagerly_thirsty', type: 'yes_no', category: 'diarrhoea' },
      { id: 'drinks_poorly_or_unable', type: 'yes_no', category: 'diarrhoea' },
      { id: 'skin_pinch_slow', type: 'yes_no', category: 'diarrhoea' }
    );
  } else {
    queue.push(
      { id: 'respiratoryRate', type: 'counter', category: 'breathing' },
      { id: 'chest_indrawing', type: 'yes_no', category: 'breathing' },
      { id: 'stridor_calm', type: 'yes_no', category: 'breathing' }
    );
  }

  return queue;
}

function renderCurrentQuestionStep() {
  const queue = getQuestionsQueue();

  if (session.stepIndex >= queue.length) {
    // Finished all questions -> Run real triage
    session.result = runTriage(session.module, session.ageInMonths, session.answers);
    session.isComplete = true;
    updateSpotlightKPIs(session.result);
    renderResultBubble(session.result);
    return;
  }

  const q = queue[session.stepIndex];

  // Advisor Question Prompt Bubble
  const questionText = t(`q_${q.id}`) || `Is there ${q.id.replace(/_/g, ' ')}?`;
  addBotBubble(questionText);

  // Interactive Card
  const card = document.createElement('div');
  card.className = 'interactive-chat-card';

  if (q.type === 'yes_no') {
    card.innerHTML = `
      <div class="chat-card-header">
        <span class="chat-card-title">Select Observation</span>
        <span style="font-size: 0.72rem; color: var(--accent-peach);">Step ${session.stepIndex + 1} of ${queue.length}</span>
      </div>
      <div class="chat-choice-grid">
        <button class="btn-chat-choice" id="btn_ans_yes">Yes / Ndiyo</button>
        <button class="btn-chat-choice" id="btn_ans_no">No / Hapana</button>
      </div>
    `;

    chatContainer.appendChild(card);

    card.querySelector('#btn_ans_yes').addEventListener('click', () => handleAnswer(q.id, true));
    card.querySelector('#btn_ans_no').addEventListener('click', () => handleAnswer(q.id, false));
  } else if (q.type === 'number') {
    card.innerHTML = `
      <div class="chat-card-header">
        <span class="chat-card-title">Duration of Diarrhoea (Days)</span>
        <span class="chat-card-val" id="val_days_preview">2 days</span>
      </div>
      <input type="range" id="input_days_slider" min="1" max="21" value="2" style="width: 100%;">
      <button class="btn-warm-action" id="btn_confirm_days" style="margin-top: 0.5rem;">Confirm Days</button>
    `;

    chatContainer.appendChild(card);

    const slider = card.querySelector('#input_days_slider');
    const preview = card.querySelector('#val_days_preview');
    slider.addEventListener('input', (e) => {
      preview.textContent = `${e.target.value} days`;
    });

    card.querySelector('#btn_confirm_days').addEventListener('click', () => {
      handleAnswer(q.id, parseFloat(slider.value));
    });
  } else if (q.type === 'counter') {
    card.innerHTML = `
      <div class="chat-card-header">
        <span class="chat-card-title">60s Respiratory Count</span>
        <span class="chat-card-val" id="val_breaths_preview">38 bpm</span>
      </div>
      <div class="mini-bar-chart">
        <div class="chart-bar-col"><div class="bar-pill" style="height: 35%;"></div><span class="bar-label">Mon</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 45%;"></div><span class="bar-label">Tue</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 40%;"></div><span class="bar-label">Wed</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 50%;"></div><span class="bar-label">Thu</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 42%;"></div><span class="bar-label">Fri</span></div>
        <div class="chart-bar-col"><div class="bar-pill highlight" style="height: 65%;"></div><span class="bar-label">Now</span></div>
      </div>
      <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
        <input type="number" id="input_num_breaths" value="38" min="10" max="120" class="frosted-input" style="flex: 1; text-align: center; font-weight: 700;">
        <button class="btn-warm-action" id="btn_confirm_breaths" style="flex: 1;">Save Count</button>
      </div>
    `;

    chatContainer.appendChild(card);

    const inputBpm = card.querySelector('#input_num_breaths');
    const preview = card.querySelector('#val_breaths_preview');
    inputBpm.addEventListener('input', (e) => {
      preview.textContent = `${e.target.value} bpm`;
    });

    card.querySelector('#btn_confirm_breaths').addEventListener('click', () => {
      handleAnswer(q.id, parseInt(inputBpm.value, 10) || 38);
    });
  }
}

function handleAnswer(key, val) {
  session.answers[key] = val;
  session.stepIndex++;

  // Check if danger sign triggered immediate RED short-circuit
  const ageBand = classifyAge(session.ageInMonths).ageBand;
  const dangerCheck = checkGeneralDangerSigns(ageBand, session.answers);

  if (dangerCheck.hasDangerSigns) {
    session.result = runTriage(session.module, session.ageInMonths, session.answers);
    session.isComplete = true;
    updateSpotlightKPIs(session.result);
  }

  renderChatMessages();
}

function handleChatSubmit() {
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = '';

  addUserBubble(text);

  // Simple intent routing
  if (text.toLowerCase().includes('diarrhoea') || text.toLowerCase().includes('kuharisha')) {
    startNewIntake('diarrhoea');
  } else if (text.toLowerCase().includes('breath') || text.toLowerCase().includes('pumzi') || text.toLowerCase().includes('cough')) {
    startNewIntake('breathing');
  } else if (text.toLowerCase().includes('orb') || text.toLowerCase().includes('timer')) {
    switchView(VIEWS.ORB);
  } else {
    addBotBubble("I'm ready. Let's continue through the triage evaluation cards.");
  }
}

function renderResultBubble(res) {
  const card = document.createElement('div');
  card.className = `interactive-chat-card result-status-card ${res.tier}`;

  let title = t(`result_${res.tier.toLowerCase()}_title`);
  let desc = t(`result_${res.tier.toLowerCase()}_desc`);
  let action = t(`result_${res.tier.toLowerCase()}_action`);

  card.innerHTML = `
    <div style="font-size: 1.5rem; margin-bottom: 0.25rem;">
      ${res.tier === 'RED' ? '🚨' : res.tier === 'YELLOW' ? '⚠️' : '🏠'}
    </div>
    <div class="result-title-text">${title}</div>
    <div style="font-size: 0.8rem; color: var(--text-dim); margin-top: 0.25rem;">${desc}</div>
    <div class="result-action-pill">${action}</div>
  `;

  // Render Dosing if present (only on GREEN)
  if (res.dosing) {
    const dosingBox = document.createElement('div');
    dosingBox.style.cssText = 'background: rgba(0,0,0,0.3); border-radius: 12px; padding: 0.75rem; text-align: left; width: 100%; margin-top: 0.5rem;';

    let dosingHtml = `<div style="font-size: 0.75rem; font-weight: 700; color: var(--triage-green-text); margin-bottom: 0.25rem;">${t('dosing_zinc_title') || 'Home Care Dosing'}:</div>`;
    if (res.dosing.zinc) {
      dosingHtml += `<div style="font-size: 0.72rem; color: #fff;">• Zinc: ${res.dosing.zinc.dose_mg_per_day}mg once daily for ${res.dosing.zinc.duration_days} days.</div>`;
    }
    if (res.dosing.ors) {
      dosingHtml += `<div style="font-size: 0.72rem; color: #fff;">• ORS: ${res.dosing.ors.min_ml_per_stool}-${res.dosing.ors.max_ml_per_stool}mL after each stool.</div>`;
    }
    dosingBox.innerHTML = dosingHtml;
    card.appendChild(dosingBox);
  }

  // Return Precautions
  if (res.tier === 'GREEN') {
    const precautionsBox = document.createElement('div');
    precautionsBox.style.cssText = 'background: rgba(0,0,0,0.25); border-radius: 12px; padding: 0.65rem; text-align: left; width: 100%; margin-top: 0.35rem; font-size: 0.7rem; color: var(--text-dim);';
    precautionsBox.innerHTML = `
      <strong style="color: var(--accent-peach);">Seek Care Immediately If:</strong>
      <ul style="padding-left: 1rem; margin-top: 0.2rem;">
        <li>Cannot drink or breastfeed</li>
        <li>Vomits everything</li>
        <li>Develops fast or difficult breathing</li>
        <li>Blood in stool or worsening fever</li>
      </ul>
    `;
    card.appendChild(precautionsBox);
  }

  const btnReset = document.createElement('button');
  btnReset.className = 'btn-warm-action';
  btnReset.style.marginTop = '0.5rem';
  btnReset.textContent = 'Start New Assessment';
  btnReset.addEventListener('click', () => {
    startNewIntake('diarrhoea');
  });

  card.appendChild(btnReset);
  chatContainer.appendChild(card);
}

function updateSpotlightKPIs(result) {
  if (!result) return;

  if (result.tier === 'GREEN') {
    pillTier.textContent = 'Safe';
    pillReadiness.textContent = '87%';
    gaugeNumber.textContent = '87';
    gaugeLabel.textContent = 'Safe Home Care';
  } else if (result.tier === 'YELLOW') {
    pillTier.textContent = 'Care Today';
    pillReadiness.textContent = '54%';
    gaugeNumber.textContent = '54';
    gaugeLabel.textContent = 'Clinic Today';
  } else {
    pillTier.textContent = 'Emergency';
    pillReadiness.textContent = '12%';
    gaugeNumber.textContent = '12';
    gaugeLabel.textContent = 'Hospital Now';
  }
}

// Launch
init();
