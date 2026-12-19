import {
  createBotMark,
  shapeToBody,
  makeAppearance,
  fillScale,
  pointerToGaze,
  EXPRESSIONS,
} from "../src/bot-engine.js";

const COLORS = [
  { id: "black", label: "Black", light: "#000000", dark: "#FFFFFF", lightFrom: "#585858", lightTo: "#000000", darkFrom: "#FFFFFF", darkTo: "#C2C2C2" },
  { id: "brown", label: "Brown", light: "#A27952", dark: "#855C36", lightFrom: "#AE8968", lightTo: "#855C36", darkFrom: "#A27952", darkTo: "#604227" },
  { id: "red", label: "Red", light: "#FF3E51", dark: "#E02135", lightFrom: "#FF5667", lightTo: "#E02135", darkFrom: "#FF3E51", darkTo: "#A21826" },
  { id: "orange", label: "Orange", light: "#FF781C", dark: "#FF6700", lightFrom: "#FF8838", lightTo: "#E05B00", darkFrom: "#FF781C", darkTo: "#C24E00" },
  { id: "yellow", label: "Yellow", light: "#FFAF38", dark: "#FF9800", lightFrom: "#FFAF38", lightTo: "#E08600", darkFrom: "#FFA31C", darkTo: "#C27400" },
  { id: "green", label: "Green", light: "#00C972", dark: "#009957", lightFrom: "#1CCF82", lightTo: "#009957", darkFrom: "#00C972", darkTo: "#008048" },
  { id: "cyan", label: "Cyan", light: "#1CC3B0", dark: "#00A592", lightFrom: "#58D3C5", lightTo: "#00A592", darkFrom: "#1CC3B0", darkTo: "#007769" },
  { id: "blue", label: "Blue", light: "#2A92FE", dark: "#0E74E0", lightFrom: "#459FFE", lightTo: "#0E74E0", darkFrom: "#2A92FE", darkTo: "#0C64C1" },
  { id: "violet", label: "Violet", light: "#A97EFE", dark: "#804EE0", lightFrom: "#B792FE", lightTo: "#804EE0", darkFrom: "#9159FE", darkTo: "#5C39A1" },
  { id: "magenta", label: "Magenta", light: "#FF5EB1", dark: "#E02A88", lightFrom: "#FF77BE", lightTo: "#E02A88", darkFrom: "#FF47A6", darkTo: "#A21E62" },
  { id: "gray", label: "Gray", light: "#959595", dark: "#777777", lightFrom: "#A6A6A6", lightTo: "#696969", darkFrom: "#B7B7B7", darkTo: "#777777" },
];

const CORE_SHAPES = [
  "blob", "pebble", "bean", "egg", "squircle",
  "tablet", "capsule", "cylinder", "hex", "gem",
  "crystal", "wedge", "shield", "dome", "arch",
  "cloud", "teardrop", "leaf", "square", "sparkle",
  "clover", "flower", "heart", "house", "star",
];

const SEASONAL_SHAPES = [
  { shape: "pumpkin", defaultColor: "orange" },
  { shape: "turkey", defaultColor: "brown" },
  { shape: "snowflake", defaultColor: "blue" },
];

const ALL_SHAPES = [
  ...CORE_SHAPES.map((s) => ({ shape: s, seasonal: false })),
  ...SEASONAL_SHAPES.map((s) => ({ shape: s.shape, seasonal: true, defaultColor: s.defaultColor })),
];

const STATE_CATEGORIES = [
  {
    id: "lifecycle",
    label: "Lifecycle",
    states: [
      "idle", "listening", "thinking", "streaming", "searching", "reading",
      "working", "coding", "running", "computing", "controlling", "waiting",
      "blocked", "finished", "failed", "sleeping", "waking",
    ],
  },
  {
    id: "reactions",
    label: "Reactions",
    states: [
      "happy", "excited", "laughing", "proud", "curious", "playful", "shy",
      "surprised", "suspicious", "angry", "confused", "sad", "drowsy",
      "bored", "scared", "celebrate", "approving",
    ],
  },
  {
    id: "morphs",
    label: "Morphs",
    states: [
      "orbit", "radar", "progress", "spawning", "loading", "dictating",
      "sending", "receiving", "uploading", "writing", "alerting",
      "bouncing", "powering-down",
    ],
  },
  {
    id: "product",
    label: "Product",
    states: ["humming", "notifying", "dragging"],
  },
  {
    id: "brand",
    label: "Brand",
    states: ["logo", "showcase", "turntable"],
  },
];

