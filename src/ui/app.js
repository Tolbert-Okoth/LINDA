import { setLanguage, getLanguage, t } from '../i18n/i18n.js';
import { runTriage } from '../logic/runTriage.js';
import { checkGeneralDangerSigns } from '../logic/checkGeneralDangerSigns.js';
import { classifyAge } from '../logic/classifyAge.js';
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

const State = {
  DISCLAIMER: 'disclaimer',
  LANDING: 'landing',
  DANGER_SIGNS: 'danger_signs',
  DIARRHOEA: 'diarrhoea',
  BREATHING: 'breathing',
  RESULT: 'result'
};

let currentState = State.DISCLAIMER;
let sessionData = {
  ageInMonths: null,
  module: null,
  answers: {},
  dangerSignsQueue: [],
  moduleQueue: [],
  currentQuestionIndex: 0
};

// Elements
const mainContent = document.getElementById('main_content');
const btnLangEn = document.getElementById('btn_lang_en');
const btnLangSw = document.getElementById('btn_lang_sw');
const uiAppTitle = document.getElementById('ui_app_title');
const chipAge = document.getElementById('chip_val_age');
const chipModule = document.getElementById('chip_val_module');

// Dock Elements
const dockHome = document.getElementById('dock_btn_home');
const dockModule = document.getElementById('dock_btn_module');
const dockTimer = document.getElementById('dock_btn_timer');
const dockInfo = document.getElementById('dock_btn_info');

function init() {
  btnLangEn.addEventListener('click', () => switchLanguage('en'));
  btnLangSw.addEventListener('click', () => switchLanguage('sw'));

  // Dock Buttons
  dockHome.addEventListener('click', () => {
    resetSession();
    currentState = State.LANDING;
    render();
  });

  dockModule.addEventListener('click', () => {
    currentState = State.LANDING;
    render();
  });

  dockTimer.addEventListener('click', () => {
    sessionData.module = 'breathing';
    sessionData.ageInMonths = sessionData.ageInMonths || 12;
    sessionData.currentQuestionIndex = 0;
    sessionData.moduleQueue = [
      { id: 'respiratoryRate', type: 'counter' },
      { id: 'chest_indrawing', type: 'yes_no' },
      { id: 'stridor_calm', type: 'yes_no' }
    ];
    currentState = State.BREATHING;
    render();
  });

  dockInfo.addEventListener('click', () => {
    currentState = State.DISCLAIMER;
    render();
  });
  
  // Register offline Service Worker if supported
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.warn('Service worker registration ignored:', err.message);
    });
  }
  
  // Check disclaimer local storage
  const disclaimerAccepted = localStorage.getItem('linda_disclaimer_accepted');
  if (disclaimerAccepted) {
    currentState = State.LANDING;
  }
  
  render();
}

function resetSession() {
  sessionData = {
    ageInMonths: null,
    module: null,
    answers: {},
    dangerSignsQueue: [],
    moduleQueue: [],
    currentQuestionIndex: 0
  };
  chipAge.textContent = '--';
  chipModule.textContent = '--';
}

function switchLanguage(lang) {
  setLanguage(lang);
  btnLangEn.classList.toggle('active', lang === 'en');
  btnLangSw.classList.toggle('active', lang === 'sw');
  uiAppTitle.textContent = t('app_title');
  render();
}

function updateDockActiveState() {
  dockHome.classList.toggle('active', currentState === State.LANDING);
  dockModule.classList.toggle('active', currentState === State.DANGER_SIGNS || currentState === State.DIARRHOEA || currentState === State.BREATHING);
  dockTimer.classList.toggle('active', currentState === State.BREATHING);
  dockInfo.classList.toggle('active', currentState === State.DISCLAIMER);
}

function render() {
  mainContent.innerHTML = '';
  updateDockActiveState();

  if (sessionData.ageInMonths !== null) {
    chipAge.textContent = `${sessionData.ageInMonths}m`;
  }
  if (sessionData.module) {
    chipModule.textContent = sessionData.module === 'diarrhoea' ? 'Diarrhoea' : 'Breathing';
  }

  switch (currentState) {
    case State.DISCLAIMER:
      renderDisclaimer();
      break;
    case State.LANDING:
      renderLanding();
      break;
    case State.DANGER_SIGNS:
      renderQuestionFlow(sessionData.dangerSignsQueue, handleDangerSignAnswer);
      break;
    case State.DIARRHOEA:
      renderQuestionFlow(sessionData.moduleQueue, handleModuleAnswer);
      break;
    case State.BREATHING:
      renderQuestionFlow(sessionData.moduleQueue, handleModuleAnswer);
      break;
    case State.RESULT:
      renderResult();
      break;
  }
}

