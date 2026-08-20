import { setLanguage, getLanguage, t } from '../i18n/i18n.js';
import { runTriage } from '../logic/runTriage.js';
import { checkGeneralDangerSigns } from '../logic/checkGeneralDangerSigns.js';
import { classifyAge } from '../logic/classifyAge.js';
import { getOrsZincDosing } from '../logic/getOrsZincDosing.js';
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

// Views
const VIEWS = {
  HOME: 'view_dashboard',
  ORB: 'view_orb_advisor',
  CHAT: 'view_chat_stream'
};

let currentView = VIEWS.HOME;

// Real Clinical Session State
let session = {
  ageInMonths: 14,
  module: 'diarrhoea',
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
const btnChatMic = document.getElementById('btn_chat_mic');
const btnChatLang = document.getElementById('btn_chat_lang_toggle');
const labelLangActive = document.getElementById('label_lang_active');
const labelHomeLang = document.getElementById('label_home_lang');

// Home Dashboard Elements
const ageDisplay = document.getElementById('age_stepper_display');
const ageBandDisplay = document.getElementById('age_band_display');
const pillAge = document.getElementById('pill_val_age');
const pillCutoff = document.getElementById('pill_val_cutoff');
const pillZinc = document.getElementById('pill_val_zinc');
const pillTier = document.getElementById('pill_val_tier');
const pillOrs = document.getElementById('pill_val_ors');
const gaugeNumber = document.getElementById('gauge_main_number');
const gaugeLabel = document.getElementById('gauge_main_label');
const gaugeActiveArc = document.getElementById('gauge_active_arc');
const gaugeCrown = document.getElementById('gauge_crown_icon');
const heroTitle = document.getElementById('hero_title');
const heroDesc = document.getElementById('hero_desc');

// Orb Breath Counter Elements
const orbTapArea = document.getElementById('orb_tap_area');
const orbVisual = document.getElementById('orb_visual_el');
const orbOverlay = document.getElementById('orb_count_overlay');
const orbLiveCount = document.getElementById('orb_live_count');
const orbListeningStatus = document.getElementById('orb_listening_status');
const orbQuoteText = document.getElementById('orb_quote_text');
const btnOrbMic = document.getElementById('btn_orb_mic');
const btnOrbOptions = document.getElementById('btn_orb_options');

// Breath Counter State
let breathCount = 0;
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

  // Home Age Steppers
  document.getElementById('btn_age_minus').addEventListener('click', () => {
    if (session.ageInMonths > 0) {
      session.ageInMonths--;
      updateHomeMetrics();
      renderChatMessages();
    }
  });

  document.getElementById('btn_age_plus').addEventListener('click', () => {
    if (session.ageInMonths < 59) {
      session.ageInMonths++;
      updateHomeMetrics();
      renderChatMessages();
    }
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

  // Info & Emergency Protocol Modal
  const modalInfo = document.getElementById('modal_clinical_info');
  const btnCloseModal = document.getElementById('btn_close_info_modal');
  document.getElementById('btn_notification').addEventListener('click', () => {
    modalInfo.style.display = 'flex';
  });
  btnCloseModal.addEventListener('click', () => {
    modalInfo.style.display = 'none';
  });

  // Phone 2 (Orb Advisor) Triggers
  document.getElementById('btn_close_orb').addEventListener('click', () => switchView(VIEWS.HOME));
  document.getElementById('btn_orb_prev').addEventListener('click', () => switchView(VIEWS.HOME));
  btnOrbMic.addEventListener('click', toggleBreathTimer);
  orbTapArea.addEventListener('click', registerBreathTap);
  btnOrbOptions.addEventListener('click', () => {
    // Send counted rate to chat session
    session.module = 'breathing';
    session.answers['respiratoryRate'] = breathCount || 38;
    switchView(VIEWS.CHAT);
    renderChatMessages();
  });

  // Phone 3 (Chat) Triggers
  document.getElementById('btn_chat_back').addEventListener('click', () => switchView(VIEWS.HOME));
  btnChatLang.addEventListener('click', toggleLanguage);
  btnChatMic.addEventListener('click', () => switchView(VIEWS.ORB));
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
      console.warn('PWA service worker offline active');
    });
  }

  // Initial Metrics & Flow
  updateHomeMetrics();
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
  labelHomeLang.textContent = nextLang.toUpperCase();
  
  updateHomeMetrics();
  renderChatMessages();
}

