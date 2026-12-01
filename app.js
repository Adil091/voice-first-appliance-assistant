/* ==========================================
   CONFIG
========================================== */

const CONFIG = {
  DEMO_MODE: true,
  DEBUG: true,

  MAX_CLARIFY_ATTEMPTS: 2,

  INTENT_CONFIDENCE_WORDS: {
    ADVANCE: [
      "step completed",
      "completed",
      "complete",
      "done",
      "finished",
      "continue",
      "next step",
      "continue setup",
      "yes"
    ],

    REPEAT: [
      "repeat instruction",
      "repeat",
      "again"
    ],

    FALLBACK: [
      "i need help",
      "need help",
      "support",
      "help"
    ],

    NEGATIVE: [
      "no",
      "nah",
      "not done",
      "incomplete",
      "not yet",
      "problem",
      "issue"
    ]
  },

  GEMINI_API_KEY:
    window.GEMINI_API_KEY || "",

  GEMINI_MODEL:
    "gemini-2.5-flash"
};

/* ==========================================
   STATES
========================================== */

const STATES = {
  AWAIT_PRODUCT: "AWAIT_PRODUCT",
  AWAIT_START: "AWAIT_START",
  SETUP_STEP: "SETUP_STEP",
  FALLBACK: "FALLBACK",
  COMPLETE: "COMPLETE"
};

/* ==========================================
   APP STATE
========================================== */

const AppState = {
  appState: STATES.AWAIT_PRODUCT,

  catalog: {},

  currentProduct: null,

  stepIndex: 0,

  clarifyAttempts: 0,

  transcript: "",

  lastSpokenMessage: "",

  currentStepAlreadySpoken: false,

  processingVoice: false,

  isListening: false,

  isSpeaking: false,

  qrScannerActive: false,

  demoMode: CONFIG.DEMO_MODE
};

/* ==========================================
   DOM CACHE
========================================== */

const DOM = {};

/* ==========================================
   LOGGER
========================================== */

function log(...args) {
  if (CONFIG.DEBUG) {
    console.log("[APP]", ...args);
  }
}

/* ==========================================
   DOM CACHE
========================================== */

function cacheDOM() {
  log("Caching DOM elements...");

  DOM.statusBadge =
    document.getElementById("status-badge");

  DOM.transcriptText =
    document.getElementById("transcript-text");

  DOM.welcomeScreen =
    document.getElementById("welcome-screen");

  DOM.productScreen =
    document.getElementById("product-screen");

  DOM.setupScreen =
    document.getElementById("setup-screen");

  DOM.fallbackScreen =
    document.getElementById("fallback-screen");

  DOM.completionScreen =
    document.getElementById("completion-screen");

  DOM.completionTitle =
    document.getElementById("completion-title");

  DOM.demoProducts =
    document.getElementById("demo-products");

  DOM.stepCounter =
    document.getElementById("step-counter");

  DOM.progressFill =
    document.getElementById("progress-fill");

  DOM.instructionText =
    document.getElementById("instruction-text");

  DOM.questionText =
    document.getElementById("question-text");

  DOM.productName =
    document.getElementById("product-name");

  DOM.productConfirmation =
    document.getElementById(
      "product-confirmation"
    );

  DOM.bonusTip =
    document.getElementById("bonus-tip");

  DOM.enterCodeBtn =
    document.getElementById("enter-code-btn");

  DOM.codeModal =
    document.getElementById("code-modal");

  DOM.productCodeInput =
    document.getElementById("product-code-input");

  DOM.findProductBtn =
    document.getElementById("find-product-btn");

  DOM.micBtn =
    document.getElementById("mic-btn");

  DOM.listeningIndicator =
    document.getElementById("listening-indicator");

  DOM.yesBtn =
    document.getElementById("yes-btn");

  DOM.noBtn =
    document.getElementById("no-btn");

  DOM.repeatBtn =
    document.getElementById("repeat-btn");

  DOM.setupMicBtn =
    document.getElementById("setup-mic-btn");

  DOM.textCommandInput =
    document.getElementById("text-command-input");

  DOM.sendCommandBtn =
    document.getElementById("send-command-btn");

  DOM.scanQrBtn =
    document.getElementById("scan-qr-btn");

  DOM.qrOverlay =
    document.getElementById("qr-overlay");

  DOM.closeQrBtn =
    document.getElementById("close-qr-btn");

  DOM.qrVideo =
    document.getElementById("qr-video");

  DOM.qrCanvas =
    document.getElementById("qr-canvas");

  log("DOM cache complete");
}