function renderDisclaimer() {
  const tpl = document.getElementById('tpl_disclaimer').content.cloneNode(true);
  tpl.getElementById('ui_disclaimer_title').textContent = t('disclaimer_title');
  tpl.getElementById('ui_disclaimer_text').textContent = t('disclaimer_text');
  
  const btnAccept = tpl.getElementById('btn_accept_disclaimer');
  btnAccept.textContent = t('disclaimer_button');
  btnAccept.addEventListener('click', () => {
    localStorage.setItem('linda_disclaimer_accepted', 'true');
    currentState = State.LANDING;
    render();
  });
  
  mainContent.appendChild(tpl);
}

function renderLanding() {
  const tpl = document.getElementById('tpl_landing').content.cloneNode(true);
  tpl.getElementById('ui_age_input_title').textContent = t('age_input_title');
  tpl.getElementById('ui_module_selection_title').textContent = t('module_selection_title');
  
  const inputAge = tpl.getElementById('input_age');
  inputAge.placeholder = t('age_input_placeholder');
  if (sessionData.ageInMonths !== null) {
    inputAge.value = sessionData.ageInMonths;
  }
  
  const btnDiarrhoea = tpl.getElementById('btn_module_diarrhoea');
  const labelDiarrhoea = tpl.getElementById('label_module_diarrhoea');
  labelDiarrhoea.textContent = t('module_diarrhoea');

  const btnBreathing = tpl.getElementById('btn_module_breathing');
  const labelBreathing = tpl.getElementById('label_module_breathing');
  labelBreathing.textContent = t('module_breathing');
  
  if (sessionData.module === 'diarrhoea') {
    btnDiarrhoea.setAttribute('aria-pressed', 'true');
  } else if (sessionData.module === 'breathing') {
    btnBreathing.setAttribute('aria-pressed', 'true');
  }

  btnDiarrhoea.addEventListener('click', () => {
    sessionData.module = 'diarrhoea';
    btnDiarrhoea.setAttribute('aria-pressed', 'true');
    btnBreathing.setAttribute('aria-pressed', 'false');
    chipModule.textContent = 'Diarrhoea';
  });
  
  btnBreathing.addEventListener('click', () => {
    sessionData.module = 'breathing';
    btnBreathing.setAttribute('aria-pressed', 'true');
    btnDiarrhoea.setAttribute('aria-pressed', 'false');
    chipModule.textContent = 'Breathing';
  });
  
  const btnStart = tpl.getElementById('btn_start_triage');
  btnStart.textContent = t('btn_next');
  btnStart.addEventListener('click', () => {
    const ageVal = parseFloat(inputAge.value);
    const errorSpan = document.getElementById('age_error');
    errorSpan.style.display = 'none';
    
    const ageCheck = classifyAge(ageVal);
    if (!ageCheck.valid) {
      errorSpan.textContent = t(ageCheck.reason === 'age_out_of_range_over_59' ? 'age_error_over_59' : 'age_error_invalid');
      errorSpan.style.display = 'block';
      return;
    }
    
    if (!sessionData.module) {
      errorSpan.textContent = "Please select a symptom module.";
      errorSpan.style.display = 'block';
      return;
    }
    
    sessionData.ageInMonths = ageVal;
    chipAge.textContent = `${ageVal}m`;
    sessionData.answers = {};
    sessionData.currentQuestionIndex = 0;
    
    // Prepare queues
    const ageBand = ageCheck.ageBand;
    const generalSigns = ageBand === 'young_infant' 
      ? imciThresholds.general_danger_signs.young_infant 
      : imciThresholds.general_danger_signs.older_child;
    
    sessionData.dangerSignsQueue = generalSigns.map(s => ({ id: s.id, type: 'yes_no' }));
    
    if (sessionData.module === 'diarrhoea') {
      sessionData.moduleQueue = [
        { id: 'duration_days', type: 'number' },
        { id: 'blood_in_stool', type: 'yes_no' },
        { id: 'lethargic_or_unconscious', type: 'yes_no' },
        { id: 'restless_or_irritable', type: 'yes_no' },
        { id: 'sunken_eyes', type: 'yes_no' },
        { id: 'drinks_poorly_or_unable', type: 'yes_no' },
        { id: 'drinks_eagerly_thirsty', type: 'yes_no' },
        { id: 'skin_pinch_very_slow', type: 'yes_no' },
        { id: 'skin_pinch_slow', type: 'yes_no' }
      ];
    } else {
      sessionData.moduleQueue = [
        { id: 'respiratoryRate', type: 'counter' },
        { id: 'chest_indrawing', type: 'yes_no' },
        { id: 'stridor_calm', type: 'yes_no' }
      ];
    }
    
    currentState = State.DANGER_SIGNS;
    render();
  });
  
  mainContent.appendChild(tpl);
}

