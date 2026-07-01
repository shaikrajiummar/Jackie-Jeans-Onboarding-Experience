// Jackie Jeans - Onboarding Quiz Logic

// 1. DATA AND STATE DEFINITIONS
const BRANDS_LIST = [
  "Levi's", "Wrangler", "Lee", "Calvin Klein", "Diesel", 
  "G-Star Raw", "Madewell", "Everlane", "Abercrombie & Fitch", "American Eagle", 
  "Nudie Jeans", "Citizens of Humanity", "AG Jeans", "Paige", "7 For All Mankind", 
  "J.Crew", "Frame", "Zara", "H&M", "Gap"
];

const FRUSTRATIONS = [
  { value: "waist-gap", label: "Waist Gap", desc: "Jeans fit the hips but gap at the waist" },
  { value: "hip-tightness", label: "Hip Tightness", desc: "Jeans feel constricting or narrow at the hips" },
  { value: "wrong-length", label: "Wrong Length", desc: "Inseam is consistently too long or too short" },
  { value: "thigh-fit", label: "Thigh Tightness", desc: "Fitted through thighs even when waist fits" },
  { value: "rise-issues", label: "Rise / Waistband Position", desc: "Waistband rides up or slips down too much" },
  { value: "other", label: "Other / Multiple Issues", desc: "General fit inconsistencies across brands" }
];

const HEIGHTS = ["4'10\"", "4'11\"", "5'0\"", "5'1\"", "5'2\"", "5'3\"", "5'4\"", "5'5\"", "5'6\"", "5'7\"", "5'8\"", "5'9\"", "5'10\"", "5'11\"", "6'0\"", "6'1\"", "6'2\""];
const WAISTS = Array.from({ length: 29 }, (_, i) => `${i + 24}"`);
const HIPS = Array.from({ length: 29 }, (_, i) => `${i + 32}"`);
const DENIM_SIZES = Array.from({ length: 17 }, (_, i) => `${i + 24}`);

// State Object
let quizState = {
  mode: null, // 'manual' or 'voice'
  currentStepIndex: 0,
  answers: {
    height: '',
    weight: '', // Optional
    waist: '',
    hip: '',
    waistFit: '',
    rise: '',
    thighFit: '',
    brands: [],
    brandSizes: {}, // { brand: size }
    frustration: ''
  },
  voiceActiveBrandIndex: 0, // For cycling brand sizes in voice mode
  voiceSpeechActive: false,
  voiceListeningActive: false,
  voiceMuted: false
};

// Speech Synthesis & Recognition instances
let synthesis = window.speechSynthesis;
let recognition = null;
let redirectTimer = null;

// Initialize Speech Recognition if supported
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
}

// 2. SPOKEN WORD PARSERS (NLP Engine)
const textToNum = {
  'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
  'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15, 'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
  'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90
};