/* ==========================================
   UTILITIES
========================================== */

function show(element) {
  if (!element) return;

  element.hidden = false;
}

function hide(element) {
  if (!element) return;

  element.hidden = true;
}

function updateText(element, text) {
  if (!element) return;

  element.textContent = text;
}

/* ==========================================
   PHASE 6: PRODUCT ENGINE
========================================== */

const EMERGENCY_CATALOG = {
  mixer_grinder_v1: {
    name: "Mixer Grinder",
    qr_id: "mixer_grinder_v1",
    steps: []
  }
};

const successMessages = {
  mixer_grinder_v1:
    "Your Mixer Grinder is ready to use.",
  water_purifier_v1:
    "Your Water Purifier is ready for use.",
  inverter_v1:
    "Your Home Inverter is now configured."
};

async function loadCatalog() {
  try {
    const response = await fetch("catalog.json");
    AppState.catalog = await response.json();
    log("Catalog Loaded", AppState.catalog);
  } catch (error) {
    console.error("Catalog Load Failed", error);
    AppState.catalog = EMERGENCY_CATALOG;
  }
}

function getProduct(id) {
  return AppState.catalog[id];
}

function findProductByCode(code) {
  const normalized = String(code || "")
    .trim()
    .toUpperCase();
  if (!normalized) return undefined;

  return Object.values(AppState.catalog).find(
    (product) =>
      String(product.product_code || "")
        .trim()
        .toUpperCase() === normalized
  );
}

function findProductByQR(qrId) {
  return Object.values(AppState.catalog).find(
    (product) => product.qr_id === qrId
  );
}

function findProductByVoice(text) {
  const query = String(text || "").toLowerCase();
  return Object.values(AppState.catalog).find(
    (product) =>
      Array.isArray(product.voice_aliases) &&
      product.voice_aliases.some((alias) =>
        query.includes(alias.toLowerCase())
      )
  );
}

function resetSession() {
  AppState.stepIndex = 0;
  AppState.clarifyAttempts = 0;
  AppState.transcript = "";
  AppState.lastSpokenMessage = "";
  AppState.currentStepAlreadySpoken = false;
}

function loadProduct(productId) {
  const product = getProduct(productId);
  if (!product) {
    return;
  }
  resetSession();
  AppState.currentProduct = product;
  updateText(DOM.productName, product.name);
  updateText(
    DOM.productConfirmation,
    `Ready to setup ${product.name}?`
  );
}

function getCurrentStep() {
  if (
    !AppState.currentProduct ||
    !Array.isArray(AppState.currentProduct.steps)
  ) {
    return null;
  }
  return AppState.currentProduct.steps[AppState.stepIndex];
}

function renderCurrentStep() {
  const step = getCurrentStep();
  if (!step) return;
  updateText(
    DOM.stepCounter,
    `Step ${AppState.stepIndex + 1} of ${AppState.currentProduct.steps.length}`
  );

  if (DOM.progressFill) {
    const percent =
      ((AppState.stepIndex + 1) /
        AppState.currentProduct.steps.length) *
      100;
    DOM.progressFill.style.width = `${percent}%`;
  }

  updateText(DOM.instructionText, step.instruction);
  updateText(DOM.questionText, step.confirm_question);

  if (
    AppState.appState === STATES.SETUP_STEP &&
    !AppState.currentStepAlreadySpoken
  ) {
    AppState.currentStepAlreadySpoken = true;
    const message = `${step.instruction}.
${step.confirm_question}

Say:
Step Completed,
Repeat Instruction,
or I Need Help.`;
    speak(message);
  }
}

function renderCompletionScreen() {
  const productId = AppState.currentProduct?.id;
  const heading =
    (productId && successMessages[productId]) ||
    (AppState.currentProduct?.name
      ? `Your ${AppState.currentProduct.name} is ready to use.`
      : "Setup Complete");
  updateText(DOM.completionTitle, heading);
  renderCompletionTip();
}

function renderCompletionTip() {
  if (!DOM.bonusTip) return;
  const tip =
    AppState.currentProduct && AppState.currentProduct.bonus_tip
      ? AppState.currentProduct.bonus_tip
      : "Your appliance setup is complete.";
  updateText(DOM.bonusTip, tip);
}

/* ==========================================
   SPEECH MODULE
========================================== */

let recognition = null;

let speechSupported = false;