function renderQuestionFlow(queue, answerHandler) {
  if (sessionData.currentQuestionIndex >= queue.length) {
    if (currentState === State.DANGER_SIGNS) {
      const ageCheck = classifyAge(sessionData.ageInMonths);
      const dangerCheck = checkGeneralDangerSigns(ageCheck.ageBand, sessionData.answers);
      if (dangerCheck.hasDangerSigns) {
        currentState = State.RESULT;
      } else {
        sessionData.currentQuestionIndex = 0;
        currentState = sessionData.module === 'diarrhoea' ? State.DIARRHOEA : State.BREATHING;
      }
      render();
      return;
    } else {
      currentState = State.RESULT;
      render();
      return;
    }
  }
  
  const q = queue[sessionData.currentQuestionIndex];
  const tpl = document.getElementById('tpl_question').content.cloneNode(true);
  
  tpl.getElementById('ui_step_indicator').textContent = currentState === State.DANGER_SIGNS ? 'General Danger Signs' : 'Condition Assessment';
  tpl.getElementById('ui_question_text').textContent = t(`q_${q.id}`);
  
  const optionsYesNo = tpl.getElementById('options_yes_no');
  const optionsNumber = tpl.getElementById('options_number');
  const optionsCounter = tpl.getElementById('options_counter');
  
  if (q.type === 'yes_no') {
    optionsYesNo.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const val = e.target.dataset.value === 'true';
        answerHandler(q.id, val);
      });
    });
  } else if (q.type === 'number') {
    optionsYesNo.style.display = 'none';
    optionsNumber.style.display = 'block';
    
    const input = tpl.getElementById('input_number_ans');
    const btnNext = tpl.getElementById('btn_number_next');
    btnNext.textContent = t('btn_next');
    btnNext.addEventListener('click', () => {
      if (input.value) {
        answerHandler(q.id, parseFloat(input.value));
      }
    });
  } else if (q.type === 'counter') {
    optionsYesNo.style.display = 'none';
    optionsCounter.style.display = 'block';
    
    const btnStartTimer = tpl.getElementById('btn_start_timer');
    const timerSpan = tpl.getElementById('timer_seconds');
    const inputCount = tpl.getElementById('input_breath_count');
    const btnNext = tpl.getElementById('btn_counter_next');
    
    btnStartTimer.textContent = t('timer_start');
    btnNext.textContent = t('btn_next');
    
    let timerInterval;
    btnStartTimer.addEventListener('click', () => {
      btnStartTimer.disabled = true;
      btnStartTimer.textContent = t('timer_counting');
      const durationSecs = 60;
      const targetEndTime = Date.now() + durationSecs * 1000;
      timerSpan.textContent = durationSecs;

      timerInterval = setInterval(() => {
        const remainingMs = targetEndTime - Date.now();
        const secs = Math.max(0, Math.ceil(remainingMs / 1000));
        timerSpan.textContent = secs;
        if (secs <= 0) {
          clearInterval(timerInterval);
          btnStartTimer.textContent = t('timer_start');
          btnStartTimer.disabled = false;
        }
      }, 250);
    });
    
    btnNext.addEventListener('click', () => {
      if (timerInterval) clearInterval(timerInterval);
      if (inputCount.value) {
        answerHandler(q.id, parseInt(inputCount.value, 10));
      }
    });
  }
  
  const btnBack = tpl.getElementById('btn_back');
  btnBack.textContent = t('btn_change_answer');
  btnBack.style.display = sessionData.currentQuestionIndex > 0 ? 'inline-flex' : 'none';
  btnBack.addEventListener('click', () => {
    sessionData.currentQuestionIndex--;
    render();
  });
  
  mainContent.appendChild(tpl);
}

function handleDangerSignAnswer(id, val) {
  sessionData.answers[id] = val;
  sessionData.currentQuestionIndex++;
  render();
}

function handleModuleAnswer(id, val) {
  sessionData.answers[id] = val;
  sessionData.currentQuestionIndex++;
  render();
}