const ALL_STATES = STATE_CATEGORIES.flatMap((c) =>
  c.states.map((state) => ({ state, category: c.label, categoryId: c.id }))
);

const FILL_RATIO = 0.6;
const CANVAS_PCT = `${fillScale(FILL_RATIO) * 100}%`;

const appState = {
  theme: window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  shape: "blob",
  color: "blue",
  state: "idle",
  sizePx: 180,
  isPlaying: true,
  isEmphasized: false,
  isFollowingPointer: true,
  gazeStyle: "spring",
  throughBlink: false,
  customEyeColor: false,
  sleepZzz: false,
  activeCategory: "all",
  morphParade: false,
  morphParadeTimer: null,
};

let uidCounter = 1;
function nextId(prefix = "bot") {
  return `${prefix}-${uidCounter++}`;
}

function getColorObj(colorId) {
  return COLORS.find((c) => c.id === colorId) || COLORS[0];
}

function getInkHex(colorId = appState.color) {
  const c = getColorObj(colorId);
  return appState.theme === "dark" ? c.dark : c.light;
}

function getAppearance(colorId = appState.color) {
  const ink = getInkHex(colorId);
  if (!appState.customEyeColor) {
    return makeAppearance(ink);
  }
  const eye = appState.theme === "dark" ? "#0b0b0d" : "#ffffff";
  return makeAppearance(ink, eye);
}

function mountBot(container, opts) {
  container.innerHTML = "";
  const size = opts.sizePx;
  const host = document.createElement("span");
  host.style.display = "inline-block";
  host.style.position = "relative";
  host.style.flexShrink = "0";
  host.style.width = `${size}px`;
  host.style.height = `${size}px`;
  host.style.lineHeight = "0";

  const canvas = document.createElement("span");
  canvas.style.position = "absolute";
  canvas.style.left = "50%";
  canvas.style.top = "50%";
  canvas.style.width = CANVAS_PCT;
  canvas.style.height = CANVAS_PCT;
  canvas.style.transform = "translate(-50%, -50%)";
  canvas.style.pointerEvents = "none";

  host.appendChild(canvas);
  container.appendChild(host);

  const mark = createBotMark({
    id: opts.id || nextId(),
    body: shapeToBody(opts.shape),
    appearance: opts.appearance || getAppearance(opts.color),
    state: opts.state,
    size,
    fill: FILL_RATIO,
    isPlaying: opts.isPlaying ?? true,
    isEmphasized: opts.isEmphasized ?? false,
    isFollowingPointer: opts.isFollowingPointer ?? false,
    gazeStyle: opts.gazeStyle ?? "smooth",
    isStatic: opts.isStatic ?? false,
    maxFrameRate: opts.maxFrameRate ?? 60,
  });

  const detach = mark.attach({ host, canvas });
  return { mark, host, detach };
}

let heroBot = null;
let brandBot = null;
const stateGridBots = [];
const shapeGridBots = [];
const expressionGridBots = [];
const groupBots = [];

function applyTheme() {
  document.documentElement.setAttribute("data-theme", appState.theme);
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = appState.theme === "dark" ? "Light" : "Dark";
  updateAmbient();
  refreshAllAppearances();
}

function updateAmbient() {
  const el = document.getElementById("stageAmbient");
  if (!el) return;
  const c = getColorObj(appState.color);
  const from = appState.theme === "dark" ? c.darkFrom : c.lightFrom;
  const to = appState.theme === "dark" ? c.darkTo : c.lightTo;
  const mix = (hex, pct) => `color-mix(in oklab, ${hex} ${pct}%, transparent)`;
  el.style.background = [
    `radial-gradient(115% 90% at 15% 8%, ${mix(from, 24)}, transparent 68%)`,
    `radial-gradient(95% 75% at 90% 82%, ${mix(to, 18)}, transparent 70%)`,
    `linear-gradient(140deg, ${mix(from, 11)}, ${mix(to, 5)})`,
  ].join(", ");
}