function startListening() {
  if (
    AppState.isListening
  ) {
    return;
  }

  if (
    !speechSupported ||
    !recognition
  ) {
    return;
  }

  try {
    recognition.start();
  } catch (error) {
    console.error(error);
  }
}

function stopListening() {
  if (!recognition) {
    return;
  }
  recognition.stop();
}

function speak(text) {
  if (!window.speechSynthesis) {
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = "en-IN";

  utterance.rate = 1;

  utterance.pitch = 1;

  utterance.onstart = () => {
    AppState.isSpeaking = true;
    render();
  };

  utterance.onend = () => {
    AppState.isSpeaking = false;
    render();

    if (
      AppState.appState === STATES.SETUP_STEP
    ) {
      setTimeout(() => {
        try {
          startListening();
        } catch (error) {
          console.error(error);
        }
      }, 700);
    }
  };

  window.speechSynthesis.speak(utterance);
}

function initializeSpeech() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    log("Speech Recognition Not Supported");
    return;
  }

  recognition = new SpeechRecognition();

  recognition.lang = "en-IN";

  recognition.continuous = true;

  recognition.interimResults = false;

  speechSupported = true;

  recognition.onstart = () => {
    AppState.isListening = true;
    render();
    console.log("LISTENING...");
  };

  recognition.onend = () => {
    AppState.isListening = false;
    render();
  };

  recognition.onerror = (event) => {
    console.error(
      "Speech Error Type:",
      event.error
    );

    console.error(
      "Speech Error Message:",
      event.message
    );

    if (event.error === "not-allowed") {
      AppState.transcript =
        "Microphone permission denied.";
      render();
    }

    if (event.error === "network") {
      AppState.transcript =
        "Speech service unavailable.";
      render();
    }

    AppState.isListening = false;

    render();
  };

  recognition.onresult = (event) => {
    const transcript =
      event.results[0][0]
        .transcript
        .trim()
        .toLowerCase();

    console.log(
      "VOICE DETECTED:",
      transcript
    );

    handleTranscript(transcript);
  };

  log("Speech initialized");
}

function classifyLocally(
  transcript
) {
  const text =
    String(transcript || "").toLowerCase();

  for (const word of CONFIG
    .INTENT_CONFIDENCE_WORDS
    .ADVANCE) {
    if (
      text.includes(word)
    ) {
      return {
        source: "local",
        action: "advance"
      };
    }
  }

  for (const word of CONFIG
    .INTENT_CONFIDENCE_WORDS
    .REPEAT) {
    if (
      text.includes(word)
    ) {
      return {
        source: "local",
        action: "repeat"
      };
    }
  }

  for (const word of CONFIG
    .INTENT_CONFIDENCE_WORDS
    .FALLBACK) {
    if (
      text.includes(word)
    ) {
      return {
        source: "local",
        action: "fallback"
      };
    }
  }

  for (const word of CONFIG
    .INTENT_CONFIDENCE_WORDS
    .NEGATIVE) {
    if (
      text.includes(word)
    ) {
      return {
        source: "local",
        action: "negative"
      };
    }
  }

  return null;
}

/* ==========================================
   GEMINI INTENT ENGINE
========================================== */

function hasGeminiKey() {
  return Boolean(
    CONFIG.GEMINI_API_KEY &&
    CONFIG.GEMINI_API_KEY
      .trim()
      .length > 0
  );
}

function buildPrompt(
  transcript
) {
  const step =
    getCurrentStep();

  return `
You are a setup assistant.

Current Instruction:
${step?.instruction}

Confirmation Question:
${step?.confirm_question}

User Reply:
"${transcript}"

Return ONLY JSON.

{
"action":"advance|repeat|clarify|fallback"
}
`;
}

function validateAIAction(
  response
) {
  const allowed = [
    "advance",
    "repeat",
    "clarify",
    "fallback",
    "complete"
  ];

  if (
    !response ||
    !allowed.includes(
      response.action
    )
  ) {
    return {
      action: "clarify"
    };
  }

  return response;
}

function parseGeminiResponse(
  text
) {
  try {
    const cleaned =
      String(text || "")
        .replace(
          /```json/g,
          ""
        )
        .replace(
          /```/g,
          ""
        )
        .trim();

    const parsed =
      JSON.parse(
        cleaned
      );

    return validateAIAction(
      parsed
    );
  } catch (error) {
    console.error(
      "Parse Error",
      error
    );

    return {
      action: "clarify"
    };
  }
}