function renderResult() {
  const tpl = document.getElementById('tpl_result').content.cloneNode(true);
  
  const triageResult = runTriage(sessionData.module, sessionData.ageInMonths, sessionData.answers);
  
  const banner = tpl.getElementById('result_banner');
  const icon = tpl.getElementById('result_icon');
  const title = tpl.getElementById('ui_result_title');
  const desc = tpl.getElementById('ui_result_desc');
  const action = tpl.getElementById('ui_result_action');
  
  banner.classList.add(triageResult.tier);
  
  if (triageResult.tier === 'RED') {
    icon.innerHTML = '<svg style="width: 28px; height: 28px; stroke: currentColor; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M12 2L3 7v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
    title.textContent = t('result_red_title');
    desc.textContent = t('result_red_desc');
    action.textContent = t('result_red_action');
  } else if (triageResult.tier === 'YELLOW') {
    icon.innerHTML = '<svg style="width: 28px; height: 28px; stroke: currentColor; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    title.textContent = t('result_yellow_title');
    desc.textContent = t('result_yellow_desc');
    action.textContent = t('result_yellow_action');
  } else if (triageResult.tier === 'GREEN') {
    icon.innerHTML = '<svg style="width: 28px; height: 28px; stroke: currentColor; fill: none; stroke-width: 2;" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
    title.textContent = t('result_green_title');
    desc.textContent = t('result_green_desc');
    action.textContent = t('result_green_action');
  }
  
  // Render reasons
  const reasonsContainer = tpl.getElementById('reasons_container');
  triageResult.reasons.forEach(r => {
    const p = document.createElement('p');
    p.textContent = `• ${t(`reason_${r}`)}`;
    reasonsContainer.appendChild(p);
  });
  
  // Render dosing if present (only on GREEN)
  if (triageResult.dosing) {
    const dosingContainer = tpl.getElementById('dosing_container');
    dosingContainer.style.display = 'block';
    
    // Zinc
    if (triageResult.dosing.zinc) {
      const zCard = document.createElement('div');
      zCard.className = 'info-subcard';
      const zTitle = document.createElement('h4');
      zTitle.textContent = t('dosing_zinc_title');
      const zText = document.createElement('p');
      zText.textContent = t('dosing_zinc_instruction', {
        dose: triageResult.dosing.zinc.dose_mg_per_day,
        duration: triageResult.dosing.zinc.duration_days
      });
      zCard.appendChild(zTitle);
      zCard.appendChild(zText);
      dosingContainer.appendChild(zCard);
    }
    
    // ORS
    if (triageResult.dosing.ors) {
      const oCard = document.createElement('div');
      oCard.className = 'info-subcard';
      const oTitle = document.createElement('h4');
      oTitle.textContent = t('dosing_ors_title');
      const oText = document.createElement('p');
      
      if (triageResult.dosing.ors.guidance === 'continue_breastfeeding_primary') {
        oText.textContent = t('dosing_ors_under_6m_caution');
      } else {
        oText.textContent = t('dosing_ors_instruction', {
          min: triageResult.dosing.ors.min_ml_per_stool,
          max: triageResult.dosing.ors.max_ml_per_stool
        });
      }
      oCard.appendChild(oTitle);
      oCard.appendChild(oText);
      dosingContainer.appendChild(oCard);
    }
    
    // Feeding
    if (triageResult.dosing.feeding) {
      const fCard = document.createElement('div');
      fCard.className = 'info-subcard';
      const fTitle = document.createElement('h4');
      fTitle.textContent = t('feeding_always_title');
      const fText = document.createElement('p');
      fText.textContent = t('feeding_always_instruction');
      fCard.appendChild(fTitle);
      fCard.appendChild(fText);
      dosingContainer.appendChild(fCard);
    }
  }

  // Render return-immediately safety precautions on GREEN results (IMCI safety net)
  if (triageResult.tier === 'GREEN') {
    const precautionsContainer = document.createElement('div');
    precautionsContainer.className = 'info-subcard';
    
    const pTitle = document.createElement('h4');
    pTitle.textContent = t('return_immediately_title');
    precautionsContainer.appendChild(pTitle);

    const pList = document.createElement('ul');
    pList.style.paddingLeft = '1.25rem';
    pList.style.fontSize = '0.8rem';
    pList.style.color = 'var(--text-dim)';
    pList.style.display = 'flex';
    pList.style.flexDirection = 'column';
    pList.style.gap = '0.25rem';

    const returnSigns = [
      'return_sign_unable_drink',
      'return_sign_vomits_everything',
      'return_sign_breathing',
      'return_sign_blood_stool',
      'return_sign_fever_worse'
    ];

    returnSigns.forEach(signKey => {
      const li = document.createElement('li');
      li.textContent = t(signKey);
      pList.appendChild(li);
    });

    precautionsContainer.appendChild(pList);
    tpl.querySelector('.screen').insertBefore(precautionsContainer, tpl.getElementById('btn_restart'));
  }
  
  const btnRestart = tpl.getElementById('btn_restart');
  btnRestart.textContent = t('btn_start_over');
  btnRestart.addEventListener('click', () => {
    resetSession();
    currentState = State.LANDING;
    render();
  });
  
  mainContent.appendChild(tpl);
}

// Start
init();