function updateHeroMeta() {
  document.getElementById("metaShape").textContent = appState.shape;
  document.getElementById("metaState").textContent = appState.state;
  document.getElementById("metaColor").textContent = appState.color;
  document.getElementById("sizeValue").textContent = `${appState.sizePx}px`;
}

function refreshAllAppearances() {
  const appearance = getAppearance(appState.color);
  if (heroBot) heroBot.mark.update({ appearance });
  if (brandBot) brandBot.mark.update({ appearance: makeAppearance(getInkHex("black")) });
  for (const item of stateGridBots) {
    item.mark.update({ appearance, body: shapeToBody(appState.shape) });
  }
  for (const item of shapeGridBots) {
    item.mark.update({ appearance: makeAppearance(getInkHex(item.defaultColor || appState.color)) });
  }
  for (const item of expressionGridBots) {
    item.mark.update({ appearance, body: shapeToBody(appState.shape) });
  }
  for (const item of groupBots) {
    item.mark.update({ appearance: makeAppearance(getInkHex(item.colorId)) });
  }
}

function setHeroShape(shape, optColor) {
  appState.shape = shape;
  if (optColor) {
    appState.color = optColor;
    syncColorSwatches();
    updateAmbient();
  }
  if (heroBot) {
    heroBot.mark.update({
      body: shapeToBody(shape),
      appearance: getAppearance(appState.color),
    });
  }
  for (const item of stateGridBots) {
    item.mark.update({ body: shapeToBody(shape), appearance: getAppearance(appState.color) });
  }
  for (const item of expressionGridBots) {
    item.mark.update({ body: shapeToBody(shape), appearance: getAppearance(appState.color) });
  }
  syncShapeCards();
  updateHeroMeta();
}

function setHeroState(stateName) {
  appState.state = stateName;
  appState.sleepZzz = stateName === "sleeping";
  syncSleepOverlay();
  if (heroBot) {
    heroBot.mark.setState(stateName);
    if (!appState.isPlaying) {
      appState.isPlaying = true;
      heroBot.mark.setPlaying(true);
      syncToggleButtons();
    }
  }
  syncStateCards();
  updateHeroMeta();
}

function setHeroColor(colorId) {
  appState.color = colorId;
  syncColorSwatches();
  updateAmbient();
  refreshAllAppearances();
  updateHeroMeta();
}

function syncSleepOverlay() {
  const zzz = document.getElementById("zzzOverlay");
  const wrap = document.getElementById("heroBotWrapper");
  if (zzz) zzz.classList.toggle("visible", appState.sleepZzz);
  if (wrap) wrap.classList.toggle("motion-sleep", appState.sleepZzz);
  const btn = document.getElementById("btnSleepZzz");
  if (btn) btn.classList.toggle("active", appState.sleepZzz);
}

function syncColorSwatches() {
  document.querySelectorAll(".swatch").forEach((el) => {
    el.classList.toggle("active", el.dataset.color === appState.color);
  });
}

function syncShapeCards() {
  document.querySelectorAll(".shape-card").forEach((el) => {
    el.classList.toggle("active", el.dataset.shape === appState.shape);
  });
}

function syncStateCards() {
  document.querySelectorAll(".state-card").forEach((el) => {
    el.classList.toggle("active", el.dataset.state === appState.state);
  });
}

function syncToggleButtons() {
  const playBtn = document.getElementById("btnPlayPause");
  if (playBtn) {
    playBtn.textContent = appState.isPlaying ? "Pause" : "Play";
    playBtn.classList.toggle("active", !appState.isPlaying);
  }
  document.getElementById("btnEmphasized")?.classList.toggle("active", appState.isEmphasized);
  document.getElementById("btnFollowPointer")?.classList.toggle("active", appState.isFollowingPointer);
  document.getElementById("btnSpringGaze")?.classList.toggle("active", appState.gazeStyle === "spring");
  document.getElementById("btnThroughBlink")?.classList.toggle("active", appState.throughBlink);
  document.getElementById("btnEyeMode")?.classList.toggle("active", appState.customEyeColor);
  document.getElementById("btnMorphParade")?.classList.toggle("active", appState.morphParade);
}