async function callGemini(
  transcript
) {
  if (
    !hasGeminiKey()
  ) {
    console.warn(
      "Gemini key not configured"
    );

    return {
      action: "clarify"
    };
  }

  try {
    const prompt =
      buildPrompt(
        transcript
      );

    const response =
      await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.GEMINI_MODEL}:generateContent?key=${CONFIG.GEMINI_API_KEY}`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json"
          },

          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt
                  }
                ]
              }
            ]
          })
        }
      );

    const data =
      await response.json();

    const text =
      data
        ?.candidates?.[0]
        ?.content?.parts?.[0]
        ?.text;

    return parseGeminiResponse(
      text
    );
  } catch (error) {
    console.error(
      "Gemini Failed",
      error
    );

    return {
      action: "clarify"
    };
  }
}

function handleAction(
  action
) {
  const step = getCurrentStep();

  switch (action) {
    case "advance":
      AppState.clarifyAttempts = 0;
      dispatch(
        "STEP_ADVANCED"
      );
      break;

    case "repeat": {
      stopListening();

      const step =
        getCurrentStep();

      if (step) {
        speak(
          `${step.instruction}. ${step.confirm_question}`
        );
      }

      break;
    }

    case "negative": {
      AppState.clarifyAttempts = 0;
      stopListening();

      const step =
        getCurrentStep();

      if (step) {
        const tipPart = step.troubleshoot_tip
          ? ` Tip: ${step.troubleshoot_tip}`
          : " Please complete the current step and then say step completed.";
        speak(
          `Let's try again. ${step.instruction}.${tipPart}`
        );
      } else {
        speak(
          "No problem. Please complete the current step and then say step completed."
        );
      }

      break;
    }

    case "fallback":
      AppState.clarifyAttempts = 0;
      transition(
        STATES.FALLBACK
      );
      break;

    case "clarify":
      AppState.clarifyAttempts++;
      if (
        AppState.clarifyAttempts >= 2
      ) {
        transition(
          STATES.FALLBACK
        );
        return;
      }
      speak(
        "Please say step completed, repeat instruction, or help."
      );
      break;
  }
}

async function handleTranscript(transcript) {
  console.log(
    "HANDLE TRANSCRIPT:",
    transcript
  );

  if (AppState.processingVoice) {
    return;
  }

  AppState.processingVoice = true;

  AppState.transcript = transcript;

  render();

  log(
    "Transcript:",
    transcript
  );

  const localResult =
    classifyLocally(
      transcript
    );

  if (localResult) {
    handleAction(
      localResult.action
    );

    setTimeout(() => {
      AppState.processingVoice = false;
    }, 1200);

    return;
  }

  handleAction(
    "clarify"
  );

  setTimeout(() => {
    AppState.processingVoice = false;
  }, 1200);
}

/* ==========================================
   QR CAMERA MODULE
========================================== */

let qrStream = null;
let qrScanInterval = null;

async function startQRScanner() {
  try {
    qrStream =
      await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment"
        }
      });

    if (DOM.qrVideo) {
      DOM.qrVideo.srcObject = qrStream;
      await DOM.qrVideo.play();
    }

    show(DOM.qrOverlay);
    AppState.qrScannerActive = true;

    qrScanInterval =
      setInterval(
        scanQRFrame,
        300
      );
  } catch (error) {
    console.error(error);

    AppState.transcript =
      "Camera access denied. Use voice or product code.";

    render();
  }
}

function stopQRScanner() {
  if (qrScanInterval) {
    clearInterval(
      qrScanInterval
    );
    qrScanInterval = null;
  }

  if (qrStream) {
    qrStream.getTracks().forEach((track) => track.stop());
    qrStream = null;
  }

  AppState.qrScannerActive = false;
  hide(DOM.qrOverlay);
}

function scanQRFrame() {
  if (
    !DOM.qrVideo ||
    !DOM.qrCanvas
  ) {
    return;
  }

  if (
    !DOM.qrVideo.videoWidth
  ) {
    return;
  }

  const canvas =
    DOM.qrCanvas;

  const ctx =
    canvas.getContext("2d");

  canvas.width =
    DOM.qrVideo.videoWidth;

  canvas.height =
    DOM.qrVideo.videoHeight;

  ctx.drawImage(
    DOM.qrVideo,
    0,
    0
  );

  const imageData =
    ctx.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    );

  const code = jsQR(
    imageData.data,
    canvas.width,
    canvas.height
  );

  if (!code) {
    return;
  }

  const qrData =
    code.data.trim();

  console.log(
    "QR FOUND:",
    qrData
  );

  const productKey =
    Object.keys(
      AppState.catalog
    ).find(
      key =>
        AppState.catalog[key]
          .qr_id === qrData
    );

  if (!productKey) {
    AppState.transcript =
      "Unknown product QR code";

    render();

    return;
  }

  stopQRScanner();

  dispatch(
    "PRODUCT_FOUND",
    {
      productId:
        productKey
    }
  );
}