function updateHomeMetrics() {
  const age = session.ageInMonths;
  const ageCheck = classifyAge(age);
  const band = ageCheck.ageBand;

  // Update Stepper text
  ageDisplay.textContent = getLanguage() === 'sw' ? `Umri wa Mtoto: Miezi ${age}` : `Child Age: ${age} Months`;
  
  let bandLabel = 'Child (12–59m)';
  let cutoffBpm = '≥40';
  if (band === 'young_infant') {
    bandLabel = 'Young Infant (0–2m)';
    cutoffBpm = '≥60';
  } else if (band === 'infant') {
    bandLabel = 'Infant (2–12m)';
    cutoffBpm = '≥50';
  }
  ageBandDisplay.textContent = `IMCI Band: ${bandLabel}`;

  // Update 5 Real Metric Pills
  pillAge.textContent = `${age}m`;
  pillCutoff.textContent = cutoffBpm;

  // Real Calculated Dosing for this age
  const calculatedDosing = getOrsZincDosing(age);
  if (calculatedDosing && calculatedDosing.zinc) {
    pillZinc.textContent = `${calculatedDosing.zinc.dose_mg_per_day}mg`;
  } else {
    pillZinc.textContent = 'None';
  }

  if (calculatedDosing && calculatedDosing.ors) {
    if (calculatedDosing.ors.guidance === 'continue_breastfeeding_primary') {
      pillOrs.textContent = 'Breastfeed';
    } else {
      pillOrs.textContent = `${calculatedDosing.ors.min_ml_per_stool}-${calculatedDosing.ors.max_ml_per_stool}ml`;
    }
  }

  // Update Spotlight Hero Card based on current session result or baseline
  if (!session.result) {
    pillTier.textContent = 'Ready';
    gaugeNumber.textContent = '100';
    gaugeLabel.textContent = 'Readiness';
    gaugeCrown.innerHTML = '<svg style="width: 20px; height: 20px; stroke: currentColor; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
    gaugeActiveArc.style.strokeDashoffset = '0';
    heroTitle.textContent = getLanguage() === 'sw' ? 'Tathmini ya Afya' : 'Child Health Triage';
    heroDesc.textContent = getLanguage() === 'sw' 
      ? 'Chagua Kuharisha au Kupumua kuanza tathmini ya haraka kulingana na miongozo ya WHO-IMCI.'
      : 'Select Diarrhoea or Cough/Breathing below to evaluate urgency under WHO-IMCI guidelines.';
  } else {
    updateSpotlightKPIs(session.result);
  }
}

function startNewIntake(moduleName) {
  session = {
    ageInMonths: session.ageInMonths || 14,
    module: moduleName || 'diarrhoea',
    answers: {},
    stepIndex: 0,
    isComplete: false,
    result: null
  };

  updateHomeMetrics();
  renderChatMessages();
}