function triggerWrapperAnim(cls) {
  const wrap = document.getElementById("heroBotWrapper");
  if (!wrap) return;
  wrap.classList.remove("motion-enter", "motion-error");
  void wrap.offsetWidth;
  wrap.classList.add(cls);
  const onEnd = () => {
    wrap.classList.remove(cls);
    wrap.removeEventListener("animationend", onEnd);
  };
  wrap.addEventListener("animationend", onEnd);
}

function initHero() {
  const mount = document.getElementById("heroBotMount");
  heroBot = mountBot(mount, {
    id: "hero-bot",
    shape: appState.shape,
    color: appState.color,
    state: appState.state,
    sizePx: appState.sizePx,
    isPlaying: appState.isPlaying,
    isEmphasized: appState.isEmphasized,
    isFollowingPointer: appState.isFollowingPointer,
    gazeStyle: appState.gazeStyle,
    maxFrameRate: 60,
  });

  const wrapper = document.getElementById("heroBotWrapper");
  const hint = document.getElementById("heroHint");
  let clickTimer = null;

  wrapper.addEventListener("pointerenter", () => {
    if (appState.state === "idle") {
      heroBot.mark.setExpression("surprised");
      hint.textContent = "Hover perk: surprised";
    }
  });
  wrapper.addEventListener("pointerleave", () => {
    if (appState.state === "idle") {
      heroBot.mark.setExpression("neutral");
      hint.textContent = "Hover to perk · Click to bounce · Double-click to celebrate";
    }
  });

  wrapper.addEventListener("click", () => {
    if (clickTimer) {
      clearTimeout(clickTimer);
      clickTimer = null;
      heroBot.mark.poke("spin", { turns: 2 });
      heroBot.mark.poke("bounce");
      heroBot.mark.setExpression("happy");
      hint.textContent = "poke('spin', { turns: 2 }) + poke('bounce')";
      setTimeout(() => {
        if (appState.state === "idle") heroBot.mark.setExpression("neutral");
      }, 1100);
      return;
    }
    clickTimer = setTimeout(() => {
      clickTimer = null;
      heroBot.mark.poke("bounce");
      heroBot.mark.setExpression("happy");
      hint.textContent = "poke('bounce') + happy";
      setTimeout(() => {
        if (appState.state === "idle") heroBot.mark.setExpression("neutral");
      }, 650);
    }, 220);
  });

  function scheduleBlink() {
    const delay = 2800 + Math.random() * 3700;
    setTimeout(() => {
      if (appState.isPlaying && !document.hidden && appState.state === "idle") {
        heroBot?.mark.blink();
      }
      scheduleBlink();
    }, delay);
  }
  scheduleBlink();

  const composerForm = document.getElementById("composerForm");
  const composerInput = document.getElementById("composerInput");
  const composerStatus = document.getElementById("composerStatus");
  let typingTimer = null;
  let turnTimers = [];

  composerForm.addEventListener("pointerenter", () => {
    if (appState.state === "idle") {
      heroBot.mark.setExpression("surprised");
    }
  });
  composerForm.addEventListener("pointerleave", () => {
    if (appState.state === "idle" && document.activeElement !== composerInput) {
      heroBot.mark.setExpression("neutral");
    }
  });

  composerInput.addEventListener("input", () => {
    const markRect = heroBot.host.getBoundingClientRect();
    const fieldRect = composerInput.getBoundingClientRect();
    const [gx] = pointerToGaze(markRect, {
      x: fieldRect.left + fieldRect.width * 0.3,
      y: fieldRect.top + fieldRect.height / 2,
    });
    heroBot.mark.gaze([gx * 0.75, -0.55]);
    composerStatus.textContent = "Watching input...";
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      heroBot.mark.gaze(null);
      composerStatus.textContent = "";
    }, 1200);
  });

  composerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = composerInput.value.trim();
    if (!val) return;
    composerInput.value = "";
    turnTimers.forEach(clearTimeout);
    turnTimers = [];

    heroBot.mark.poke("nod");
    heroBot.mark.setExpression("happy");
    composerStatus.textContent = "nod + happy";

    const steps = [
      { ms: 550, state: "thinking", label: "thinking" },
      { ms: 2600, state: "searching", label: "searching" },
      { ms: 4600, state: "streaming", label: "streaming" },
      { ms: 6800, state: "finished", label: "finished" },
      { ms: 8800, state: "idle", label: "" },
    ];

    for (const step of steps) {
      turnTimers.push(
        setTimeout(() => {
          setHeroState(step.state);
          composerStatus.textContent = step.label;
        }, step.ms)
      );
    }
  });
}