/* ==========================================
   PHASE 7: STATE MACHINE
========================================== */

function transition(newState) {
  AppState.appState = newState;
  render();
}

function dispatch(event, payload = {}) {
  log("Dispatch:", event, payload);
  stateMachine(event, payload);
}

function stateMachine(event, payload) {
  switch (event) {
    case "PRODUCT_FOUND":
      loadProduct(payload.productId);
      if (AppState.currentProduct) {
        speak(
          `Setting up ${payload.productName || AppState.currentProduct.name}. Shall we begin?`
        );
      }
      transition(STATES.AWAIT_START);
      break;

    case "START_SETUP":
      transition(STATES.SETUP_STEP);
      break;

    case "STEP_ADVANCED":
      stopListening();

      if (
        !AppState.currentProduct ||
        !Array.isArray(
          AppState.currentProduct.steps
        )
      ) {
        break;
      }

      AppState.currentStepAlreadySpoken = false;

      AppState.stepIndex++;

      if (AppState.stepIndex >= AppState.currentProduct.steps.length) {
        renderCompletionScreen();
        speak(
          "Congratulations. Setup completed successfully."
        );
        transition("COMPLETE");
      } else {
        transition(STATES.SETUP_STEP);
      }
      break;

    case "RESTART":
      resetSession();
      AppState.currentProduct = null;
      transition(STATES.AWAIT_PRODUCT);
      break;
  }
}

/* ==========================================
   SCREEN RENDERING
========================================== */

function hideAllScreens() {
  hide(DOM.welcomeScreen);
  hide(DOM.productScreen);
  hide(DOM.setupScreen);
  hide(DOM.fallbackScreen);
  hide(DOM.completionScreen);
}

function renderScreen() {
  hideAllScreens();

  switch (AppState.appState) {
    case STATES.AWAIT_PRODUCT:
      show(DOM.welcomeScreen);
      break;

    case STATES.AWAIT_START:
      show(DOM.productScreen);
      break;

    case STATES.SETUP_STEP:
      show(DOM.setupScreen);
      break;

    case STATES.FALLBACK:
      show(DOM.fallbackScreen);
      break;

    case STATES.COMPLETE:
      show(DOM.completionScreen);
      break;

    default:
      show(DOM.welcomeScreen);
  }
}

/* ==========================================
   STATUS RENDERING
========================================== */

function renderStatus() {
  let status = "READY";

  if (AppState.isListening) {
    status = "LISTENING";
  }

  if (AppState.isSpeaking) {
    status = "SPEAKING";
  }

  updateText(
    DOM.statusBadge,
    status
  );

  if (AppState.isListening) {
    show(DOM.listeningIndicator);
    DOM.micBtn?.classList.add("listening");
  } else {
    hide(DOM.listeningIndicator);
    DOM.micBtn?.classList.remove("listening");
  }
}

/* ==========================================
   TRANSCRIPT RENDERING
========================================== */

function renderTranscript() {
  updateText(
    DOM.transcriptText,
    AppState.transcript ||
      "Waiting for input..."
  );
}

/* ==========================================
   MASTER RENDER
========================================== */

function render() {
  renderScreen();

  renderStatus();

  renderTranscript();

  renderCurrentStep();

  log(
    "Rendered state:",
    AppState.appState
  );
}

/* ==========================================
   EVENT BINDINGS
========================================== */