function parseSpokenWordsToNumbers(text) {
  let words = text.toLowerCase().replace(/[^a-z0-9\s']/g, ' ').split(/\s+/);
  let num = 0;
  
  // Look for direct digits first
  const directDigits = text.match(/\b\d{1,3}\b/);
  if (directDigits) {
    return parseInt(directDigits[0]);
  }

  // Parse words
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (textToNum[word] !== undefined) {
      if (word === 'hundred' && num > 0) {
        num *= 100;
      } else if (word === 'hundred') {
        num = 100;
      } else {
        // If we have "twenty five", we want to add 20 + 5.
        // If the current number is a multiple of 10 and next is single digit:
        if (num > 0 && num % 10 === 0 && textToNum[word] < 10) {
          num += textToNum[word];
        } else {
          num += textToNum[word];
        }
      }
    }
  }
  return num > 0 ? num : null;
}

// Height parser: "five foot six" -> "5'6\""
function parseHeight(text) {
  text = text.toLowerCase();
  
  // Clean up transcripts like "five'six" or "5'6"
  const formattedText = text.replace(/'/g, ' foot ').replace(/"/g, ' inches');
  let numWords = formattedText.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
  
  let feet = null;
  let inches = null;
  
  // Try to find structural matches first: e.g. "5 foot 6" or "5 ft 6"
  const structMatch = formattedText.match(/(\d+)\s*(?:foot|feet|ft|f)\s*(\d+)?/);
  if (structMatch) {
    feet = parseInt(structMatch[1]);
    inches = structMatch[2] ? parseInt(structMatch[2]) : 0;
  } else {
    // Attempt word parser
    let vals = [];
    numWords.forEach(w => {
      if (textToNum[w] !== undefined) vals.push(textToNum[w]);
      else if (!isNaN(parseInt(w))) vals.push(parseInt(w));
    });
    
    if (vals.length >= 2) {
      feet = vals[0];
      inches = vals[1];
    } else if (vals.length === 1) {
      // Just feet? E.g., "six feet" -> 6'0"
      if (text.includes('foot') || text.includes('feet')) {
        feet = vals[0];
        inches = 0;
      }
    }
  }
  
  if (feet !== null && inches !== null) {
    // Normalize if inches are 12+ or feet is out of bounds
    if (feet >= 4 && feet <= 6 && inches >= 0 && inches <= 11) {
      return `${feet}'${inches}"`;
    }
  }
  
  // Direct check for exact match in options list
  for (let h of HEIGHTS) {
    let cleanH = h.replace(/'/g, ' ').replace(/"/g, '').trim(); // "5 6"
    let wordH = h.replace(/'/g, ' foot ').replace(/"/g, ' inches'); // "5 foot 6 inches"
    if (text.includes(cleanH) || text.includes(wordH)) {
      return h;
    }
  }
  
  return null;
}

// Weight parser: number or skip
function parseWeight(text) {
  text = text.toLowerCase();
  if (text.includes('skip') || text.includes('next') || text.includes('no thank') || text.includes('don\'t want') || text.includes('pass')) {
    return 'skip';
  }
  const num = parseSpokenWordsToNumbers(text);
  if (num && num >= 80 && num <= 350) {
    return num.toString();
  }
  return null;
}

// Waist/Hip parser
function parseWaist(text) {
  const num = parseSpokenWordsToNumbers(text);
  if (num && num >= 24 && num <= 52) {
    return `${num}"`;
  }
  return null;
}

function parseHip(text) {
  const num = parseSpokenWordsToNumbers(text);
  if (num && num >= 32 && num <= 60) {
    return `${num}"`;
  }
  return null;
}

// Radio select option parsers
function parseWaistFit(text) {
  text = text.toLowerCase();
  if (text.includes('slightly relaxed') || text.includes('slight relaxed')) return 'Slightly relaxed';
  if (text.includes('snug') || text.includes('tight') || text.includes('fitted')) return 'Snug';
  if (text.includes('relaxed') || text.includes('loose')) return 'Relaxed';
  return null;
}

function parseRise(text) {
  text = text.toLowerCase();
  if (text.includes('high rise') || text.includes('high')) return 'High rise';
  if (text.includes('mid rise') || text.includes('mid') || text.includes('middle')) return 'Mid rise';
  if (text.includes('low rise') || text.includes('low')) return 'Low rise';
  return null;
}

function parseThighFit(text) {
  text = text.toLowerCase();
  if (text.includes('fitted') || text.includes('tight') || text.includes('snug')) return 'Fitted';
  if (text.includes('relaxed') || text.includes('normal')) return 'Relaxed';
  if (text.includes('loose') || text.includes('wide')) return 'Loose';
  return null;
}

// Brands parser: extract matches from standard list
function parseBrands(text) {
  text = text.toLowerCase();
  let selected = [];
  
  // Mapping colloquial/spoken names to standard brand names
  const mapping = {
    "levi's": "Levi's", "levis": "Levi's", "wrangler": "Wrangler", "lee": "Lee",
    "calvin klein": "Calvin Klein", "calvin": "Calvin Klein", "diesel": "Diesel",
    "g star": "G-Star Raw", "gstar": "G-Star Raw", "g-star": "G-Star Raw",
    "madewell": "Madewell", "everlane": "Everlane",
    "abercrombie": "Abercrombie & Fitch", "fitch": "Abercrombie & Fitch",
    "american eagle": "American Eagle", "aeo": "American Eagle",
    "nudie": "Nudie Jeans", "citizens": "Citizens of Humanity", "humanity": "Citizens of Humanity",
    "ag jeans": "AG Jeans", "ag": "AG Jeans", "paige": "Paige", "7 for all mankind": "7 For All Mankind",
    "seven for all mankind": "7 For All Mankind", "j crew": "J.Crew", "jcrew": "J.Crew",
    "frame": "Frame", "zara": "Zara", "h and m": "H&M", "h & m": "H&M", "hm": "H&M", "gap": "Gap"
  };

  for (let key in mapping) {
    if (text.includes(key)) {
      if (!selected.includes(mapping[key])) {
        selected.push(mapping[key]);
      }
    }
  }

  // Also handles completing the selection
  if (text.includes('that is all') || text.includes('that\'s all') || text.includes('done') || text.includes('next') || text.includes('finished')) {
    // Signal completion if they already have brands, or return empty if none
    return { brands: selected, done: true };
  }

  return selected.length > 0 ? { brands: selected, done: false } : null;
}

// Brand sizes: "I wear size twenty eight"
function parseBrandSize(text) {
  const num = parseSpokenWordsToNumbers(text);
  if (num && num >= 22 && num <= 44) {
    return num.toString();
  }
  return null;
}

// Frustration parser
function parseFrustration(text) {
  text = text.toLowerCase();
  if (text.includes('gap') || text.includes('waist gap')) return 'waist-gap';
  if (text.includes('tight') || text.includes('hip') || text.includes('hips')) return 'hip-tightness';
  if (text.includes('length') || text.includes('long') || text.includes('short')) return 'wrong-length';
  if (text.includes('thigh') || text.includes('thighs')) return 'thigh-fit';
  if (text.includes('rise') || text.includes('sit') || text.includes('waistband')) return 'rise-issues';
  if (text.includes('other') || text.includes('everything') || text.includes('none')) return 'other';
  
  // Fuzzy fallback - match if they say a general description
  for (let frust of FRUSTRATIONS) {
    if (text.includes(frust.label.toLowerCase())) return frust.value;
  }
  return null;
}

// 3. QUESTIONS SCHEMAS
const QUESTIONS = [
  {
    id: 'height',
    title: "What is your height?",
    subtitle: "Drives inseam and length recommendations.",
    speechText: "First up, what is your height? You can tell me in feet and inches, like five foot six.",
    type: 'select',
    options: HEIGHTS,
    validate: (val) => val && val !== '',
    parseVoice: parseHeight,
    errorMsg: "Please select your height from the options."
  },
  {
    id: 'weight',
    title: "What is your weight? (Optional)",
    subtitle: "Calibrates proportional fit; feel free to skip.",
    speechText: "Got it. What is your weight in pounds? You can also skip this if you prefer, just say skip.",
    type: 'number',
    placeholder: "Weight in lbs (e.g. 150)",
    validate: () => true, // Weight is optional, so always valid
    parseVoice: parseWeight,
    errorMsg: "Please enter a valid weight in pounds (80 - 350 lbs) or skip."
  },
  {
    id: 'waist',
    title: "Waist measurement (in inches)",
    subtitle: "Measure around the narrowest point of your waist.",
    speechText: "Excellent. What is your waist measurement in inches? Usually around your narrowest point, between 24 and 52.",
    type: 'select',
    options: WAISTS,
    validate: (val) => val && val !== '',
    parseVoice: parseWaist,
    errorMsg: "Please select your waist size."
  },
  {
    id: 'hip',
    title: "Hip measurement (in inches)",
    subtitle: "Measure around the fullest point of your hips.",
    speechText: "Perfect. Now, what is your hip measurement in inches? This is around the widest point, between 32 and 60.",
    type: 'select',
    options: HIPS,
    validate: (val) => val && val !== '',
    parseVoice: parseHip,
    errorMsg: "Please select your hip size."
  },
  {
    id: 'waistFit',
    title: "How do you like jeans to fit at the waist?",
    subtitle: "Same measurements, different desired comfort levels.",
    speechText: "Understood. How do you like your jeans to fit at the waist? Snug, slightly relaxed, or relaxed?",
    type: 'options',
    options: [
      { value: "Snug", label: "Snug", desc: "Fits closely with minimal gap, feels secure" },
      { value: "Slightly relaxed", label: "Slightly Relaxed", desc: "A little room to breathe, default comfort fit" },
      { value: "Relaxed", label: "Relaxed", desc: "Easy, loose comfort at the waist" }
    ],
    validate: (val) => val && val !== '',
    parseVoice: parseWaistFit,
    errorMsg: "Please pick a waist fit option."
  },
  {
    id: 'rise',
    title: "Where should the waistband sit?",
    subtitle: "Narrows the style and rise recommendations.",
    speechText: "Got it. Where should the waistband sit on your body? High rise, mid rise, or low rise?",
    type: 'options',
    options: [
      { value: "High rise", label: "High Rise", desc: "Sits above the navel" },
      { value: "Mid rise", label: "Mid Rise", desc: "Sits just below the navel" },
      { value: "Low rise", label: "Low Rise", desc: "Sits low on the hips" }
    ],
    validate: (val) => val && val !== '',
    parseVoice: parseRise,
    errorMsg: "Please pick a rise option."
  },
  {
    id: 'thighFit',
    title: "How should jeans fit through the thighs?",
    subtitle: "Second most common fit complaint.",
    speechText: "Nice choice. How should they fit through the thighs? Fitted, relaxed, or loose?",
    type: 'options',
    options: [
      { value: "Fitted", label: "Fitted", desc: "Hugs the thighs, sleek outline" },
      { value: "Relaxed", label: "Relaxed", desc: "Drapes naturally with comfortable ease" },
      { value: "Loose", label: "Loose", desc: "Spacious, baggy comfort throughout" }
    ],
    validate: (val) => val && val !== '',
    parseVoice: parseThighFit,
    errorMsg: "Please pick a thigh fit option."
  },
  {
    id: 'brands',
    title: "Which denim brands have you bought before?",
    subtitle: "Helps us calibrate sizing against other brands you know.",
    speechText: "Understood. Which denim brands have you bought before? You can say several, like Levi's, Madewell, or Gap. Say 'that's all' when you're done listing them.",
    type: 'multi-select',
    options: BRANDS_LIST,
    validate: (val) => Array.isArray(val) && val.length > 0,
    parseVoice: parseBrands,
    errorMsg: "Please select at least one brand."
  },
  {
    id: 'brandSizes',
    title: "What size did you buy in those brands?",
    subtitle: "Helps us anchor your recommendation against known sizing.",
    speechText: "Now, I'll ask for your size in each selected brand.", // Dynamically changed in script
    type: 'brand-sizes',
    validate: (val) => {
      // Ensure all selected brands have a size selected
      return quizState.answers.brands.every(brand => val[brand] && val[brand] !== '');
    },
    parseVoice: parseBrandSize,
    errorMsg: "Please provide a size for each selected brand."
  },
  {
    id: 'frustration',
    title: "Biggest fit frustration when buying jeans?",
    subtitle: "We'll address this in your fit recommendation explanation.",
    speechText: "Finally, what is your biggest fit frustration when buying jeans? For example, waist gap, hip tightness, wrong length, thigh fit, or rise issues?",
    type: 'options-grid',
    options: FRUSTRATIONS,
    validate: (val) => val && val !== '',
    parseVoice: parseFrustration,
    errorMsg: "Please select your biggest fit frustration."
  }
];

// 4. APPLICATION INITIALIZATION & CORE CONTROL
document.addEventListener('DOMContentLoaded', () => {
  // Screen elements
  const screenIntro = document.getElementById('screen-intro');
  const screenManual = document.getElementById('screen-manual');
  const screenVoice = document.getElementById('screen-voice');
  const screenSuccess = document.getElementById('screen-success');
  
  // Navigation trigger buttons
  const btnStartManual = document.getElementById('btn-start-manual');
  const btnStartVoice = document.getElementById('btn-start-voice');
  const btnManualBackNav = document.getElementById('btn-manual-back-nav');
  const btnManualClose = document.getElementById('btn-manual-close');
  const btnManualPrev = document.getElementById('btn-manual-prev');
  const btnManualNext = document.getElementById('btn-manual-next');
  
  // Voice navigation/triggers
  const btnVoiceBackNav = document.getElementById('btn-voice-back-nav');
  const btnVoiceClose = document.getElementById('btn-voice-close');
  const linkVoiceToManual = document.getElementById('link-voice-to-manual');
  const btnVoiceMic = document.getElementById('btn-voice-mic');
  const btnVoiceMute = document.getElementById('btn-voice-mute');
  const btnVoiceKeyboard = document.getElementById('btn-voice-keyboard');
  
  // Collapsible live fit profile panel
  const liveDataToggle = document.getElementById('live-data-toggle');
  const liveDataChevron = document.getElementById('live-data-chevron');
  const liveDataContent = document.getElementById('live-data-content');

  // Edit / Type Modals
  const btnEditTranscript = document.getElementById('btn-edit-transcript');
  const editModal = document.getElementById('edit-modal');
  const editInput = document.getElementById('edit-input');
  const btnCancelEdit = document.getElementById('btn-cancel-edit');
  const btnSaveEdit = document.getElementById('btn-save-edit');
  
  const typeModal = document.getElementById('type-modal');
  const typeModalTitle = document.getElementById('type-modal-title');
  const typeModalOptionsContainer = document.getElementById('type-modal-options-container');
  const typeInput = document.getElementById('type-input');
  const btnCancelType = document.getElementById('btn-cancel-type');
  const btnSubmitType = document.getElementById('btn-submit-type');

  const btnManualRedirect = document.getElementById('btn-manual-redirect');

  // Initialize Lucide Icons
  lucide.createIcons();

  // Check for saved profile to enable Resume feature
  const btnLoadSaved = document.getElementById('btn-load-saved');
  const savedProfile = localStorage.getItem('jackie_fit_profile');
  if (savedProfile) {
    try {
      const parsed = JSON.parse(savedProfile);
      if (parsed && parsed.height && parsed.waist) {
        btnLoadSaved.style.display = 'block';
        btnLoadSaved.addEventListener('click', () => {
          quizState.answers = parsed;
          completeQuiz();
        });
      }
    } catch (e) {
      console.error("Error parsing saved profile:", e);
    }
  }

  // Screen routing function
  function showScreen(screenToShow) {
    [screenIntro, screenManual, screenVoice, screenSuccess].forEach(screen => {
      screen.classList.remove('active');
      setTimeout(() => { screen.style.display = 'none'; }, 300);
    });
    
    setTimeout(() => {
      screenToShow.style.display = 'flex';
      setTimeout(() => {
        screenToShow.classList.add('active');
      }, 50);
    }, 300);
  }

  // --- MANUAL FLOW LOGIC ---
  btnStartManual.addEventListener('click', () => {
    quizState.mode = 'manual';
    quizState.currentStepIndex = 0;
    showScreen(screenManual);
    renderManualQuestion();
  });

  btnManualBackNav.addEventListener('click', exitQuiz);
  btnManualClose.addEventListener('click', exitQuiz);

  btnManualPrev.addEventListener('click', () => {
    if (quizState.currentStepIndex > 0) {
      quizState.currentStepIndex--;
      renderManualQuestion();
    }
  });

  btnManualNext.addEventListener('click', () => {
    const question = QUESTIONS[quizState.currentStepIndex];
    let value = quizState.answers[question.id];
    
    if (question.id === 'brandSizes') {
      // Validate dynamic compound field
      const isValid = question.validate(value);
      if (!isValid) {
        showManualValidationError(question.errorMsg);
        return;
      }
    } else {
      const isValid = question.validate(value);
      if (!isValid) {
        showManualValidationError(question.errorMsg);
        return;
      }
    }
    
    // Save state and proceed
    if (quizState.currentStepIndex < QUESTIONS.length - 1) {
      quizState.currentStepIndex++;
      renderManualQuestion();
    } else {
      completeQuiz();
    }
  });

  function showManualValidationError(msg) {
    const errorEl = document.createElement('div');
    errorEl.className = 'error-banner';
    errorEl.innerHTML = `<i data-lucide="alert-circle" style="width:16px;height:16px;"></i> <span>${msg}</span>`;
    
    // Clean old banners
    const existing = document.querySelector('.error-banner');
    if (existing) existing.remove();
    
    const container = document.getElementById('manual-question-container');
    container.insertBefore(errorEl, container.firstChild);
    lucide.createIcons();
    
    setTimeout(() => {
      errorEl.classList.add('fade-out');
      setTimeout(() => errorEl.remove(), 400);
    }, 2500);
  }

  function renderManualQuestion() {
    const container = document.getElementById('manual-question-container');
    container.innerHTML = ''; // Clear container
    
    const question = QUESTIONS[quizState.currentStepIndex];
    
    // Progress
    const stepNum = quizState.currentStepIndex + 1;
    const totalSteps = QUESTIONS.length;
    const pct = (stepNum / totalSteps) * 100;
    document.getElementById('manual-progress-fill').style.width = `${pct}%`;
    document.getElementById('manual-progress-text').textContent = `Step ${stepNum} of ${totalSteps}`;
    
    // Back button visibility
    btnManualPrev.style.visibility = quizState.currentStepIndex === 0 ? 'hidden' : 'visible';
    btnManualNext.textContent = quizState.currentStepIndex === totalSteps - 1 ? 'Finish' : 'Next';

    // Title & description HTML
    const headerHtml = `
      <h2 class="question-title" id="q-title-${question.id}">${question.title}</h2>
      <p class="question-subtitle">${question.subtitle}</p>
    `;
    
    const elementWrap = document.createElement('div');
    elementWrap.innerHTML = headerHtml;
    container.appendChild(elementWrap);

    const inputWrap = document.createElement('div');
    inputWrap.className = 'quiz-input-wrap';

    // Render input based on type
    if (question.type === 'select') {
      const selectId = `select-${question.id}`;
      let selectHtml = `
        <div class="select-wrapper">
          <select id="${selectId}" class="form-select">
            <option value="" disabled ${quizState.answers[question.id] === '' ? 'selected' : ''}>Choose Option...</option>
      `;
      question.options.forEach(opt => {
        selectHtml += `<option value="${opt}" ${quizState.answers[question.id] === opt ? 'selected' : ''}>${opt}</option>`;
      });
      selectHtml += `</select></div>`;
      inputWrap.innerHTML = selectHtml;
      container.appendChild(inputWrap);
      
      document.getElementById(selectId).addEventListener('change', (e) => {
        quizState.answers[question.id] = e.target.value;
      });

    } else if (question.type === 'number') {
      const inputId = `input-${question.id}`;
      const skipId = `btn-skip-${question.id}`;
      
      let numHtml = `
        <input type="number" id="${inputId}" placeholder="${question.placeholder}" class="form-input" value="${quizState.answers[question.id]}" min="80" max="350">
        <button class="btn btn-secondary btn-block" id="${skipId}">Skip this step</button>
      `;
      inputWrap.innerHTML = numHtml;
      container.appendChild(inputWrap);
      
      const inputEl = document.getElementById(inputId);
      inputEl.addEventListener('input', (e) => {
        quizState.answers[question.id] = e.target.value;
      });
      
      document.getElementById(skipId).addEventListener('click', () => {
        quizState.answers[question.id] = 'skip';
        inputEl.value = '';
        if (quizState.currentStepIndex < QUESTIONS.length - 1) {
          quizState.currentStepIndex++;
          renderManualQuestion();
        }
      });

    } else if (question.type === 'options') {
      let optHtml = `<div class="options-list">`;
      question.options.forEach(opt => {
        const isSelected = quizState.answers[question.id] === opt.value;
        optHtml += `
          <div class="option-card ${isSelected ? 'selected' : ''}" data-val="${opt.value}">
            <div class="option-indicator"></div>
            <div>
              <div class="option-label">${opt.label}</div>
              <div class="option-desc">${opt.desc}</div>
            </div>
          </div>
        `;
      });
      optHtml += `</div>`;
      inputWrap.innerHTML = optHtml;
      container.appendChild(inputWrap);
      
      document.querySelectorAll('.option-card').forEach(card => {
        card.addEventListener('click', () => {
          document.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          quizState.answers[question.id] = card.getAttribute('data-val');
        });
      });

    } else if (question.type === 'options-grid') {
      let optHtml = `<div class="options-list">`;
      question.options.forEach(opt => {
        const isSelected = quizState.answers[question.id] === opt.value;
        optHtml += `
          <div class="option-card ${isSelected ? 'selected' : ''}" data-val="${opt.value}">
            <div class="option-indicator"></div>
            <div>
              <div class="option-label">${opt.label}</div>
              <div class="option-desc">${opt.desc}</div>
            </div>
          </div>
        `;
      });
      optHtml += `</div>`;
      inputWrap.innerHTML = optHtml;
      container.appendChild(inputWrap);
      
      document.querySelectorAll('.option-card').forEach(card => {
        card.addEventListener('click', () => {
          document.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          quizState.answers[question.id] = card.getAttribute('data-val');
        });
      });

    } else if (question.type === 'multi-select') {
      let brandHtml = `<div class="brand-grid-container"><div class="brand-grid">`;
      question.options.forEach(brand => {
        const isSelected = quizState.answers[question.id].includes(brand);
        brandHtml += `
          <div class="brand-card ${isSelected ? 'selected' : ''}" data-val="${brand}">
            <div class="brand-name">${brand}</div>
            <div class="brand-checkbox"></div>
          </div>
        `;
      });
      brandHtml += `</div></div>`;
      inputWrap.innerHTML = brandHtml;
      container.appendChild(inputWrap);
      
      document.querySelectorAll('.brand-card').forEach(card => {
        card.addEventListener('click', () => {
          const brandVal = card.getAttribute('data-val');
          let currentList = quizState.answers[question.id];
          
          if (currentList.includes(brandVal)) {
            // Remove
            currentList = currentList.filter(item => item !== brandVal);
            card.classList.remove('selected');
          } else {
            // Add
            currentList.push(brandVal);
            card.classList.add('selected');
          }
          quizState.answers[question.id] = currentList;
        });
      });

    } else if (question.type === 'brand-sizes') {
      const selectedBrands = quizState.answers.brands;
      if (selectedBrands.length === 0) {
        inputWrap.innerHTML = `<p class="text-muted text-center" style="margin-top:20px;">No brands were selected. Go back to select brands.</p>`;
        container.appendChild(inputWrap);
        return;
      }
      
      let sizeHtml = `<div class="brand-grid-container" style="max-height: 300px;"><div class="options-list">`;
      selectedBrands.forEach(brand => {
        const currentSize = quizState.answers.brandSizes[brand] || '';
        sizeHtml += `
          <div style="margin-bottom:12px;">
            <label style="font-size:0.875rem; font-weight:600; display:block; margin-bottom:6px;">Your size in ${brand}</label>
            <div class="select-wrapper">
              <select class="form-select select-brand-size" data-brand="${brand}">
                <option value="" disabled ${currentSize === '' ? 'selected' : ''}>Choose Size...</option>
        `;
        DENIM_SIZES.forEach(size => {
          sizeHtml += `<option value="${size}" ${currentSize === size ? 'selected' : ''}>Size ${size}</option>`;
        });
        sizeHtml += `
              </select>
            </div>
          </div>
        `;
      });
      sizeHtml += `</div></div>`;
      inputWrap.innerHTML = sizeHtml;
      container.appendChild(inputWrap);
      
      document.querySelectorAll('.select-brand-size').forEach(select => {
        select.addEventListener('change', (e) => {
          const b = select.getAttribute('data-brand');
          quizState.answers.brandSizes[b] = e.target.value;
        });
      });
    }
    
    // Smooth transition
    inputWrap.style.opacity = '0';
    setTimeout(() => { inputWrap.style.opacity = '1'; inputWrap.style.transition = 'opacity 0.25s ease'; }, 50);
  }

  // --- AI VOICE STYLIST FLOW ---
  btnStartVoice.addEventListener('click', () => {
    quizState.mode = 'voice';
    quizState.currentStepIndex = 0;
    quizState.voiceActiveBrandIndex = 0;
    showScreen(screenVoice);
    initVoiceStylist();
  });

  btnVoiceBackNav.addEventListener('click', exitQuiz);
  btnVoiceClose.addEventListener('click', exitQuiz);
  linkVoiceToManual.addEventListener('click', (e) => {
    e.preventDefault();
    stopAllSpeechAndListening();
    quizState.mode = 'manual';
    showScreen(screenManual);
    renderManualQuestion();
  });

  // Mute voice
  btnVoiceMute.addEventListener('click', () => {
    quizState.voiceMuted = !quizState.voiceMuted;
    btnVoiceMute.classList.toggle('active', quizState.voiceMuted);
    const muteIcon = btnVoiceMute.querySelector('i');
    if (quizState.voiceMuted) {
      muteIcon.setAttribute('data-lucide', 'volume-x');
      synthesis.cancel(); // Stop talking immediately if muted
    } else {
      muteIcon.setAttribute('data-lucide', 'volume-2');
    }
    lucide.createIcons();
  });

  // Mic Button Toggle
  btnVoiceMic.addEventListener('click', () => {
    if (quizState.voiceListeningActive) {
      stopListening();
    } else {
      synthesis.cancel(); // Interrupt speech to listen
      startListening();
    }
  });

  // Keyboard Button Trigger
  btnVoiceKeyboard.addEventListener('click', openTypingFallback);

  // Live progress panel collapsible
  liveDataToggle.addEventListener('click', () => {
    liveDataChevron.classList.toggle('open');
    if (liveDataContent.style.display === 'none') {
      liveDataContent.style.display = 'block';
      updateLiveProgressPanel();
    } else {
      liveDataContent.style.display = 'none';
    }
  });

  // 5. WEB SPEECH API CONTROL FLOW
  function initVoiceStylist() {
    updateLiveProgressPanel();
    
    // Start greeting
    let greetingText = "Hello! I am Jackie, your AI fit stylist. I am going to ask you ten quick questions to find your perfect denim fit. Let's start with your height. What is your height?";
    speak(greetingText, () => {
      startListening();
    });
  }

  // Text-To-Speech (TTS)
  function speak(text, callback) {
    synthesis.cancel();
    
    if (quizState.voiceMuted) {
      // Just simulate display and callback immediately if muted
      updateSpeechBubbleAI(text);
      if (callback) {
        // Wait 1.5 seconds to simulate talking
        setTimeout(callback, 2000);
      }
      return;
    }
    
    setVisualizerState('speaking');
    updateSpeechBubbleAI(text);
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95; // Slightly slower, more professional stylist cadence
    utterance.pitch = 1.0;
    
    // Select standard English female voice if available
    const voices = synthesis.getVoices();
    const femaleVoice = voices.find(voice => voice.lang.includes('en') && (voice.name.includes('Google US English') || voice.name.includes('Zira') || voice.name.includes('Samantha')));
    if (femaleVoice) {
      utterance.voice = femaleVoice;
    }

    utterance.onend = () => {
      setVisualizerState('idle');
      quizState.voiceSpeechActive = false;
      if (callback) callback();
    };

    utterance.onerror = () => {
      setVisualizerState('idle');
      quizState.voiceSpeechActive = false;
      if (callback) callback(); // Fail gracefully
    };

    quizState.voiceSpeechActive = true;
    synthesis.speak(utterance);
  }

  // Speech-To-Text (STT)
  function startListening() {
    if (!recognition) {
      // No browser support
      openTypingFallback();
      return;
    }

    try {
      recognition.stop(); // Stop any legacy session
    } catch(e) {}

    setVisualizerState('listening');
    updateSpeechBubbleUser("Listening...", true);
    
    recognition.onstart = () => {
      quizState.voiceListeningActive = true;
      btnVoiceMic.classList.add('listening');
      document.getElementById('voice-status').textContent = "Listening to you...";
    };

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const displayTranscript = finalTranscript || interimTranscript;
      updateSpeechBubbleUser(displayTranscript, false);

      if (finalTranscript) {
        stopListening();
        processVoiceInput(finalTranscript);
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);
      stopListening();
      if (event.error === 'not-allowed') {
        document.getElementById('voice-status').textContent = "Mic permission denied. Switching to keyboard.";
        setTimeout(openTypingFallback, 1500);
      } else if (event.error === 'no-speech') {
        document.getElementById('voice-status').textContent = "No speech detected.";
        setTimeout(() => {
          const currentQuestion = getVoiceCurrentQuestionString();
          speak("Sorry, I didn't catch that. " + currentQuestion.speakText, () => startListening());
        }, 1000);
      }
    };

    recognition.onend = () => {
      quizState.voiceListeningActive = false;
      btnVoiceMic.classList.remove('listening');
    };

    recognition.start();
  }

  function stopListening() {
    if (recognition && quizState.voiceListeningActive) {
      recognition.stop();
      quizState.voiceListeningActive = false;
      btnVoiceMic.classList.remove('listening');
      setVisualizerState('idle');
      document.getElementById('voice-status').textContent = "Processing...";
    }
  }

  function stopAllSpeechAndListening() {
    synthesis.cancel();
    stopListening();
    if (redirectTimer) clearTimeout(redirectTimer);
  }

  // Visualizer Animation Toggle states: 'idle', 'speaking', 'listening', 'thinking'
  function setVisualizerState(state) {
    const waves = document.getElementById('voice-waves');
    waves.className = 'visualizer-waves'; // reset
    if (state !== 'idle') {
      waves.classList.add(state);
    }
  }

  function updateSpeechBubbleAI(text) {
    document.getElementById('speech-bubble-ai').innerHTML = `<p>${text}</p>`;
  }

  function updateSpeechBubbleUser(text, showLoader = false) {
    const bubble = document.getElementById('speech-bubble-user');
    const transcriptEl = document.getElementById('user-transcript');
    
    bubble.style.display = 'flex';
    transcriptEl.textContent = text;
    
    if (showLoader) {
      transcriptEl.classList.add('text-muted');
    } else {
      transcriptEl.classList.remove('text-muted');
    }
  }

  // --- TRANSCRIPT EDITS & TYPING FALLBACKS ---
  // Allow user to tap transcript and fix a misheard input
  btnEditTranscript.addEventListener('click', () => {
    stopAllSpeechAndListening();
    const currentText = document.getElementById('user-transcript').textContent;
    editInput.value = currentText !== '...' && currentText !== 'Listening...' ? currentText : '';
    editModal.classList.add('active');
    editInput.focus();
  });

  btnCancelEdit.addEventListener('click', () => {
    editModal.classList.remove('active');
    // Resume listening
    startListening();
  });

  btnSaveEdit.addEventListener('click', () => {
    editModal.classList.remove('active');
    const val = editInput.value.trim();
    if (val) {
      updateSpeechBubbleUser(val, false);
      processVoiceInput(val);
    }
  });

  // Standard typing fallback modal
  function openTypingFallback() {
    stopAllSpeechAndListening();
    const question = getVoiceCurrentQuestionString();
    
    typeModalTitle.textContent = question.title;
    typeInput.value = '';
    
    // Dynamically insert shortcut badges for single-selection steps to make it ultra-fast
    typeModalOptionsContainer.innerHTML = '';
    if (question.type === 'select' || question.type === 'options' || question.type === 'options-grid') {
      const opts = question.type === 'select' ? question.options : question.options.map(o => o.label || o.value);
      
      opts.slice(0, 12).forEach(optVal => {
        const badge = document.createElement('span');
        badge.className = 'badge-option';
        badge.textContent = optVal;
        badge.addEventListener('click', () => {
          typeInput.value = optVal;
          typeInput.focus();
        });
        typeModalOptionsContainer.appendChild(badge);
      });
    } else if (question.type === 'multi-select') {
      // Show first 6 brands
      BRANDS_LIST.slice(0, 8).forEach(b => {
        const badge = document.createElement('span');
        badge.className = 'badge-option';
        badge.textContent = b;
        badge.addEventListener('click', () => {
          if (typeInput.value) {
            typeInput.value += ", " + b;
          } else {
            typeInput.value = b;
          }
          typeInput.focus();
        });
        typeModalOptionsContainer.appendChild(badge);
      });
    }

    typeModal.classList.add('active');
    typeInput.focus();
  }

  btnCancelType.addEventListener('click', () => {
    typeModal.classList.remove('active');
    startListening();
  });

  btnSubmitType.addEventListener('click', () => {
    typeModal.classList.remove('active');
    const val = typeInput.value.trim();
    if (val) {
      updateSpeechBubbleUser(val, false);
      processVoiceInput(val);
    }
  });

  // Get active step structure specifically for voice controller
  function getVoiceCurrentQuestionString() {
    const question = QUESTIONS[quizState.currentStepIndex];
    if (question.id === 'brandSizes') {
      const activeBrand = quizState.answers.brands[quizState.voiceActiveBrandIndex];
      return {
        id: 'brandSizes',
        title: `What size do you wear in ${activeBrand}?`,
        subtitle: `Size for ${activeBrand}`,
        speakText: `What size did you wear in ${activeBrand}? You can say a size from twenty-four to forty.`,
        type: 'select',
        options: DENIM_SIZES
      };
    }
    return question;
  }

  // --- NLP PROCESSING AND STATE MACHINE FOR VOICE FLOW ---
  function processVoiceInput(transcript) {
    setVisualizerState('thinking');
    document.getElementById('voice-status').textContent = "Understanding...";

    const currentQuestion = getVoiceCurrentQuestionString();
    
    // Height Step
    if (currentQuestion.id === 'height') {
      const val = parseHeight(transcript);
      if (val) {
        quizState.answers.height = val;
        updateLiveProgressPanel();
        speakConfirmAndGoNext(`Height ${val.replace(/'/g, ' foot ').replace(/"/g, ' inches')}.`);
      } else {
        voiceFailReprompt(currentQuestion);
      }
    } 
    // Weight Step
    else if (currentQuestion.id === 'weight') {
      const val = parseWeight(transcript);
      if (val) {
        quizState.answers.weight = val;
        updateLiveProgressPanel();
        const conf = val === 'skip' ? "Skipping weight." : `${val} pounds.`;
        speakConfirmAndGoNext(conf);
      } else {
        voiceFailReprompt(currentQuestion);
      }
    } 
    // Waist Step
    else if (currentQuestion.id === 'waist') {
      const val = parseWaist(transcript);
      if (val) {
        quizState.answers.waist = val;
        updateLiveProgressPanel();
        speakConfirmAndGoNext(`Waist size ${val.replace(/"/g, ' inches')}.`);
      } else {
        voiceFailReprompt(currentQuestion);
      }
    } 
    // Hip Step
    else if (currentQuestion.id === 'hip') {
      const val = parseHip(transcript);
      if (val) {
        quizState.answers.hip = val;
        updateLiveProgressPanel();
        speakConfirmAndGoNext(`Hip size ${val.replace(/"/g, ' inches')}.`);
      } else {
        voiceFailReprompt(currentQuestion);
      }
    } 
    // Waist Fit Step
    else if (currentQuestion.id === 'waistFit') {
      const val = parseWaistFit(transcript);
      if (val) {
        quizState.answers.waistFit = val;
        updateLiveProgressPanel();
        speakConfirmAndGoNext(`Got it, ${val}.`);
      } else {
        voiceFailReprompt(currentQuestion);
      }
    } 
    // Rise Step
    else if (currentQuestion.id === 'rise') {
      const val = parseRise(transcript);
      if (val) {
        quizState.answers.rise = val;
        updateLiveProgressPanel();
        speakConfirmAndGoNext(`${val}, nice.`);
      } else {
        voiceFailReprompt(currentQuestion);
      }
    } 
    // Thigh Fit Step
    else if (currentQuestion.id === 'thighFit') {
      const val = parseThighFit(transcript);
      if (val) {
        quizState.answers.thighFit = val;
        updateLiveProgressPanel();
        speakConfirmAndGoNext(`Got it, ${val}.`);
      } else {
        voiceFailReprompt(currentQuestion);
      }
    } 
    // Brands bought before Step
    else if (currentQuestion.id === 'brands') {
      const res = parseBrands(transcript);
      if (res && res.brands.length > 0) {
        // Merge list
        res.brands.forEach(b => {
          if (!quizState.answers.brands.includes(b)) {
            quizState.answers.brands.push(b);
          }
        });
        
        updateLiveProgressPanel();

        // If they signal finish or we determine they are done
        if (res.done) {
          moveToNextVoiceStep();
        } else {
          // Ask if they have more brands, or want to proceed
          speak(`Added ${quizState.answers.brands.join(' and ')}. Any other brands, or should we move on?`, () => {
            startListening();
          });
        }
      } else {
        // If they said skip, done, or next without brands, but we already have some
        if (quizState.answers.brands.length > 0 && (transcript.includes('done') || transcript.includes('next') || transcript.includes('move on') || transcript.includes('that\'s all'))) {
          moveToNextVoiceStep();
        } else {
          speak("I didn't recognize any denim brands in your response. You can name brands like Levi's, Wrangler, Madewell, or Gap. Or say skip to proceed.", () => {
            startListening();
          });
        }
      }
    } 
    // Brand sizing dynamic sub-steps
    else if (currentQuestion.id === 'brandSizes') {
      const val = parseBrandSize(transcript);
      const activeBrand = quizState.answers.brands[quizState.voiceActiveBrandIndex];
      
      if (val) {
        quizState.answers.brandSizes[activeBrand] = val;
        updateLiveProgressPanel();
        
        // Check if we have more brands to query
        if (quizState.voiceActiveBrandIndex < quizState.answers.brands.length - 1) {
          quizState.voiceActiveBrandIndex++;
          const nextBrand = quizState.answers.brands[quizState.voiceActiveBrandIndex];
          speak(`Got it. And what size do you wear in ${nextBrand}?`, () => {
            startListening();
          });
        } else {
          // Finished all brands sizes
          moveToNextVoiceStep();
        }
      } else {
        // Let them fail or skip brand size
        if (transcript.includes('skip') || transcript.includes('don\'t know') || transcript.includes('not sure')) {
          quizState.answers.brandSizes[activeBrand] = 'skip';
          if (quizState.voiceActiveBrandIndex < quizState.answers.brands.length - 1) {
            quizState.voiceActiveBrandIndex++;
            const nextBrand = quizState.answers.brands[quizState.voiceActiveBrandIndex];
            speak(`Skipping that. What size do you wear in ${nextBrand}?`, () => {
              startListening();
            });
          } else {
            moveToNextVoiceStep();
          }
        } else {
          speak(`Please say a number size for ${activeBrand}, like twenty eight, or say skip.`, () => {
            startListening();
          });
        }
      }
    } 
    // Frustration Step (Final)
    else if (currentQuestion.id === 'frustration') {
      const val = parseFrustration(transcript);
      if (val) {
        quizState.answers.frustration = val;
        updateLiveProgressPanel();
        
        // Final screen
        completeQuiz();
      } else {
        // Fallback to "Other" if they answer but we can't classify
        quizState.answers.frustration = 'other';
        updateLiveProgressPanel();
        completeQuiz();
      }
    }
  }

  function voiceFailReprompt(question) {
    const errorTxt = `Sorry, I couldn't quite map that. Can you repeat, or specify ${question.title.toLowerCase().replace('?', '')}`;
    speak(errorTxt, () => {
      startListening();
    });
  }

  function speakConfirmAndGoNext(confirmationText) {
    quizState.currentStepIndex++;
    
    // Safety check
    if (quizState.currentStepIndex >= QUESTIONS.length) {
      completeQuiz();
      return;
    }

    const nextQuestion = getVoiceCurrentQuestionString();
    let speechToSay = `${confirmationText} ${nextQuestion.speakText}`;
    
    speak(speechToSay, () => {
      startListening();
    });
  }

  function moveToNextVoiceStep() {
    quizState.currentStepIndex++;
    if (quizState.currentStepIndex >= QUESTIONS.length) {
      completeQuiz();
      return;
    }
    const nextQuestion = getVoiceCurrentQuestionString();
    speak(`Got it. ${nextQuestion.speakText}`, () => {
      startListening();
    });
  }

  // Update Collapsible Panel values
  function updateLiveProgressPanel() {
    const summaryEl = document.getElementById('voice-fit-profile-summary');
    summaryEl.innerHTML = '';
    
    const fields = [
      { key: 'height', label: 'Height' },
      { key: 'weight', label: 'Weight' },
      { key: 'waist', label: 'Waist' },
      { key: 'hip', label: 'Hips' },
      { key: 'waistFit', label: 'Waist Fit' },
      { key: 'rise', label: 'Rise' },
      { key: 'thighFit', label: 'Thigh' },
      { key: 'brands', label: 'Brands', isArray: true }
    ];

    fields.forEach(field => {
      const val = quizState.answers[field.key];
      let displayVal = '—';
      
      if (field.isArray) {
        displayVal = val.length > 0 ? `${val.length} selected` : '—';
      } else if (val) {
        displayVal = val === 'skip' ? 'Skipped' : val;
      }

      const li = document.createElement('li');
      li.innerHTML = `<span>${field.label}:</span> <span class="val">${displayVal}</span>`;
      summaryEl.appendChild(li);
    });
  }

  // --- GENERAL UTILS & TRANSITIONS ---
  function exitQuiz() {
    stopAllSpeechAndListening();
    
    // Clear answers
    quizState.answers = {
      height: '', weight: '', waist: '', hip: '', waistFit: '', rise: '', thighFit: '', brands: [], brandSizes: {}, frustration: ''
    };
    quizState.currentStepIndex = 0;
    quizState.mode = null;
    
    showScreen(screenIntro);
  }

  // Calculate size recommendation
  function computeFitRecommendation() {
    const wStr = quizState.answers.waist;
    const hStr = quizState.answers.height;
    
    let waistInt = wStr ? parseInt(wStr.replace(/"/g, '')) : 30; // default 30 if error
    let heightFeet = 5;
    let heightInches = 6;
    
    if (hStr) {
      const match = hStr.match(/(\d+)'(\d+)"/);
      if (match) {
        heightFeet = parseInt(match[1]);
        heightInches = parseInt(match[2]);
      }
    }
    
    const heightInInches = (heightFeet * 12) + heightInches;

    // 1. Recommended Inseam/Length
    let recInseam = 30;
    if (heightInInches < 61) recInseam = 26; // Under 5'1"
    else if (heightInInches < 64) recInseam = 28; // 5'1" to 5'3"
    else if (heightInInches < 68) recInseam = 30; // 5'4" to 5'7"
    else if (heightInInches < 72) recInseam = 32; // 5'8" to 5'11"
    else recInseam = 34; // 6'0"+

    // 2. Size Tuning depending on Waist Fit selection
    let tunedSize = waistInt;
    const fitPref = quizState.answers.waistFit;
    if (fitPref === 'Snug') {
      tunedSize = waistInt; // Keep true size
    } else if (fitPref === 'Slightly relaxed') {
      tunedSize = waistInt; // Default true size, style allows relax
    } else if (fitPref === 'Relaxed') {
      tunedSize = waistInt + 1; // Size up for slouchier look
    }

    // 3. Select a primary brand sizing reference
    let brandRef = 'standard';
    let brandRefSize = tunedSize;
    const selectedBrands = quizState.answers.brands;
    if (selectedBrands.length > 0) {
      brandRef = selectedBrands[0];
      brandRefSize = quizState.answers.brandSizes[brandRef] || tunedSize;
    }

    // 4. Frustration warning resolution
    let recommendationExplanation = "Your dimensions map to a standard fit.";
    const frust = quizState.answers.frustration;
    if (frust === 'waist-gap') {
      recommendationExplanation = "We've mapped you to our Contour Fit line to eliminate the waist gap.";
    } else if (frust === 'hip-tightness') {
      recommendationExplanation = "Our Curvy Cut is selected to give you 2\" extra inches of room in the hip and seat.";
    } else if (frust === 'wrong-length') {
      recommendationExplanation = `We've assigned a custom ${recInseam}" inseam to fit your proportion perfectly.`;
    } else if (frust === 'thigh-fit') {
      recommendationExplanation = "We recommend our Athletic Fit which offers a wider cut in the thigh.";
    }

    return {
      size: tunedSize,
      inseam: recInseam,
      cut: quizState.answers.rise || 'Mid rise',
      leg: quizState.answers.thighFit || 'Relaxed',
      brandRef: brandRef,
      brandSize: brandRefSize,
      note: recommendationExplanation
    };
  }

  // Finish quiz, compute data, populate screen-success, trigger redirect
  function completeQuiz() {
    stopAllSpeechAndListening();
    
    // Save to local storage for "Resume-where-you-left-off" capability
    try {
      localStorage.setItem('jackie_fit_profile', JSON.stringify(quizState.answers));
    } catch (e) {
      console.error("Error saving profile to localStorage:", e);
    }
    
    const rec = computeFitRecommendation();
    
    // Populate Success UI
    const grid = document.getElementById('fit-summary-grid');
    grid.innerHTML = `
      <div class="summary-item">
        <span class="label">Recommended Size</span>
        <span class="val">${rec.size}" Waist</span>
      </div>
      <div class="summary-item">
        <span class="label">Inseam Length</span>
        <span class="val">${rec.inseam}" Inseam</span>
      </div>
      <div class="summary-item">
        <span class="label">Ideal Rise</span>
        <span class="val">${rec.cut}</span>
      </div>
      <div class="summary-item">
        <span class="label">Thigh Cut</span>
        <span class="val">${rec.leg}</span>
      </div>
      <div class="summary-item" style="grid-column: span 2;">
        <span class="label">Style Fit Note</span>
        <span class="val" style="font-size:0.8rem; font-weight:500; color:var(--brand-accent);">${rec.note}</span>
      </div>
    `;

    showScreen(screenSuccess);

    // Speak final recommendation if in voice mode
    if (quizState.mode === 'voice') {
      const speakSuccess = `Excellent! I have completed your fit profile. I recommend a size ${rec.size} waist, with a ${rec.inseam} inch inseam, in a ${rec.cut}. I'm redirecting you to our catalog now.`;
      speak(speakSuccess);
    }

    // Build redirect link
    const searchParams = new URLSearchParams();
    searchParams.append('height', quizState.answers.height || '');
    searchParams.append('weight', quizState.answers.weight || '');
    searchParams.append('waist', quizState.answers.waist || '');
    searchParams.append('hip', quizState.answers.hip || '');
    searchParams.append('waistFit', quizState.answers.waistFit || '');
    searchParams.append('rise', quizState.answers.rise || '');
    searchParams.append('thighFit', quizState.answers.thighFit || '');
    
    const bStr = quizState.answers.brands.join(',');
    searchParams.append('brands', bStr);
    
    const sizes = [];
    for (let b in quizState.answers.brandSizes) {
      sizes.push(`${b}:${quizState.answers.brandSizes[b]}`);
    }
    searchParams.append('brandSizes', sizes.join(','));
    searchParams.append('frustration', quizState.answers.frustration || '');
    searchParams.append('recSize', rec.size.toString());
    searchParams.append('recInseam', rec.inseam.toString());

    const targetUrl = `https://jackie-jeans.vercel.app/?${searchParams.toString()}`;

    // Automatic redirect countdown
    let secondsLeft = 5;
    const progressFill = document.getElementById('redirect-progress-fill');
    const redirectStatus = document.getElementById('redirect-status');
    
    progressFill.style.width = '0%';
    redirectStatus.textContent = `Redirecting to Jackie Jeans in ${secondsLeft} seconds...`;

    const interval = setInterval(() => {
      secondsLeft--;
      if (secondsLeft > 0) {
        redirectStatus.textContent = `Redirecting to Jackie Jeans in ${secondsLeft} seconds...`;
        progressFill.style.width = `${((5 - secondsLeft) / 5) * 100}%`;
      } else {
        clearInterval(interval);
        progressFill.style.width = '100%';
        redirectStatus.textContent = "Redirecting...";
        window.location.href = targetUrl;
      }
    }, 1000);

    btnManualRedirect.onclick = () => {
      clearInterval(interval);
      window.location.href = targetUrl;
    };
  }
});