function initColorSwatches() {
  const row = document.getElementById("swatchRow");
  for (const c of COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.dataset.color = c.id;
    btn.title = c.label;
    btn.setAttribute("aria-label", c.label);
    btn.style.background = `linear-gradient(135deg, ${c.lightFrom}, ${c.lightTo})`;
    btn.addEventListener("click", () => setHeroColor(c.id));
    row.appendChild(btn);
  }
  syncColorSwatches();
}

function initControls() {
  document.getElementById("btnSpin").addEventListener("click", () => heroBot.mark.poke("spin", { turns: 1 }));
  document.getElementById("btnDoubleSpin").addEventListener("click", () => {
    heroBot.mark.poke("spin", { turns: 2 });
    heroBot.mark.poke("bounce");
  });
  document.getElementById("btnBounce").addEventListener("click", () => heroBot.mark.poke("bounce"));
  document.getElementById("btnNod").addEventListener("click", () => heroBot.mark.poke("nod"));
  document.getElementById("btnBlink").addEventListener("click", () => heroBot.mark.blink());

  for (const dir of ["left", "up", "center", "down", "right"]) {
    document.getElementById(`look-${dir}`).addEventListener("click", () => {
      heroBot.mark.look(dir);
    });
  }

  document.getElementById("btnEnter").addEventListener("click", () => triggerWrapperAnim("motion-enter"));
  document.getElementById("btnError").addEventListener("click", () => triggerWrapperAnim("motion-error"));
  document.getElementById("btnSleepZzz").addEventListener("click", () => {
    appState.sleepZzz = !appState.sleepZzz;
    if (appState.sleepZzz) {
      setHeroState("sleeping");
    } else if (appState.state === "sleeping") {
      setHeroState("waking");
      setTimeout(() => setHeroState("idle"), 1600);
    }
    syncSleepOverlay();
  });

  document.getElementById("btnPlayPause").addEventListener("click", () => {
    appState.isPlaying = !appState.isPlaying;
    heroBot.mark.setPlaying(appState.isPlaying);
    syncToggleButtons();
  });

  document.getElementById("btnEmphasized").addEventListener("click", () => {
    appState.isEmphasized = !appState.isEmphasized;
    heroBot.mark.update({ isEmphasized: appState.isEmphasized });
    syncToggleButtons();
  });

  document.getElementById("btnFollowPointer").addEventListener("click", () => {
    appState.isFollowingPointer = !appState.isFollowingPointer;
    heroBot.mark.update({ isFollowingPointer: appState.isFollowingPointer });
    syncToggleButtons();
  });

  document.getElementById("btnSpringGaze").addEventListener("click", () => {
    appState.gazeStyle = appState.gazeStyle === "spring" ? "smooth" : "spring";
    const prev = heroBot;
    prev?.detach();
    heroBot = mountBot(document.getElementById("heroBotMount"), {
      id: "hero-bot",
      shape: appState.shape,
      color: appState.color,
      state: appState.state,
      sizePx: appState.sizePx,
      isPlaying: appState.isPlaying,
      isEmphasized: appState.isEmphasized,
      isFollowingPointer: appState.isFollowingPointer,
      gazeStyle: appState.gazeStyle,
      maxFrameRate: 60,
    });
    syncToggleButtons();
  });

  document.getElementById("btnEyeMode").addEventListener("click", () => {
    appState.customEyeColor = !appState.customEyeColor;
    refreshAllAppearances();
    syncToggleButtons();
  });

  document.getElementById("btnThroughBlink").addEventListener("click", () => {
    appState.throughBlink = !appState.throughBlink;
    syncToggleButtons();
  });

  const sizeSlider = document.getElementById("sizeSlider");
  sizeSlider.addEventListener("input", () => {
    appState.sizePx = Number(sizeSlider.value);
    heroBot.host.style.width = `${appState.sizePx}px`;
    heroBot.host.style.height = `${appState.sizePx}px`;
    heroBot.mark.update({ size: appState.sizePx });
    updateHeroMeta();
  });

  document.getElementById("btnRandomize").addEventListener("click", () => {
    const shape = CORE_SHAPES[Math.floor(Math.random() * CORE_SHAPES.length)];
    const nonBlack = COLORS.filter((c) => c.id !== "black");
    const color = nonBlack[Math.floor(Math.random() * nonBlack.length)].id;
    setHeroColor(color);
    setHeroShape(shape);
    heroBot.mark.poke("bounce");
  });

  document.getElementById("btnMorphParade").addEventListener("click", () => {
    appState.morphParade = !appState.morphParade;
    if (appState.morphParade) {
      let idx = CORE_SHAPES.indexOf(appState.shape);
      appState.morphParadeTimer = setInterval(() => {
        idx = (idx + 1) % CORE_SHAPES.length;
        setHeroShape(CORE_SHAPES[idx]);
      }, 1150);
    } else {
      clearInterval(appState.morphParadeTimer);
      appState.morphParadeTimer = null;
    }
    syncToggleButtons();
  });

  document.getElementById("themeToggle").addEventListener("click", () => {
    appState.theme = appState.theme === "dark" ? "light" : "dark";
    applyTheme();
  });

  syncToggleButtons();
}