function bindEvents() {
  log("Binding events...");

  const demoMixer =
    document.getElementById(
      "demo-mixer"
    );

  const demoPurifier =
    document.getElementById(
      "demo-purifier"
    );

  const demoInverter =
    document.getElementById(
      "demo-inverter"
    );

  const startBtn =
    document.getElementById(
      "start-btn"
    );

  const yesBtn =
    DOM.yesBtn ||
    document.getElementById(
      "yes-btn"
    );

  const restartBtn =
    document.getElementById(
      "restart-btn"
    );

  const newProductBtn =
    document.getElementById(
      "new-product-btn"
    );

  if (demoMixer) {
    demoMixer.addEventListener(
      "click",
      () => {
        log(
          "Demo Mixer Clicked"
        );

        dispatch(
          "PRODUCT_FOUND",
          {
            productId:
              "mixer_grinder_v1"
          }
        );
      }
    );
  }

  if (demoPurifier) {
    demoPurifier.addEventListener(
      "click",
      () => {
        log(
          "Demo Purifier Clicked"
        );

        dispatch(
          "PRODUCT_FOUND",
          {
            productId:
              "water_purifier_v1"
          }
        );
      }
    );
  }

  if (demoInverter) {
    demoInverter.addEventListener(
      "click",
      () => {
        log(
          "Demo Inverter Clicked"
        );

        dispatch(
          "PRODUCT_FOUND",
          {
            productId:
              "inverter_v1"
          }
        );
      }
    );
  }

  if (startBtn) {
    startBtn.addEventListener(
      "click",
      () => {
        dispatch(
          "START_SETUP"
        );
      }
    );
  }

  // Temporary test listener for Phase 6 + 7 progression
  if (yesBtn) {
    yesBtn.addEventListener(
      "click",
      () => {
        dispatch(
          "STEP_ADVANCED"
        );
      }
    );
  }

  if (DOM.repeatBtn) {
    DOM.repeatBtn.addEventListener(
      "click",
      () => {
        handleAction(
          "repeat"
        );
      }
    );
  }

  if (DOM.noBtn) {
    DOM.noBtn.addEventListener(
      "click",
      () => {
        handleAction(
          "negative"
        );
      }
    );
  }

  if (restartBtn) {
    restartBtn.addEventListener(
      "click",
      () => {
        dispatch("RESTART");
      }
    );
  }

  if (newProductBtn) {
    newProductBtn.addEventListener(
      "click",
      () => {
        dispatch("RESTART");
      }
    );
  }

  if (DOM.enterCodeBtn && DOM.codeModal) {
    DOM.enterCodeBtn.addEventListener(
      "click",
      () => {
        DOM.codeModal.hidden = !DOM.codeModal.hidden;
        if (!DOM.codeModal.hidden && DOM.productCodeInput) {
          DOM.productCodeInput.focus();
        }
      }
    );
  }

  if (DOM.findProductBtn && DOM.productCodeInput) {
    DOM.findProductBtn.addEventListener(
      "click",
      () => {
        const match = findProductByCode(
          DOM.productCodeInput.value
        );
        if (match) {
          hide(DOM.codeModal);
          DOM.productCodeInput.value = "";
          dispatch("PRODUCT_FOUND", {
            productId: match.id
          });
        } else {
          AppState.transcript = `No product found for code "${DOM.productCodeInput.value.trim()}"`;
          renderTranscript();
        }
      }
    );
  }

  if (DOM.scanQrBtn) {
    DOM.scanQrBtn.addEventListener(
      "click",
      startQRScanner
    );
  }

  if (DOM.closeQrBtn) {
    DOM.closeQrBtn.addEventListener(
      "click",
      stopQRScanner
    );
  }

  DOM.micBtn?.addEventListener(
    "click",
    () => {
      startListening();
    }
  );

  if (DOM.setupMicBtn) {
    DOM.setupMicBtn.addEventListener(
      "click",
      () => {
        console.log(
          "SETUP MIC CLICKED"
        );

        startListening();
      }
    );
  }

  if (
    DOM.sendCommandBtn &&
    DOM.textCommandInput
  ) {
    DOM.sendCommandBtn.addEventListener(
      "click",
      () => {
        const value =
          DOM.textCommandInput
            .value
            .trim();

        if (!value) {
          return;
        }

        handleTranscript(
          value
        );

        DOM.textCommandInput.value =
          "";
      }
    );
  }

  if (DOM.textCommandInput) {
    DOM.textCommandInput.addEventListener(
      "keydown",
      (event) => {
        if (
          event.key === "Enter"
        ) {
          DOM.sendCommandBtn
            ?.click();
        }
      }
    );
  }
}

/* ==========================================
   INITIALIZATION
========================================== */

async function initializeApp() {
  log(
    "Initializing application..."
  );

  cacheDOM();

  await loadCatalog();

  initializeSpeech();

  bindEvents();

  render();

  log(
    "Application initialized"
  );
}

/* ==========================================
   APP START
========================================== */

document.addEventListener(
  "DOMContentLoaded",
  initializeApp
);