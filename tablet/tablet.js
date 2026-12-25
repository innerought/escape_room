(function () {
  "use strict";

  // GitHub Pages 배포 주소 (github.com 저장소 주소가 아닌 github.io 페이지 주소)
  const MOBILE_URL = "https://innerought.github.io/escape_room/";
  const MOBILE_P3_URL = "https://innerought.github.io/escape_room/p3.html";
  const MOBILE_FINAL_URL = "https://innerought.github.io/escape_room/final.html";
  const ADMIN_PIN = "1111";

  // 1-1 정답: AD 37 / 60° / 94.7 MHz
  const ANSWER_1_1 = {
    year: 37,
    angle: 60,
    freqTenths: 947
  };

  // 1-2 정답: 이중 교차(✕) 창문 D6 / 흰색 픽셀 숫자 로프 14m
  const ANSWER_1_2 = {
    cell: "D6",
    rope: 14
  };
  const WALL_COLS = ["A", "B", "C", "D", "E", "F", "G"];
  const WALL_ROWS = ["1", "2", "3", "4", "5", "6", "7"];

  // 2 정답: 배선 청(6V)→황(5V) / 순찰 사각 시각 9시 / 음계 미-레-파-미 (180° 반전 악보)
  const ANSWER_2 = {
    wires: ["blue", "yellow"],
    gear: 9,
    notes: ["미", "레", "파", "미"]
  };

  const NOTE_FREQ = {
    "미": 329.63,
    "솔": 392.00,
    "레": 587.33,
    "파": 698.46
  };

  // 3 정답: 5x5 매복 지도 유일해 8곳 (각 분대 5명 × 8 = 40명)
  const AMBUSH_COLS = ["A", "B", "C", "D", "E"];
  const AMBUSH_ROWS = ["1", "2", "3", "4", "5"];
  const ANSWER_3_CELLS = ["B1", "D1", "E2", "A3", "C3", "D4", "A5", "C5"];

  // 4-1 정답: 접은 해도 상륙 좌표 H6 / 수심 15m
  const SEA_COLS = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const SEA_ROWS = ["1", "2", "3", "4", "5", "6", "7", "8"];
  const ANSWER_4_1 = {
    cell: "H6",
    depth: 15
  };

  // 7~8인 기준 스테이지별 인원 배분 가이드
  const ROLE_GUIDES = {
    "1-1": {
      title: "인원 배분 (7~8인)",
      rows: [
        { role: "태블릿 다이얼 조작", count: "1~2명" },
        { role: "QR 단서 I 해독", count: "2명" },
        { role: "QR 단서 II 해독", count: "2명" },
        { role: "QR 단서 III 해독", count: "2명" }
      ]
    },
    "1-2": {
      title: "인원 배분 (7~8인)",
      rows: [
        { role: "도안 정렬 및 조명", count: "3명" },
        { role: "창문 및 숫자 판독", count: "3명" },
        { role: "태블릿 입력 조작", count: "1~2명" }
      ]
    },
    "2": {
      title: "인원 배분 (7~8인)",
      rows: [
        { role: "자물쇠 I 해독", count: "2~3명" },
        { role: "자물쇠 II 해독", count: "2명" },
        { role: "자물쇠 III 해독 및 입력", count: "2~3명" }
      ]
    },
    "3": {
      title: "인원 배분 (7~8인)",
      rows: [
        { role: "지형도 추리 및 조작", count: "2명" },
        { role: "QR 첩보 I 해독", count: "1~2명" },
        { role: "QR 첩보 II 해독", count: "1~2명" },
        { role: "QR 첩보 III 해독", count: "1명" },
        { role: "QR 첩보 IV 해독", count: "1~2명" }
      ]
    },
    "4-1": {
      title: "인원 배분 (7~8인)",
      rows: [
        { role: "해도 기록 및 조작", count: "2명" },
        { role: "정원 및 1층 해독", count: "3명" },
        { role: "2층 및 4층 해독", count: "2~3명" }
      ]
    },
    "4-3": {
      title: "인원 배분 (7~8인)",
      rows: [
        { role: "QR 알파벳 기록", count: "3~4명" },
        { role: "단어 조합 및 입력", count: "4명" }
      ]
    }
  };

  const INITIAL_VOICE =
    '"치직... 하나님, 성문이 모두 막혔습니다... 여기는 다메섹... 사방이 군사들에게 포위됐습니다... 치직... 길을 열어주십시오..."';

  const state = {
    stage: "1-1",
    // 1-1
    year: 50,
    yearRotation: 0,
    angle: 180,
    freqTenths: 880,
    freqRotation: 0,
    isConnected: false,
    cooldownTimer: null,
    // 1-2
    selectedCell: null,
    rope: 10,
    ropeRotation: 0,
    isStage12Clear: false,
    stage12CooldownTimer: null,
    // 2
    cutWires: [],
    gear: 1,
    gearRotation: 0,
    notes: [],
    isStage2Clear: false,
    stage2CooldownTimer: null,
    // 3 (0=빈칸, 1=매복 ✕, 2=안전 ·)
    ambushMarks: {},
    isStage3Clear: false,
    stage3CooldownTimer: null,
    // 4-1
    selectedSeaCell: null,
    depth: 20,
    depthRotation: 0,
    isStage41Clear: false,
    stage41CooldownTimer: null,
    // 4-3
    isStage43Clear: false,
    stage43CooldownTimer: null
  };

  // DOM 요소 — 공통/전환
  const consoleShell = document.getElementById("consoleShell");
  const stage11El = document.getElementById("stage1-1");
  const stage12El = document.getElementById("stage1-2");
  const stage2El = document.getElementById("stage2");
  const stage3El = document.getElementById("stage3");
  const stage41El = document.getElementById("stage4-1");
  const stage42El = document.getElementById("stage4-2");
  const stage43El = document.getElementById("stage4-3");
  const toStage12Btn = document.getElementById("toStage12Btn");
  const toStage2Btn = document.getElementById("toStage2Btn");
  const toStage3Btn = document.getElementById("toStage3Btn");
  const toStage4Btn = document.getElementById("toStage4Btn");
  const toStage42Btn = document.getElementById("toStage42Btn");
  const toStage43Btn = document.getElementById("toStage43Btn");

  // DOM 요소 — 1-1
  const qrBox = document.getElementById("qrBox");
  const modalQrBox = document.getElementById("modalQrBox");
  const qrModal = document.getElementById("qrModal");
  const closeModalBtn = document.getElementById("closeModalBtn");

  const statusIndicator = document.getElementById("statusIndicator");
  const statusText = document.getElementById("statusText");
  const voiceBox = document.getElementById("voiceBox");
  const waveCanvas = document.getElementById("waveCanvas");

  const yearValue = document.getElementById("yearValue");
  const yearKnob = document.getElementById("yearKnob");
  const yearKnobStage = document.getElementById("yearKnobStage");

  const angleValue = document.getElementById("angleValue");
  const compassNeedleWrap = document.getElementById("compassNeedleWrap");
  const angleKnobStage = document.getElementById("angleKnobStage");

  const freqValue = document.getElementById("freqValue");
  const freqKnob = document.getElementById("freqKnob");
  const freqKnobStage = document.getElementById("freqKnobStage");
  const fmPointer = document.getElementById("fmPointer");

  const dialsSection = document.getElementById("dialsSection");
  const feedbackText = document.getElementById("feedbackText");
  const connectBtn = document.getElementById("connectBtn");
  const missionClearArea = document.getElementById("missionClearArea");

  // DOM 요소 — 1-2
  const wallGrid = document.getElementById("wallGrid");
  const ropeValue = document.getElementById("ropeValue");
  const ropeKnob = document.getElementById("ropeKnob");
  const ropeKnobStage = document.getElementById("ropeKnobStage");
  const stage12Feedback = document.getElementById("stage12Feedback");
  const confirmWindowBtn = document.getElementById("confirmWindowBtn");
  const stage12ActionBar = document.getElementById("stage12ActionBar");
  const stage12ClearArea = document.getElementById("stage12ClearArea");

  // DOM 요소 — 2
  const locksSection = document.getElementById("locksSection");
  const wireList = document.getElementById("wireList");
  const resetWiresBtn = document.getElementById("resetWiresBtn");
  const gearValue = document.getElementById("gearValue");
  const gearKnob = document.getElementById("gearKnob");
  const gearKnobStage = document.getElementById("gearKnobStage");
  const noteSlots = document.getElementById("noteSlots");
  const clearNotesBtn = document.getElementById("clearNotesBtn");
  const stage2Feedback = document.getElementById("stage2Feedback");
  const unlockPrisonBtn = document.getElementById("unlockPrisonBtn");
  const stage2ActionBar = document.getElementById("stage2ActionBar");
  const stage2ClearArea = document.getElementById("stage2ClearArea");

  // DOM 요소 — 3
  const qrBoxP3 = document.getElementById("qrBoxP3");
  const ambushGrid = document.getElementById("ambushGrid");
  const stage3Feedback = document.getElementById("stage3Feedback");
  const resetAmbushBtn = document.getElementById("resetAmbushBtn");
  const confirmAmbushBtn = document.getElementById("confirmAmbushBtn");
  const stage3ActionBar = document.getElementById("stage3ActionBar");
  const stage3ClearArea = document.getElementById("stage3ClearArea");

  // DOM 요소 — 4-1
  const seaGrid = document.getElementById("seaGrid");
  const depthValue = document.getElementById("depthValue");
  const depthKnob = document.getElementById("depthKnob");
  const depthKnobStage = document.getElementById("depthKnobStage");
  const stage41Feedback = document.getElementById("stage41Feedback");
  const confirmLandingBtn = document.getElementById("confirmLandingBtn");
  const stage41ActionBar = document.getElementById("stage41ActionBar");
  const stage41ClearArea = document.getElementById("stage41ClearArea");

  // DOM 요소 — 4-3 마지막 암호
  const qrBoxFinal = document.getElementById("qrBoxFinal");
  const finalCipherForm = document.getElementById("finalCipherForm");
  const finalCipherInput = document.getElementById("finalCipherInput");
  const stage43Feedback = document.getElementById("stage43Feedback");
  const confirmFinalCipherBtn = document.getElementById("confirmFinalCipherBtn");
  const stage43ClearArea = document.getElementById("stage43ClearArea");

  // DOM 요소 — 인원 배분 가이드 모달
  const roleBriefModal = document.getElementById("roleBriefModal");
  const roleBriefTitle = document.getElementById("roleBriefTitle");
  const roleBriefList = document.getElementById("roleBriefList");
  const startQuizBtn = document.getElementById("startQuizBtn");

  // DOM 요소 — 관리자 모드
  const adminHotspot = document.getElementById("adminHotspot");
  const adminModal = document.getElementById("adminModal");
  const closeAdminBtn = document.getElementById("closeAdminBtn");
  const adminAuthView = document.getElementById("adminAuthView");
  const adminPinInput = document.getElementById("adminPinInput");
  const adminErrorText = document.getElementById("adminErrorText");
  const adminLoginBtn = document.getElementById("adminLoginBtn");
  const adminStageView = document.getElementById("adminStageView");

  // =========================
  // Web Audio 효과음
  // =========================
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playClickTick(pitch) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(pitch || 520, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function playTone(freqHz, durationSec) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const dur = durationSec || 0.24;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqHz, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playRadioStatic(durationSec) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const dur = durationSec || 0.6;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.24;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1100;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);
  }

  function playEarthquake() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const dur = 0.9;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 160;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);
  }

  function playResultSound(isSuccess) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isSuccess) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (freq, idx) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.14, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.3);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.28);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  }

  // =========================
  // 공통 드래그 회전 노브 헬퍼
  // =========================
  function bindIncrementalKnob(stageEl, degreesPerUnit, isLocked, onStep) {
    let dragging = false;
    let prevAngle = 0;
    let remainder = 0;

    function getPointerDeg(e) {
      const rect = stageEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    }

    stageEl.addEventListener("pointerdown", function (e) {
      if (isLocked()) return;
      dragging = true;
      prevAngle = getPointerDeg(e);
      remainder = 0;
      stageEl.setPointerCapture(e.pointerId);
    });

    stageEl.addEventListener("pointermove", function (e) {
      if (!dragging || isLocked()) return;
      const curr = getPointerDeg(e);
      let delta = curr - prevAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      prevAngle = curr;

      remainder += delta;
      const units = Math.trunc(remainder / degreesPerUnit);
      if (units !== 0) {
        onStep(units);
        remainder -= units * degreesPerUnit;
      }
    });

    function stopDrag() {
      dragging = false;
    }
    stageEl.addEventListener("pointerup", stopDrag);
    stageEl.addEventListener("pointercancel", stopDrag);
  }

  // =========================
  // 스테이지 전환
  // =========================
  function showStage(stageName) {
    state.stage = stageName;
    stage11El.hidden = stageName !== "1-1";
    stage12El.hidden = stageName !== "1-2";
    stage2El.hidden = stageName !== "2";
    stage3El.hidden = stageName !== "3";
    stage41El.hidden = stageName !== "4-1";
    stage42El.hidden = stageName !== "4-2";
    stage43El.hidden = stageName !== "4-3";
    if (stageName !== "1-1" && stageName !== "3" && stageName !== "4-3") closeQrModal();
  }

  // =========================
  // 인원 배분 가이드 모달 (7~8인 기준)
  // =========================
  function openRoleBrief(stageName) {
    const info = ROLE_GUIDES[stageName];
    if (!info) return;
    roleBriefTitle.textContent = info.title;
    roleBriefList.innerHTML = info.rows
      .map(function (row) {
        return (
          '<div class="role-row">' +
          '<span class="role-name">' + row.role + "</span>" +
          '<span class="role-count">' + row.count + "</span>" +
          "</div>"
        );
      })
      .join("");
    roleBriefModal.classList.add("open");
  }

  function closeRoleBrief() {
    roleBriefModal.classList.remove("open");
  }

  startQuizBtn.addEventListener("click", function () {
    playClickTick(680);
    closeRoleBrief();
  });

  document.querySelectorAll(".role-open-btn[data-role-stage]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      playClickTick(560);
      openRoleBrief(btn.getAttribute("data-role-stage"));
    });
  });

  // =========================
  // 1-1: 전파 파형 캔버스
  // =========================
  const wCtx = waveCanvas.getContext("2d");
  let wavePhase = 0;

  function drawWave() {
    if (state.stage === "1-1") {
      const w = waveCanvas.width;
      const h = waveCanvas.height;
      wCtx.clearRect(0, 0, w, h);

      wCtx.strokeStyle = state.isConnected ? "#58a368" : "#d69838";
      wCtx.lineWidth = 2;
      wCtx.beginPath();

      for (let x = 0; x < w; x += 3) {
        let y = h / 2;
        if (state.isConnected) {
          y += Math.sin(x * 0.035 + wavePhase) * 15;
        } else {
          const jitter = (Math.random() - 0.5) * 20;
          y += Math.sin(x * 0.05 + wavePhase) * 9 + jitter;
        }
        if (x === 0) wCtx.moveTo(x, y);
        else wCtx.lineTo(x, y);
      }
      wCtx.stroke();
      wavePhase += state.isConnected ? 0.12 : 0.25;
    }
    requestAnimationFrame(drawWave);
  }
  drawWave();

  // =========================
  // QR코드 생성 및 확대 모달 (1-1 / 3 공용)
  // =========================
  function buildQrMarkup(url) {
    if (typeof window.qrcode === "function") {
      try {
        const qr = window.qrcode(0, "M");
        qr.addData(url);
        qr.make();
        return qr.createSvgTag({ cellSize: 5, margin: 1, scalable: true });
      } catch (err) {
        // 폴백 이미지
      }
    }
    const fallbackSrc =
      "https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=" +
      encodeURIComponent(url);
    return '<img src="' + fallbackSrc + '" alt="QR" />';
  }

  function renderQrCode() {
    qrBox.innerHTML = buildQrMarkup(MOBILE_URL);
    qrBoxP3.innerHTML = buildQrMarkup(MOBILE_P3_URL);
    qrBoxFinal.innerHTML = buildQrMarkup(MOBILE_FINAL_URL);
  }

  function openQrModal(url) {
    modalQrBox.innerHTML = buildQrMarkup(url || MOBILE_URL);
    qrModal.classList.add("open");
  }

  function closeQrModal() {
    qrModal.classList.remove("open");
  }

  qrBox.addEventListener("click", function () { openQrModal(MOBILE_URL); });
  qrBox.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openQrModal(MOBILE_URL);
    }
  });
  qrBoxP3.addEventListener("click", function () { openQrModal(MOBILE_P3_URL); });
  qrBoxP3.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openQrModal(MOBILE_P3_URL);
    }
  });
  qrBoxFinal.addEventListener("click", function () { openQrModal(MOBILE_FINAL_URL); });
  qrBoxFinal.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openQrModal(MOBILE_FINAL_URL);
    }
  });
  closeModalBtn.addEventListener("click", closeQrModal);
  qrModal.addEventListener("click", function (e) {
    if (e.target === qrModal) closeQrModal();
  });

  // =========================
  // 1-1: 다이얼 3개 아날로그 드래그 제어
  // =========================
  function updateYear(newVal, silent) {
    const clamped = Math.max(1, Math.min(99, newVal));
    if (clamped !== state.year) {
      const diff = clamped - state.year;
      state.year = clamped;
      state.yearRotation += diff * 10;
      yearValue.textContent = String(state.year);
      yearKnob.style.transform = "rotate(" + state.yearRotation + "deg)";
      if (!silent) playClickTick(460 + state.year * 2);
    }
  }

  function updateAngle(newAngle, silent) {
    let normalized = ((newAngle % 360) + 360) % 360;
    normalized = Math.round(normalized / 30) * 30;
    if (normalized === 360) normalized = 0;

    if (normalized !== state.angle) {
      state.angle = normalized;
      angleValue.textContent = String(state.angle);
      compassNeedleWrap.style.transform = "rotate(" + state.angle + "deg)";
      if (!silent) playClickTick(600);
    }
  }

  function updateFreq(newTenths, silent) {
    const clamped = Math.max(880, Math.min(1080, Math.round(newTenths)));
    if (clamped !== state.freqTenths) {
      const diff = clamped - state.freqTenths;
      state.freqTenths = clamped;
      state.freqRotation += diff * 8;
      freqValue.textContent = (state.freqTenths / 10).toFixed(1);
      freqKnob.style.transform = "rotate(" + state.freqRotation + "deg)";

      const ratio = ((state.freqTenths - 880) / (1080 - 880)) * 100;
      fmPointer.style.left = "calc(" + ratio + "% - 1px)";
      if (!silent) playClickTick(520 + (state.freqTenths - 880));
    }
  }

  fmPointer.style.left = "0%";

  bindIncrementalKnob(
    yearKnobStage,
    14,
    function () { return state.isConnected; },
    function (units) { updateYear(state.year + units); }
  );

  bindIncrementalKnob(
    freqKnobStage,
    9,
    function () { return state.isConnected; },
    function (units) { updateFreq(state.freqTenths + units); }
  );

  (function bindCompassKnob() {
    let dragging = false;

    function pointToCompass(e) {
      const rect = angleKnobStage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
      let deg = (rad * 180) / Math.PI + 90;
      if (deg < 0) deg += 360;
      updateAngle(deg);
    }

    angleKnobStage.addEventListener("pointerdown", function (e) {
      if (state.isConnected) return;
      dragging = true;
      angleKnobStage.setPointerCapture(e.pointerId);
      pointToCompass(e);
    });

    angleKnobStage.addEventListener("pointermove", function (e) {
      if (!dragging || state.isConnected) return;
      pointToCompass(e);
    });

    angleKnobStage.addEventListener("pointerup", function () {
      dragging = false;
    });
    angleKnobStage.addEventListener("pointercancel", function () {
      dragging = false;
    });
  })();

  function setStage11Clear() {
    state.isConnected = true;
    clearInterval(state.cooldownTimer);
    updateYear(ANSWER_1_1.year, true);
    updateAngle(ANSWER_1_1.angle, true);
    updateFreq(ANSWER_1_1.freqTenths, true);

    statusIndicator.classList.add("connected");
    statusText.textContent = "수신 완료";
    voiceBox.textContent = '"신호가 맞물리며 공간이 크게 흔들립니다..."';

    feedbackText.className = "feedback-line success";
    feedbackText.textContent = "신호 일치 — 3/3";

    connectBtn.hidden = true;
    missionClearArea.hidden = false;
    dialsSection.style.opacity = "0.45";
  }

  function resetStage11() {
    state.isConnected = false;
    clearInterval(state.cooldownTimer);

    statusIndicator.classList.remove("connected");
    statusText.textContent = "미수신";
    voiceBox.textContent = INITIAL_VOICE;
    feedbackText.className = "feedback-line";
    feedbackText.textContent = "";

    connectBtn.hidden = false;
    connectBtn.disabled = false;
    connectBtn.textContent = "연결";
    missionClearArea.hidden = true;
    dialsSection.style.opacity = "1";

    updateYear(50, true);
    updateAngle(180, true);
    updateFreq(880, true);
  }

  function startCooldown(seconds) {
    let left = seconds;
    connectBtn.disabled = true;
    connectBtn.textContent = left + "s";

    clearInterval(state.cooldownTimer);
    state.cooldownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.cooldownTimer);
        connectBtn.disabled = false;
        connectBtn.textContent = "연결";
      } else {
        connectBtn.textContent = left + "s";
      }
    }, 1000);
  }

  connectBtn.addEventListener("click", function () {
    if (state.isConnected) return;

    let matchCount = 0;
    if (state.year === ANSWER_1_1.year) matchCount += 1;
    if (state.angle === ANSWER_1_1.angle) matchCount += 1;
    if (state.freqTenths === ANSWER_1_1.freqTenths) matchCount += 1;

    if (matchCount === 3) {
      playResultSound(true);
      setStage11Clear();
    } else {
      playResultSound(false);
      playRadioStatic(0.6);

      feedbackText.className = "feedback-line error";
      feedbackText.textContent = "신호 불일치 — " + matchCount + "/3";
      startCooldown(15);
    }
  });

  toStage12Btn.addEventListener("click", function () {
    playClickTick(680);
    resetStage12();
    showStage("1-2");
    openRoleBrief("1-2");
  });

  // =========================
  // 1-2: 성벽 창문 7x7 격자 + 로프 길이 다이얼
  // =========================
  function buildWallGrid() {
    wallGrid.innerHTML = "";

    const corner = document.createElement("div");
    corner.className = "wall-axis";
    wallGrid.appendChild(corner);

    WALL_COLS.forEach(function (col) {
      const label = document.createElement("div");
      label.className = "wall-axis";
      label.textContent = col;
      wallGrid.appendChild(label);
    });

    WALL_ROWS.forEach(function (row, rIdx) {
      const rLabel = document.createElement("div");
      rLabel.className = "wall-axis";
      rLabel.textContent = row;
      wallGrid.appendChild(rLabel);

      WALL_COLS.forEach(function (col, cIdx) {
        const cellId = col + row;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wall-cell";
        if (cIdx === WALL_COLS.length - 1) btn.classList.add("col-end");
        if (rIdx === WALL_ROWS.length - 1) btn.classList.add("row-end");
        btn.setAttribute("data-cell", cellId);
        btn.textContent = cellId;

        btn.addEventListener("click", function () {
          if (state.isStage12Clear) return;
          selectWallCell(cellId);
        });

        wallGrid.appendChild(btn);
      });
    });
  }

  function updateStage12Feedback() {
    if (state.isStage12Clear) return;
    stage12Feedback.className = "feedback-line";
    stage12Feedback.textContent = state.selectedCell
      ? state.selectedCell + " / " + state.rope + "m"
      : "";
  }

  function selectWallCell(cellId, silent) {
    state.selectedCell = cellId;
    if (!silent) playClickTick(640);

    wallGrid.querySelectorAll(".wall-cell").forEach(function (btn) {
      btn.classList.toggle("selected", btn.getAttribute("data-cell") === cellId);
    });

    updateStage12Feedback();

    if (!state.stage12CooldownTimer) {
      confirmWindowBtn.disabled = false;
    }
  }

  function updateRope(newVal, silent) {
    const clamped = Math.max(5, Math.min(25, newVal));
    if (clamped !== state.rope) {
      const diff = clamped - state.rope;
      state.rope = clamped;
      state.ropeRotation += diff * 18;
      ropeValue.textContent = String(state.rope);
      ropeKnob.style.transform = "rotate(" + state.ropeRotation + "deg)";
      if (!silent) playClickTick(420 + state.rope * 12);
      updateStage12Feedback();
    }
  }

  bindIncrementalKnob(
    ropeKnobStage,
    18,
    function () { return state.isStage12Clear; },
    function (units) { updateRope(state.rope + units); }
  );

  function setStage12Clear() {
    state.isStage12Clear = true;
    clearInterval(state.stage12CooldownTimer);
    state.stage12CooldownTimer = null;

    selectWallCell(ANSWER_1_2.cell, true);
    updateRope(ANSWER_1_2.rope, true);

    wallGrid.querySelectorAll(".wall-cell").forEach(function (btn) {
      btn.disabled = true;
      if (btn.getAttribute("data-cell") === ANSWER_1_2.cell) {
        btn.classList.remove("selected");
        btn.classList.add("cleared");
      }
    });

    wallGrid.style.opacity = "0.7";
    stage12ActionBar.hidden = true;
    stage12ClearArea.hidden = false;
  }

  function resetStage12() {
    state.selectedCell = null;
    state.isStage12Clear = false;
    clearInterval(state.stage12CooldownTimer);
    state.stage12CooldownTimer = null;

    wallGrid.style.opacity = "1";
    wallGrid.querySelectorAll(".wall-cell").forEach(function (btn) {
      btn.disabled = false;
      btn.classList.remove("selected", "cleared");
    });

    updateRope(10, true);
    stage12Feedback.className = "feedback-line";
    stage12Feedback.textContent = "";
    confirmWindowBtn.textContent = "확인";
    confirmWindowBtn.disabled = true;
    stage12ActionBar.hidden = false;
    stage12ClearArea.hidden = true;
  }

  function startStage12Cooldown(seconds) {
    let left = seconds;
    confirmWindowBtn.disabled = true;
    confirmWindowBtn.textContent = left + "s";

    clearInterval(state.stage12CooldownTimer);
    state.stage12CooldownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.stage12CooldownTimer);
        state.stage12CooldownTimer = null;
        confirmWindowBtn.textContent = "확인";
        confirmWindowBtn.disabled = !state.selectedCell;
      } else {
        confirmWindowBtn.textContent = left + "s";
      }
    }, 1000);
  }

  confirmWindowBtn.addEventListener("click", function () {
    if (state.isStage12Clear || !state.selectedCell || state.stage12CooldownTimer) return;

    let matchCount = 0;
    if (state.selectedCell === ANSWER_1_2.cell) matchCount += 1;
    if (state.rope === ANSWER_1_2.rope) matchCount += 1;

    if (matchCount === 2) {
      playResultSound(true);
      setStage12Clear();
    } else {
      playResultSound(false);
      playRadioStatic(0.5);

      stage12Feedback.className = "feedback-line error";
      stage12Feedback.textContent = "불일치 — " + matchCount + "/2";
      startStage12Cooldown(10);
    }
  });

  toStage2Btn.addEventListener("click", function () {
    playClickTick(680);
    resetStage2();
    showStage("2");
    openRoleBrief("2");
  });

  // =========================
  // 2: 빌립보 지하 감옥 3중 자물쇠
  // =========================
  function renderWires() {
    wireList.querySelectorAll(".wire-btn").forEach(function (btn) {
      const wireId = btn.getAttribute("data-wire");
      const orderIdx = state.cutWires.indexOf(wireId);
      const isCut = orderIdx !== -1;
      btn.classList.toggle("cut", isCut);
      btn.querySelector(".wire-order").textContent = isCut ? String(orderIdx + 1) : "";
      btn.disabled = state.isStage2Clear;
    });
  }

  wireList.querySelectorAll(".wire-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (state.isStage2Clear) return;
      const wireId = btn.getAttribute("data-wire");
      if (state.cutWires.includes(wireId) || state.cutWires.length >= 2) return;
      state.cutWires.push(wireId);
      playClickTick(340);
      renderWires();
    });
  });

  resetWiresBtn.addEventListener("click", function () {
    if (state.isStage2Clear) return;
    state.cutWires = [];
    playClickTick(520);
    renderWires();
  });

  function updateGear(newVal, silent) {
    const clamped = Math.max(1, Math.min(12, newVal));
    if (clamped !== state.gear) {
      const diff = clamped - state.gear;
      state.gear = clamped;
      state.gearRotation += diff * 30;
      gearValue.textContent = String(state.gear);
      gearKnob.style.transform = "rotate(" + state.gearRotation + "deg)";
      if (!silent) playClickTick(440 + state.gear * 18);
    }
  }

  bindIncrementalKnob(
    gearKnobStage,
    24,
    function () { return state.isStage2Clear; },
    function (units) { updateGear(state.gear + units); }
  );

  function renderNotes() {
    const slotEls = noteSlots.querySelectorAll(".note-slot");
    slotEls.forEach(function (el, idx) {
      const note = state.notes[idx];
      el.textContent = note || "_";
      el.classList.toggle("filled", Boolean(note));
    });
    stage2El.querySelectorAll(".note-btn").forEach(function (btn) {
      btn.disabled = state.isStage2Clear;
    });
  }

  stage2El.querySelectorAll(".note-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (state.isStage2Clear) return;
      const note = btn.getAttribute("data-note");
      playTone(NOTE_FREQ[note], 0.25);
      if (state.notes.length >= 4) return;
      state.notes.push(note);
      renderNotes();
    });
  });

  clearNotesBtn.addEventListener("click", function () {
    if (state.isStage2Clear) return;
    state.notes = [];
    playClickTick(500);
    renderNotes();
  });

  function setStage2Clear(withEffect) {
    state.isStage2Clear = true;
    clearInterval(state.stage2CooldownTimer);
    state.stage2CooldownTimer = null;

    state.cutWires = ANSWER_2.wires.slice();
    updateGear(ANSWER_2.gear, true);
    state.notes = ANSWER_2.notes.slice();
    renderWires();
    renderNotes();

    locksSection.style.opacity = "0.5";
    stage2ActionBar.hidden = true;
    stage2ClearArea.hidden = false;

    if (withEffect) {
      playEarthquake();
      consoleShell.classList.remove("quake");
      void consoleShell.offsetWidth;
      consoleShell.classList.add("quake");
      setTimeout(function () {
        playResultSound(true);
      }, 320);
    }
  }

  function resetStage2() {
    state.isStage2Clear = false;
    clearInterval(state.stage2CooldownTimer);
    state.stage2CooldownTimer = null;

    state.cutWires = [];
    updateGear(1, true);
    state.notes = [];
    renderWires();
    renderNotes();

    locksSection.style.opacity = "1";
    stage2Feedback.className = "feedback-line";
    stage2Feedback.textContent = "";
    unlockPrisonBtn.disabled = false;
    unlockPrisonBtn.textContent = "해제";
    stage2ActionBar.hidden = false;
    stage2ClearArea.hidden = true;
  }

  function startStage2Cooldown(seconds) {
    let left = seconds;
    unlockPrisonBtn.disabled = true;
    unlockPrisonBtn.textContent = left + "s";

    clearInterval(state.stage2CooldownTimer);
    state.stage2CooldownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.stage2CooldownTimer);
        state.stage2CooldownTimer = null;
        unlockPrisonBtn.disabled = false;
        unlockPrisonBtn.textContent = "해제";
      } else {
        unlockPrisonBtn.textContent = left + "s";
      }
    }, 1000);
  }

  unlockPrisonBtn.addEventListener("click", function () {
    if (state.isStage2Clear || state.stage2CooldownTimer) return;

    const wiresOk =
      state.cutWires.length === 2 &&
      state.cutWires[0] === ANSWER_2.wires[0] &&
      state.cutWires[1] === ANSWER_2.wires[1];
    const gearOk = state.gear === ANSWER_2.gear;
    const notesOk =
      state.notes.length === 4 &&
      state.notes.every(function (n, idx) {
        return n === ANSWER_2.notes[idx];
      });

    let matchCount = 0;
    if (wiresOk) matchCount += 1;
    if (gearOk) matchCount += 1;
    if (notesOk) matchCount += 1;

    if (matchCount === 3) {
      setStage2Clear(true);
    } else {
      playResultSound(false);
      playRadioStatic(0.5);
      stage2Feedback.className = "feedback-line error";
      stage2Feedback.textContent = "해제 실패 — " + matchCount + "/3";
      startStage2Cooldown(10);
    }
  });

  toStage3Btn.addEventListener("click", function () {
    playClickTick(680);
    resetStage3();
    showStage("3");
    openRoleBrief("3");
  });

  // =========================
  // 3: 예루살렘 5x5 야간 매복 색출 지도 (지뢰찾기 3단계 토글)
  // =========================
  function getMarkedAmbushIds() {
    const list = [];
    Object.keys(state.ambushMarks).forEach(function (id) {
      if (state.ambushMarks[id] === 1) list.push(id);
    });
    return list;
  }

  function buildAmbushGrid() {
    ambushGrid.innerHTML = "";

    const corner = document.createElement("div");
    corner.className = "wall-axis";
    ambushGrid.appendChild(corner);

    AMBUSH_COLS.forEach(function (col) {
      const label = document.createElement("div");
      label.className = "wall-axis";
      label.textContent = col;
      ambushGrid.appendChild(label);
    });

    AMBUSH_ROWS.forEach(function (row, rIdx) {
      const rLabel = document.createElement("div");
      rLabel.className = "wall-axis";
      rLabel.textContent = row;
      ambushGrid.appendChild(rLabel);

      AMBUSH_COLS.forEach(function (col, cIdx) {
        const id = col + row;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ambush-cell";
        if (cIdx === AMBUSH_COLS.length - 1) btn.classList.add("col-end");
        if (rIdx === AMBUSH_ROWS.length - 1) btn.classList.add("row-end");
        btn.setAttribute("data-cell", id);

        btn.addEventListener("click", function () {
          if (state.isStage3Clear) return;
          cycleAmbushCell(id);
        });

        ambushGrid.appendChild(btn);
      });
    });
  }

  function renderAmbushGrid() {
    ambushGrid.querySelectorAll(".ambush-cell").forEach(function (btn) {
      const id = btn.getAttribute("data-cell");
      const mark = state.ambushMarks[id] || 0;
      btn.classList.remove("marked", "safe", "cleared");

      if (state.isStage3Clear) {
        if (mark === 1) {
          btn.classList.add("cleared");
        }
        btn.textContent = "";
        btn.disabled = true;
      } else {
        if (mark === 1) {
          btn.classList.add("marked");
          btn.textContent = "";
        } else if (mark === 2) {
          btn.classList.add("safe");
          btn.textContent = "✕";
        } else {
          btn.textContent = "";
        }
        btn.disabled = false;
      }
    });

    const markedCount = getMarkedAmbushIds().length;
    if (!state.isStage3Clear && !state.stage3CooldownTimer) {
      stage3Feedback.className = markedCount > 8 ? "feedback-line error" : "feedback-line";
      stage3Feedback.textContent = markedCount + " / 8";
      confirmAmbushBtn.disabled = markedCount !== 8;
    }
  }

  function cycleAmbushCell(id) {
    const cur = state.ambushMarks[id] || 0;
    const next = (cur + 1) % 3;
    state.ambushMarks[id] = next;
    playClickTick(next === 1 ? 640 : next === 2 ? 420 : 320);
    renderAmbushGrid();
  }

  resetAmbushBtn.addEventListener("click", function () {
    if (state.isStage3Clear) return;
    state.ambushMarks = {};
    playClickTick(480);
    renderAmbushGrid();
  });

  function setStage3Clear(withSound) {
    state.isStage3Clear = true;
    clearInterval(state.stage3CooldownTimer);
    state.stage3CooldownTimer = null;

    state.ambushMarks = {};
    ANSWER_3_CELLS.forEach(function (id) {
      state.ambushMarks[id] = 1;
    });
    renderAmbushGrid();

    ambushGrid.style.opacity = "0.75";
    stage3ActionBar.hidden = true;
    stage3ClearArea.hidden = false;
    if (withSound) playResultSound(true);
  }

  function resetStage3() {
    state.isStage3Clear = false;
    clearInterval(state.stage3CooldownTimer);
    state.stage3CooldownTimer = null;

    state.ambushMarks = {};
    ambushGrid.style.opacity = "1";
    confirmAmbushBtn.disabled = true;
    confirmAmbushBtn.textContent = "색출";
    stage3ActionBar.hidden = false;
    stage3ClearArea.hidden = true;
    renderAmbushGrid();
  }

  function startStage3Cooldown(seconds) {
    let left = seconds;
    confirmAmbushBtn.disabled = true;
    confirmAmbushBtn.textContent = left + "s";

    clearInterval(state.stage3CooldownTimer);
    state.stage3CooldownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.stage3CooldownTimer);
        state.stage3CooldownTimer = null;
        confirmAmbushBtn.textContent = "색출";
        confirmAmbushBtn.disabled = getMarkedAmbushIds().length !== 8;
      } else {
        confirmAmbushBtn.textContent = left + "s";
      }
    }, 1000);
  }

  confirmAmbushBtn.addEventListener("click", function () {
    const marked = getMarkedAmbushIds();
    if (state.isStage3Clear || state.stage3CooldownTimer || marked.length !== 8) return;

    let matchCount = 0;
    ANSWER_3_CELLS.forEach(function (id) {
      if (state.ambushMarks[id] === 1) matchCount += 1;
    });

    if (matchCount === 8) {
      setStage3Clear(true);
    } else {
      playResultSound(false);
      playRadioStatic(0.5);
      stage3Feedback.className = "feedback-line error";
      stage3Feedback.textContent = "색출 실패 — " + matchCount + "/8 일치";
      startStage3Cooldown(10);
    }
  });

  toStage4Btn.addEventListener("click", function () {
    playClickTick(680);
    resetStage41();
    showStage("4-1");
    openRoleBrief("4-1");
  });

  // =========================
  // 4-1: 지중해 8x8 상륙 해도 + 수심 다이얼
  // =========================
  function buildSeaGrid() {
    seaGrid.innerHTML = "";

    const corner = document.createElement("div");
    corner.className = "wall-axis";
    seaGrid.appendChild(corner);

    SEA_COLS.forEach(function (col) {
      const label = document.createElement("div");
      label.className = "wall-axis";
      label.textContent = col;
      seaGrid.appendChild(label);
    });

    SEA_ROWS.forEach(function (row, rIdx) {
      const rLabel = document.createElement("div");
      rLabel.className = "wall-axis";
      rLabel.textContent = row;
      seaGrid.appendChild(rLabel);

      SEA_COLS.forEach(function (col, cIdx) {
        const cellId = col + row;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sea-cell";
        if (cIdx === SEA_COLS.length - 1) btn.classList.add("col-end");
        if (rIdx === SEA_ROWS.length - 1) btn.classList.add("row-end");
        btn.setAttribute("data-cell", cellId);
        btn.textContent = cellId;
        btn.addEventListener("click", function () {
          if (state.isStage41Clear) return;
          selectSeaCell(cellId);
        });

        seaGrid.appendChild(btn);
      });
    });
  }

  function updateStage41Feedback() {
    if (state.isStage41Clear) return;
    stage41Feedback.className = "feedback-line";
    stage41Feedback.textContent = state.selectedSeaCell
      ? state.selectedSeaCell + " / " + state.depth + "m"
      : "";
  }

  function selectSeaCell(cellId, silent) {
    state.selectedSeaCell = cellId;
    if (!silent) playClickTick(640);

    seaGrid.querySelectorAll(".sea-cell").forEach(function (btn) {
      btn.classList.toggle("selected", btn.getAttribute("data-cell") === cellId);
    });

    updateStage41Feedback();

    if (!state.stage41CooldownTimer) {
      confirmLandingBtn.disabled = false;
    }
  }

  function updateDepth(newVal, silent) {
    const clamped = Math.max(5, Math.min(25, newVal));
    if (clamped !== state.depth) {
      const diff = clamped - state.depth;
      state.depth = clamped;
      state.depthRotation += diff * 18;
      depthValue.textContent = String(state.depth);
      depthKnob.style.transform = "rotate(" + state.depthRotation + "deg)";
      if (!silent) playClickTick(420 + state.depth * 12);
      updateStage41Feedback();
    }
  }

  bindIncrementalKnob(
    depthKnobStage,
    18,
    function () { return state.isStage41Clear; },
    function (units) { updateDepth(state.depth + units); }
  );

  function setStage41Clear(withSound) {
    state.isStage41Clear = true;
    clearInterval(state.stage41CooldownTimer);
    state.stage41CooldownTimer = null;

    selectSeaCell(ANSWER_4_1.cell, true);
    updateDepth(ANSWER_4_1.depth, true);

    seaGrid.querySelectorAll(".sea-cell").forEach(function (btn) {
      btn.disabled = true;
      if (btn.getAttribute("data-cell") === ANSWER_4_1.cell) {
        btn.classList.remove("selected");
        btn.classList.add("cleared");
      }
    });

    seaGrid.style.opacity = "0.75";
    stage41ActionBar.hidden = true;
    stage41ClearArea.hidden = false;
    if (withSound) playResultSound(true);
  }

  function resetStage41() {
    state.selectedSeaCell = null;
    state.isStage41Clear = false;
    clearInterval(state.stage41CooldownTimer);
    state.stage41CooldownTimer = null;

    seaGrid.style.opacity = "1";
    seaGrid.querySelectorAll(".sea-cell").forEach(function (btn) {
      btn.disabled = false;
      btn.classList.remove("selected", "cleared");
    });

    updateDepth(20, true);
    stage41Feedback.className = "feedback-line";
    stage41Feedback.textContent = "";
    confirmLandingBtn.textContent = "상륙";
    confirmLandingBtn.disabled = true;
    stage41ActionBar.hidden = false;
    stage41ClearArea.hidden = true;
  }

  function startStage41Cooldown(seconds) {
    let left = seconds;
    confirmLandingBtn.disabled = true;
    confirmLandingBtn.textContent = left + "s";

    clearInterval(state.stage41CooldownTimer);
    state.stage41CooldownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.stage41CooldownTimer);
        state.stage41CooldownTimer = null;
        confirmLandingBtn.textContent = "상륙";
        confirmLandingBtn.disabled = !state.selectedSeaCell;
      } else {
        confirmLandingBtn.textContent = left + "s";
      }
    }, 1000);
  }

  confirmLandingBtn.addEventListener("click", function () {
    if (state.isStage41Clear || !state.selectedSeaCell || state.stage41CooldownTimer) return;

    let matchCount = 0;
    if (state.selectedSeaCell === ANSWER_4_1.cell) matchCount += 1;
    if (state.depth === ANSWER_4_1.depth) matchCount += 1;

    if (matchCount === 2) {
      setStage41Clear(true);
    } else {
      playResultSound(false);
      playRadioStatic(0.5);
      stage41Feedback.className = "feedback-line error";
      stage41Feedback.textContent = "불일치 — " + matchCount + "/2";
      startStage41Cooldown(10);
    }
  });

  toStage42Btn.addEventListener("click", function () {
    playClickTick(680);
    showStage("4-2");
  });

  toStage43Btn.addEventListener("click", function () {
    playClickTick(680);
    resetStage43();
    showStage("4-3");
    openRoleBrief("4-3");
  });

  // =========================
  // 4-3: 마지막 암호 (JERUSALEM / 예루살렘)
  // =========================
  function setStage43Clear(withSound) {
    state.isStage43Clear = true;
    clearInterval(state.stage43CooldownTimer);
    state.stage43CooldownTimer = null;
    finalCipherForm.hidden = true;
    stage43ClearArea.hidden = false;
    if (withSound) playResultSound(true);
  }

  function resetStage43() {
    state.isStage43Clear = false;
    clearInterval(state.stage43CooldownTimer);
    state.stage43CooldownTimer = null;
    finalCipherInput.value = "";
    stage43Feedback.className = "feedback-line";
    stage43Feedback.textContent = "";
    confirmFinalCipherBtn.disabled = false;
    confirmFinalCipherBtn.textContent = "확인";
    finalCipherForm.hidden = false;
    stage43ClearArea.hidden = true;
  }

  function startStage43Cooldown(seconds) {
    let left = seconds;
    confirmFinalCipherBtn.disabled = true;
    confirmFinalCipherBtn.textContent = left + "s";

    clearInterval(state.stage43CooldownTimer);
    state.stage43CooldownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.stage43CooldownTimer);
        state.stage43CooldownTimer = null;
        confirmFinalCipherBtn.disabled = false;
        confirmFinalCipherBtn.textContent = "확인";
      } else {
        confirmFinalCipherBtn.textContent = left + "s";
      }
    }, 1000);
  }

  function submitFinalCipher() {
    if (state.isStage43Clear || state.stage43CooldownTimer) return;
    const raw = finalCipherInput.value.replace(/\s+/g, "").toUpperCase();
    if (!raw) {
      stage43Feedback.className = "feedback-line error";
      stage43Feedback.textContent = "암호를 입력하십시오";
      return;
    }

    if (raw === "JERUSALEM" || raw === "예루살렘") {
      setStage43Clear(true);
    } else {
      playResultSound(false);
      playRadioStatic(0.5);
      stage43Feedback.className = "feedback-line error";
      stage43Feedback.textContent = "불일치";
      startStage43Cooldown(10);
    }
  }

  confirmFinalCipherBtn.addEventListener("click", submitFinalCipher);
  finalCipherInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") submitFinalCipher();
  });

  // =========================
  // 관리자 모드 (좌상단 빠르게 2회 터치, 비밀번호 1111)
  // =========================
  let lastTapMs = 0;

  adminHotspot.addEventListener("pointerdown", function () {
    const now = Date.now();
    if (now - lastTapMs <= 450) {
      lastTapMs = 0;
      openAdminModal();
    } else {
      lastTapMs = now;
    }
  });

  function openAdminModal() {
    adminAuthView.hidden = false;
    adminStageView.hidden = true;
    adminPinInput.value = "";
    adminErrorText.textContent = "";
    adminModal.classList.add("open");
    setTimeout(function () {
      adminPinInput.focus();
    }, 50);
  }

  function closeAdminModal() {
    adminModal.classList.remove("open");
    adminAuthView.hidden = false;
    adminStageView.hidden = true;
    adminPinInput.value = "";
    adminErrorText.textContent = "";
  }

  function verifyAdminPin() {
    if (adminPinInput.value === ADMIN_PIN) {
      adminAuthView.hidden = true;
      adminStageView.hidden = false;
      adminErrorText.textContent = "";
    } else {
      adminErrorText.textContent = "비밀번호 불일치";
      adminPinInput.value = "";
      adminPinInput.focus();
    }
  }

  adminLoginBtn.addEventListener("click", verifyAdminPin);
  adminPinInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") verifyAdminPin();
  });
  closeAdminBtn.addEventListener("click", closeAdminModal);
  adminModal.addEventListener("click", function (e) {
    if (e.target === adminModal) closeAdminModal();
  });

  document.querySelectorAll(".admin-item[data-jump]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const target = btn.getAttribute("data-jump");
      if (target === "1-1:start") {
        resetStage11();
        showStage("1-1");
        openRoleBrief("1-1");
      } else if (target === "1-1:clear") {
        closeRoleBrief();
        setStage11Clear();
        showStage("1-1");
      } else if (target === "1-2:start") {
        resetStage12();
        showStage("1-2");
        openRoleBrief("1-2");
      } else if (target === "1-2:clear") {
        closeRoleBrief();
        setStage12Clear();
        showStage("1-2");
      } else if (target === "2:start") {
        resetStage2();
        showStage("2");
        openRoleBrief("2");
      } else if (target === "2:clear") {
        closeRoleBrief();
        setStage2Clear(false);
        showStage("2");
      } else if (target === "3:start") {
        resetStage3();
        showStage("3");
        openRoleBrief("3");
      } else if (target === "3:clear") {
        closeRoleBrief();
        setStage3Clear(false);
        showStage("3");
      } else if (target === "4-1:start") {
        resetStage41();
        showStage("4-1");
        openRoleBrief("4-1");
      } else if (target === "4-1:clear") {
        closeRoleBrief();
        setStage41Clear(false);
        showStage("4-1");
      } else if (target === "4-2") {
        closeRoleBrief();
        showStage("4-2");
      } else if (target === "4-3:start") {
        resetStage43();
        showStage("4-3");
        openRoleBrief("4-3");
      } else if (target === "4-3:clear") {
        closeRoleBrief();
        setStage43Clear(false);
        showStage("4-3");
      }
      closeAdminModal();
    });
  });

  // 초기화
  renderQrCode();
  buildWallGrid();
  renderWires();
  renderNotes();
  buildAmbushGrid();
  renderAmbushGrid();
  buildSeaGrid();

  const initParams = new URLSearchParams(window.location.search);
  const initStage = initParams.get("stage");
  if (
    initStage === "1-2" ||
    initStage === "2" ||
    initStage === "3" ||
    initStage === "4-1" ||
    initStage === "4-2" ||
    initStage === "4-3"
  ) {
    showStage(initStage);
    if (ROLE_GUIDES[initStage]) openRoleBrief(initStage);
  } else {
    openRoleBrief("1-1");
  }
})();