function initExpressions() {
  const grid = document.getElementById("expressionsGrid");
  for (const expr of EXPRESSIONS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "state-card";

    const markWrap = document.createElement("div");
    markWrap.className = "state-card-mark";

    const name = document.createElement("span");
    name.className = "state-card-name";
    name.textContent = expr;

    card.appendChild(markWrap);
    card.appendChild(name);
    grid.appendChild(card);

    const inst = mountBot(markWrap, {
      id: `expr-${expr}`,
      shape: appState.shape,
      color: appState.color,
      state: "idle",
      sizePx: 48,
      isPlaying: true,
      maxFrameRate: 30,
    });
    setTimeout(() => inst.mark.setExpression(expr), 40);
    expressionGridBots.push(inst);

    card.addEventListener("click", () => {
      if (appState.state !== "idle") setHeroState("idle");
      heroBot.mark.setExpression(expr, { isThroughBlink: appState.throughBlink });
      document.getElementById("heroHint").textContent =
        `setExpression('${expr}', { isThroughBlink: ${appState.throughBlink} })`;
    });
  }
}

function initStates() {
  const tabsEl = document.getElementById("stateTabs");
  const gridEl = document.getElementById("statesGrid");

  const tabs = [
    { id: "all", label: `All (${ALL_STATES.length})` },
    ...STATE_CATEGORIES.map((c) => ({ id: c.id, label: `${c.label} (${c.states.length})` })),
  ];

  for (const t of tabs) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn" + (t.id === appState.activeCategory ? " active" : "");
    btn.textContent = t.label;
    btn.dataset.cat = t.id;
    btn.addEventListener("click", () => {
      appState.activeCategory = t.id;
      tabsEl.querySelectorAll(".tab-btn").forEach((b) =>
        b.classList.toggle("active", b.dataset.cat === t.id)
      );
      gridEl.querySelectorAll(".state-card").forEach((card) => {
        card.style.display = t.id === "all" || card.dataset.cat === t.id ? "" : "none";
      });
    });
    tabsEl.appendChild(btn);
  }

  for (const item of ALL_STATES) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "state-card";
    card.dataset.state = item.state;
    card.dataset.cat = item.categoryId;

    const markWrap = document.createElement("div");
    markWrap.className = "state-card-mark";

    const name = document.createElement("span");
    name.className = "state-card-name";
    name.textContent = item.state;

    const cat = document.createElement("span");
    cat.className = "state-card-cat";
    cat.textContent = item.category;

    card.appendChild(markWrap);
    card.appendChild(name);
    card.appendChild(cat);
    gridEl.appendChild(card);

    const inst = mountBot(markWrap, {
      id: `state-${item.state}`,
      shape: appState.shape,
      color: appState.color,
      state: item.state,
      sizePx: 52,
      isPlaying: true,
      maxFrameRate: 30,
    });
    stateGridBots.push(inst);

    card.addEventListener("click", () => {
      setHeroState(item.state);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  syncStateCards();
}

function initShapes() {
  const grid = document.getElementById("shapesGrid");
  for (const item of ALL_SHAPES) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "shape-card";
    card.dataset.shape = item.shape;

    if (item.seasonal) {
      const tag = document.createElement("span");
      tag.className = "seasonal-tag";
      tag.textContent = "Seasonal";
      card.appendChild(tag);
    }

    const markWrap = document.createElement("div");
    markWrap.className = "shape-card-mark";

    const name = document.createElement("span");
    name.className = "shape-card-name";
    name.textContent = item.shape;

    card.appendChild(markWrap);
    card.appendChild(name);
    grid.appendChild(card);

    const inst = mountBot(markWrap, {
      id: `shape-${item.shape}`,
      shape: item.shape,
      color: item.defaultColor || appState.color,
      state: "idle",
      sizePx: 42,
      isStatic: true,
    });
    shapeGridBots.push({ ...inst, defaultColor: item.defaultColor });

    card.addEventListener("click", () => {
      setHeroShape(item.shape, item.defaultColor);
    });
  }
  syncShapeCards();
}