// -------------------------------------------------------------
// Real Breath Counter with Tap-to-Count (Phone 2)
// -------------------------------------------------------------
function toggleBreathTimer() {
  if (timerRunning) {
    clearInterval(timerInterval);
    timerRunning = false;
    btnOrbMic.classList.remove('active');
    orbListeningStatus.textContent = 'Timer Paused';
    orbQuoteText.textContent = `Count paused at ${breathCount} breaths. Tap mic to restart 60s count.`;
    return;
  }

  timerRunning = true;
  breathCount = 0;
  orbLiveCount.textContent = '0';
  orbOverlay.style.display = 'flex';
  btnOrbMic.classList.add('active');
  orbListeningStatus.textContent = 'Counting Breaths (60s)...';

  const durationSecs = 60;
  const targetEndTime = Date.now() + durationSecs * 1000;

  timerInterval = setInterval(() => {
    const remainingMs = targetEndTime - Date.now();
    const secs = Math.max(0, Math.ceil(remainingMs / 1000));
    orbQuoteText.textContent = `Watch child's chest. ${secs}s remaining — Tap sphere on every breath!`;

    if (secs <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      btnOrbMic.classList.remove('active');
      
      const ageCheck = classifyAge(session.ageInMonths);
      const band = ageCheck.ageBand;
      let threshold = 40;
      if (band === 'young_infant') threshold = 60;
      else if (band === 'infant') threshold = 50;

      const isFast = breathCount >= threshold;
      orbListeningStatus.textContent = isFast ? 'FAST BREATHING DETECTED' : 'NORMAL BREATHING';
      orbListeningStatus.style.color = isFast ? 'var(--accent-coral)' : 'var(--triage-green-text)';
      orbQuoteText.textContent = `Counted: ${breathCount} bpm (Threshold for ${session.ageInMonths}m is ≥${threshold} bpm). Tap arrow to send to triage.`;
    }
  }, 250);
}

function registerBreathTap() {
  if (!timerRunning) return;
  breathCount++;
  orbLiveCount.textContent = breathCount;
  orbVisual.classList.add('pulse');
  setTimeout(() => orbVisual.classList.remove('pulse'), 200);
}

// -------------------------------------------------------------
// Real Conversational Advisor Chat Engine (Phone 3)
// -------------------------------------------------------------
function renderChatMessages() {
  chatContainer.innerHTML = '';

  const ageText = `${session.ageInMonths} ${getLanguage() === 'sw' ? 'miezi' : 'months'}`;
  const moduleName = session.module === 'diarrhoea' 
    ? (getLanguage() === 'sw' ? 'kuharisha' : 'diarrhoea') 
    : (getLanguage() === 'sw' ? 'kupumua / kikohozi' : 'breathing / cough');

  // 1. User Speech Bubble
  addUserBubble(getLanguage() === 'sw' 
    ? `Habari Mshauri. Mtoto wangu ana umri wa ${ageText}. Nahitaji tathmini ya ${moduleName}.`
    : `Hello Advisor. My child is ${ageText} old. I need evaluation for ${moduleName}.`);

  // 2. Advisor Protocol Notice Bubble
  addBotBubble(t('disclaimer_text') || 'Evaluating symptoms under Kenya WHO-IMCI triage guidelines.');

  // 3. Question Evaluation Bubble
  if (!session.isComplete) {
    renderCurrentQuestionStep();
  } else if (session.result) {
    renderResultBubble(session.result);
  }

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
      { id: 'drink_test', type: 'drink_choice', category: 'diarrhoea' },
      { id: 'skin_pinch', type: 'pinch_choice', category: 'diarrhoea' }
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
    // Run real triage logic
    session.result = runTriage(session.module, session.ageInMonths, session.answers);
    session.isComplete = true;
    updateHomeMetrics();
    renderResultBubble(session.result);
    return;
  }

  const q = queue[session.stepIndex];
  const questionText = t(`q_${q.id}`) || `Is there ${q.id.replace(/_/g, ' ')}?`;
  addBotBubble(questionText);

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
  } else if (q.type === 'drink_choice') {
    card.innerHTML = `
      <div class="chat-card-header">
        <span class="chat-card-title">Drink Test Observation</span>
        <span style="font-size: 0.72rem; color: var(--accent-peach);">Step ${session.stepIndex + 1} of ${queue.length}</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 0.4rem;">
        <button class="btn-chat-choice" id="btn_drink_normal">Drinks normally / Kunywa kawaida</button>
        <button class="btn-chat-choice" id="btn_drink_thirsty">Thirsty / eager to drink (Kiu kali)</button>
        <button class="btn-chat-choice" id="btn_drink_poor">Unable to drink / poorly (Hawezi kunywa)</button>
      </div>
    `;
    chatContainer.appendChild(card);

    card.querySelector('#btn_drink_normal').addEventListener('click', () => {
      session.answers['drinks_eagerly_thirsty'] = false;
      session.answers['drinks_poorly_or_unable'] = false;
      handleAnswer('drink_test', 'normal');
    });
    card.querySelector('#btn_drink_thirsty').addEventListener('click', () => {
      session.answers['drinks_eagerly_thirsty'] = true;
      session.answers['drinks_poorly_or_unable'] = false;
      handleAnswer('drink_test', 'thirsty');
    });
    card.querySelector('#btn_drink_poor').addEventListener('click', () => {
      session.answers['drinks_eagerly_thirsty'] = false;
      session.answers['drinks_poorly_or_unable'] = true;
      handleAnswer('drink_test', 'poor');
    });
  } else if (q.type === 'pinch_choice') {
    card.innerHTML = `
      <div class="chat-card-header">
        <span class="chat-card-title">Skin Pinch Go Back Test</span>
        <span style="font-size: 0.72rem; color: var(--accent-peach);">Step ${session.stepIndex + 1} of ${queue.length}</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 0.4rem;">
        <button class="btn-chat-choice" id="btn_pinch_immediate">Goes back immediately (< 1s)</button>
        <button class="btn-chat-choice" id="btn_pinch_slow">Goes back slowly (1-2s / Polepole)</button>
        <button class="btn-chat-choice" id="btn_pinch_veryslow">Goes back very slowly (> 2s / Polepole sana)</button>
      </div>
    `;
    chatContainer.appendChild(card);

    card.querySelector('#btn_pinch_immediate').addEventListener('click', () => {
      session.answers['skin_pinch_slow'] = false;
      session.answers['skin_pinch_very_slow'] = false;
      handleAnswer('skin_pinch', 'immediate');
    });
    card.querySelector('#btn_pinch_slow').addEventListener('click', () => {
      session.answers['skin_pinch_slow'] = true;
      session.answers['skin_pinch_very_slow'] = false;
      handleAnswer('skin_pinch', 'slow');
    });
    card.querySelector('#btn_pinch_veryslow').addEventListener('click', () => {
      session.answers['skin_pinch_slow'] = false;
      session.answers['skin_pinch_very_slow'] = true;
      handleAnswer('skin_pinch', 'very_slow');
    });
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
      preview.textContent = `${e.target.value} ${getLanguage() === 'sw' ? 'siku' : 'days'}`;
    });

    card.querySelector('#btn_confirm_days').addEventListener('click', () => {
      handleAnswer(q.id, parseFloat(slider.value));
    });
  } else if (q.type === 'counter') {
    const ageCheck = classifyAge(session.ageInMonths);
    let threshold = 40;
    if (ageCheck.ageBand === 'young_infant') threshold = 60;
    else if (ageCheck.ageBand === 'infant') threshold = 50;

    card.innerHTML = `
      <div class="chat-card-header">
        <span class="chat-card-title">Respiratory Rate (${session.ageInMonths}m Cutoff: ≥${threshold} bpm)</span>
        <span class="chat-card-val" id="val_breaths_preview">38 bpm</span>
      </div>
      <div class="mini-bar-chart">
        <div class="chart-bar-col"><div class="bar-pill" style="height: 35%;"></div><span class="bar-label">Mon</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 45%;"></div><span class="bar-label">Tue</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 40%;"></div><span class="bar-label">Wed</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 50%;"></div><span class="bar-label">Thu</span></div>
        <div class="chart-bar-col"><div class="bar-pill" style="height: 42%;"></div><span class="bar-label">Fri</span></div>
        <div class="chart-bar-col"><div class="bar-pill highlight" style="height: 65%;"></div><span class="bar-label">Count</span></div>
      </div>
      <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
        <input type="number" id="input_num_breaths" value="38" min="10" max="120" class="frosted-input" style="flex: 1; text-align: center; font-weight: 700;">
        <button class="btn-warm-action" id="btn_confirm_breaths" style="flex: 1;">Save Count</button>
      </div>
      <button class="btn-chat-choice" id="btn_open_3d_timer" style="margin-top: 0.4rem; width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
        <svg style="width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
        <span>Open 60s Breath Counter</span>
      </button>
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

    card.querySelector('#btn_open_3d_timer').addEventListener('click', () => {
      switchView(VIEWS.ORB);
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
    updateHomeMetrics();
  }

  renderChatMessages();
}

function handleChatSubmit() {
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = '';

  addUserBubble(text);

  const lower = text.toLowerCase();
  if (lower.includes('diarrhoea') || lower.includes('kuharisha')) {
    startNewIntake('diarrhoea');
  } else if (lower.includes('breath') || lower.includes('pumzi') || lower.includes('cough') || lower.includes('kikohozi')) {
    startNewIntake('breathing');
  } else if (lower.includes('orb') || lower.includes('timer') || lower.includes('kaunta')) {
    switchView(VIEWS.ORB);
  } else if (lower.includes('swahili') || lower.includes('kiswahili')) {
    setLanguage('sw');
    toggleLanguage();
  } else if (lower.includes('english')) {
    setLanguage('en');
    toggleLanguage();
  } else {
    addBotBubble("Tafadhali chagua jibu kwenye kadi hapa chini au tumia vifungo kuanza tathmini.");
  }
}

function renderResultBubble(res) {
  const card = document.createElement('div');
  card.className = `interactive-chat-card result-status-card ${res.tier}`;

  let title = t(`result_${res.tier.toLowerCase()}_title`);
  let desc = t(`result_${res.tier.toLowerCase()}_desc`);
  let action = t(`result_${res.tier.toLowerCase()}_action`);

  let iconSvg = '';
  if (res.tier === 'RED') {
    iconSvg = '<svg style="width: 32px; height: 32px; stroke: #f09e9e; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M12 2L3 7v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  } else if (res.tier === 'YELLOW') {
    iconSvg = '<svg style="width: 32px; height: 32px; stroke: #e6c58e; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  } else {
    iconSvg = '<svg style="width: 32px; height: 32px; stroke: #96d6b0; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
  }

  card.innerHTML = `
    <div style="margin-bottom: 0.25rem;">
      ${iconSvg}
    </div>
    <div class="result-title-text">${title}</div>
    <div style="font-size: 0.82rem; color: var(--text-dim); margin-top: 0.25rem;">${desc}</div>
    <div class="result-action-pill">${action}</div>
  `;

  // Render Dosing if present (strictly only on GREEN per Rule 4)
  if (res.dosing) {
    const dosingBox = document.createElement('div');
    dosingBox.style.cssText = 'background: rgba(0,0,0,0.3); border-radius: 12px; padding: 0.75rem; text-align: left; width: 100%; margin-top: 0.5rem;';

    let dosingHtml = `<div style="font-size: 0.75rem; font-weight: 700; color: var(--triage-green-text); margin-bottom: 0.25rem;">${t('dosing_zinc_title') || 'Home Care Dosing'}:</div>`;
    if (res.dosing.zinc) {
      dosingHtml += `<div style="font-size: 0.72rem; color: #fff;">• Zinc: ${res.dosing.zinc.dose_mg_per_day}mg once daily for ${res.dosing.zinc.duration_days} days.</div>`;
    }
    if (res.dosing.ors) {
      if (res.dosing.ors.guidance === 'continue_breastfeeding_primary') {
        dosingHtml += `<div style="font-size: 0.72rem; color: #fff;">• ORS: Continue frequent breastfeeding as primary fluid.</div>`;
      } else {
        dosingHtml += `<div style="font-size: 0.72rem; color: #fff;">• ORS: Give ${res.dosing.ors.min_ml_per_stool}-${res.dosing.ors.max_ml_per_stool}mL after each loose stool.</div>`;
      }
    }
    dosingBox.innerHTML = dosingHtml;
    card.appendChild(dosingBox);
  }

  // Return Precautions
  if (res.tier === 'GREEN') {
    const precautionsBox = document.createElement('div');
    precautionsBox.style.cssText = 'background: rgba(0,0,0,0.25); border-radius: 12px; padding: 0.65rem; text-align: left; width: 100%; margin-top: 0.35rem; font-size: 0.7rem; color: var(--text-dim);';
    precautionsBox.innerHTML = `
      <strong style="color: var(--accent-peach);">${t('return_immediately_title') || 'Seek Care Immediately If:'}</strong>
      <ul style="padding-left: 1rem; margin-top: 0.2rem;">
        <li>${t('return_sign_unable_drink')}</li>
        <li>${t('return_sign_vomits_everything')}</li>
        <li>${t('return_sign_breathing')}</li>
        <li>${t('return_sign_blood_stool')}</li>
        <li>${t('return_sign_fever_worse')}</li>
      </ul>
    `;
    card.appendChild(precautionsBox);
  }

  const btnReset = document.createElement('button');
  btnReset.className = 'btn-warm-action';
  btnReset.style.marginTop = '0.5rem';
  btnReset.textContent = getLanguage() === 'sw' ? 'Anza Tathmini Mpya' : 'Start New Assessment';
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
    gaugeNumber.textContent = '100';
    gaugeLabel.textContent = 'Safe / Home';
    gaugeCrown.innerHTML = '<svg style="width: 20px; height: 20px; stroke: #96d6b0; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
    gaugeActiveArc.style.strokeDashoffset = '0';
    gaugeActiveArc.style.stroke = 'var(--triage-green)';
    heroTitle.textContent = getLanguage() === 'sw' ? 'Huduma ya Nyumbani' : 'Safe Home Care';
    heroDesc.textContent = getLanguage() === 'sw' 
      ? 'Hakuna dalili za hatari. Endelea na dawa ya Zinc na maji ya ORS nyumbani.'
      : 'No dehydration or danger signs. Manage safely at home with Zinc and ORS fluids.';
  } else if (result.tier === 'YELLOW') {
    pillTier.textContent = 'Clinic';
    gaugeNumber.textContent = '50';
    gaugeLabel.textContent = 'Care Today';
    gaugeCrown.innerHTML = '<svg style="width: 20px; height: 20px; stroke: #e6c58e; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    gaugeActiveArc.style.strokeDashoffset = '110';
    gaugeActiveArc.style.stroke = 'var(--triage-yellow)';
    heroTitle.textContent = getLanguage() === 'sw' ? 'Tafuta Matibabu Leo' : 'Seek Care Today';
    heroDesc.textContent = getLanguage() === 'sw'
      ? 'Dalili za upungufu wa maji au maambukizi zimeonekana. Mpeleke mtoto zahanati leo.'
      : 'Moderate dehydration or fast breathing detected. Take child to health facility today.';
  } else {
    pillTier.textContent = 'Emergency';
    gaugeNumber.textContent = '15';
    gaugeLabel.textContent = 'Hospital Now';
    gaugeCrown.innerHTML = '<svg style="width: 20px; height: 20px; stroke: #f09e9e; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M12 2L3 7v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
    gaugeActiveArc.style.strokeDashoffset = '180';
    gaugeActiveArc.style.stroke = 'var(--triage-red)';
    heroTitle.textContent = getLanguage() === 'sw' ? 'Dharura Sasa' : 'Emergency Hospital Care';
    heroDesc.textContent = getLanguage() === 'sw'
      ? 'Dalili hatari zimepatikana. Mpeleke mtoto hospitali ya dharura mara moja bila kukawia.'
      : 'General danger signs or severe condition detected. Seek emergency hospital care immediately.';
  }
}

// Start
init();