function computeGroupSlots(count, frame) {
  if (count <= 1) return [{ x: 0, y: 0, size: frame }];
  if (count === 2) {
    const s = (frame * 2) / 3;
    const d = frame - s;
    return [
      { x: 0, y: 0, size: s },
      { x: d, y: d, size: s },
    ];
  }
  const s = (frame * 5) / 9;
  const d = frame - s;
  if (count === 3) {
    return [
      { x: d / 2, y: 0, size: s },
      { x: 0, y: d, size: s },
      { x: d, y: d, size: s },
    ];
  }
  return [
    { x: 0, y: 0, size: s },
    { x: d, y: 0, size: s },
    { x: 0, y: d, size: s },
    { x: d, y: d, size: s },
  ];
}

function initGroupShowcase() {
  const container = document.getElementById("groupShowcase");
  const presets = [
    {
      label: "2-bot pair (working, listening)",
      members: [
        { shape: "cloud", color: "blue", state: "working" },
        { shape: "sparkle", color: "violet", state: "listening" },
      ],
    },
    {
      label: "3-bot group (coding, thinking, happy)",
      members: [
        { shape: "squircle", color: "green", state: "coding" },
        { shape: "blob", color: "orange", state: "thinking" },
        { shape: "heart", color: "magenta", state: "happy" },
      ],
    },
    {
      label: "4-bot group (orbit, searching, celebrate, idle)",
      members: [
        { shape: "hex", color: "cyan", state: "orbit" },
        { shape: "clover", color: "green", state: "searching" },
        { shape: "star", color: "yellow", state: "celebrate" },
        { shape: "teardrop", color: "red", state: "idle" },
      ],
    },
  ];

  for (const preset of presets) {
    const card = document.createElement("div");
    card.className = "group-card";

    const frame = document.createElement("div");
    frame.className = "group-frame";

    const slots = computeGroupSlots(preset.members.length, 96);
    preset.members.forEach((m, i) => {
      const slot = document.createElement("div");
      slot.className = "group-slot";
      slot.style.left = `${slots[i].x}px`;
      slot.style.top = `${slots[i].y}px`;
      frame.appendChild(slot);

      const inst = mountBot(slot, {
        id: nextId("grp"),
        shape: m.shape,
        color: m.color,
        state: m.state,
        sizePx: Math.round(slots[i].size),
        isPlaying: true,
        maxFrameRate: 30,
      });
      groupBots.push({ ...inst, colorId: m.color });
    });

    const label = document.createElement("span");
    label.className = "group-label";
    label.textContent = preset.label;

    card.appendChild(frame);
    card.appendChild(label);
    container.appendChild(card);
  }
}

function initBrandMark() {
  const el = document.getElementById("brandMark");
  brandBot = mountBot(el, {
    id: "topbar-brand",
    shape: "blob",
    color: "black",
    state: "idle",
    sizePx: 26,
    isPlaying: true,
    isFollowingPointer: true,
    maxFrameRate: 30,
  });
}

initBrandMark();
initHero();
initColorSwatches();
initControls();
initExpressions();
initStates();
initShapes();
initGroupShowcase();
applyTheme();
updateHeroMeta();
