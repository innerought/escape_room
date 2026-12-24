(function () {
  "use strict";

  // 정답 설정: 서기 37년, 나침반 60도, 주파수 94.7 MHz
  const ANSWER = {
    year: 37,
    angle: 60,
    freqTenths: 947 // 부동소수점 오차 방지를 위해 10배 정수로 관리 (94.7 -> 947)
  };

  const state = {
    team: "1",
    year: 50,
    yearRotation: 0,
    angle: 180,
    freqTenths: 880, // 88.0 MHz
    freqRotation: 0,
    soundOn: true,
    isConnected: false,
    cooldownTimer: null,
    customBaseUrl: ""
  };

  // DOM 요소
  const teamSelect = document.getElementById("teamSelect");
  const timerBox = document.getElementById("timerBox");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const qrBox = document.getElementById("qrBox");
  const modalQrBox = document.getElementById("modalQrBox");
  const localNotice = document.getElementById("localNotice");
  const previewClueLink = document.getElementById("previewClueLink");
  const editUrlBtn = document.getElementById("editUrlBtn");
  const qrModal = document.getElementById("qrModal");
  const customUrlInput = document.getElementById("customUrlInput");
  const applyUrlBtn = document.getElementById("applyUrlBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");

  const statusPill = document.getElementById("statusPill");
  const statusText = document.getElementById("statusText");
  const noiseTestBtn = document.getElementById("noiseTestBtn");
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
  const feedbackBanner = document.getElementById("feedbackBanner");
  const connectBtn = document.getElementById("connectBtn");
  const missionClearCard = document.getElementById("missionClearCard");
  const resetGameBtn = document.getElementById("resetGameBtn");

  // =========================
  // Web Audio 효과음 합성기
  // =========================
  let audioCtx = null;

  function ensureAudio() {
    if (!state.soundOn) return null;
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

  function playRadioStatic(durationSec) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const dur = durationSec || 1.2;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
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
  // 타이머
  // =========================
  const startTime = Date.now();
  setInterval(function () {
    if (state.isConnected) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    timerBox.textContent = mm + ":" + ss;
  }, 1000);

  // =========================
  // 전파 파형 캔버스 애니메이션
  // =========================
  const wCtx = waveCanvas.getContext("2d");
  let wavePhase = 0;

  function drawWave() {
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    wCtx.clearRect(0, 0, w, h);

    wCtx.strokeStyle = state.isConnected ? "#2ecc71" : "#f5b041";
    wCtx.lineWidth = 2.4;
    wCtx.beginPath();

    for (let x = 0; x < w; x += 3) {
      let y = h / 2;
      if (state.isConnected) {
        y += Math.sin(x * 0.035 + wavePhase) * 16;
      } else {
        const jitter = (Math.random() - 0.5) * 22;
        y += Math.sin(x * 0.05 + wavePhase) * 10 + jitter;
      }
      if (x === 0) wCtx.moveTo(x, y);
      else wCtx.lineTo(x, y);
    }
    wCtx.stroke();
    wavePhase += state.isConnected ? 0.12 : 0.25;
    requestAnimationFrame(drawWave);
  }
  drawWave();

  // =========================
  // QR코드 생성 및 URL 동기화
  // =========================
  function buildClueUrl() {
    if (state.customBaseUrl.trim()) {
      try {
        const custom = new URL(state.customBaseUrl.trim());
        custom.searchParams.set("team", state.team);
        return custom.toString();
      } catch (e) {
        return state.customBaseUrl.trim();
      }
    }
    const target = new URL("clue.html", window.location.href);
    target.searchParams.set("team", state.team);
    return target.toString();
  }

  function renderQrCode() {
    const clueUrl = buildClueUrl();
    previewClueLink.href = "clue.html?team=" + encodeURIComponent(state.team);
    customUrlInput.value = clueUrl;

    if (window.location.protocol === "file:") {
      localNotice.style.display = "block";
    } else {
      localNotice.style.display = "none";
    }

    if (typeof window.qrcode === "function") {
      try {
        const qr = window.qrcode(0, "M");
        qr.addData(clueUrl);
        qr.make();
        const svgTag = qr.createSvgTag({ cellSize: 5, margin: 1, scalable: true });
        qrBox.innerHTML = svgTag;
        modalQrBox.innerHTML = svgTag;
        return;
      } catch (err) {
        // 폴백 이미지 사용
      }
    }

    const fallbackSrc =
      "https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=" +
      encodeURIComponent(clueUrl);
    const imgHtml = '<img src="' + fallbackSrc + '" alt="휴대폰 단서 QR코드" />';
    qrBox.innerHTML = imgHtml;
    modalQrBox.innerHTML = imgHtml;
  }

  // URL 쿼리에 ?team=2 등이 있으면 초기 반영
  const initParams = new URLSearchParams(window.location.search);
  if (["1", "2", "3", "4"].includes(initParams.get("team"))) {
    state.team = initParams.get("team");
    teamSelect.value = state.team;
  }

  teamSelect.addEventListener("change", function () {
    state.team = teamSelect.value;
    renderQrCode();
  });

  qrBox.addEventListener("click", function () {
    qrModal.classList.add("open");
  });

  editUrlBtn.addEventListener("click", function () {
    qrModal.classList.add("open");
  });

  applyUrlBtn.addEventListener("click", function () {
    state.customBaseUrl = customUrlInput.value.trim();
    renderQrCode();
    qrModal.classList.remove("open");
  });

  closeModalBtn.addEventListener("click", function () {
    qrModal.classList.remove("open");
  });

  qrModal.addEventListener("click", function (e) {
    if (e.target === qrModal) qrModal.classList.remove("open");
  });

  // =========================
  // 다이얼 3개 업데이트 함수
  // =========================
  function updateYear(newVal) {
    const clamped = Math.max(1, Math.min(99, newVal));
    if (clamped !== state.year) {
      const diff = clamped - state.year;
      state.year = clamped;
      state.yearRotation += diff * 10;
      yearValue.textContent = String(state.year);
      yearKnob.style.transform = "rotate(" + state.yearRotation + "deg)";
      playClickTick(460 + state.year * 2);
    }
  }

  function updateAngle(newAngle) {
    let normalized = ((newAngle % 360) + 360) % 360;
    normalized = Math.round(normalized / 30) * 30;
    if (normalized === 360) normalized = 0;

    if (normalized !== state.angle) {
      state.angle = normalized;
      angleValue.textContent = String(state.angle);
      compassNeedleWrap.style.transform = "rotate(" + state.angle + "deg)";
      playClickTick(600);
    }
  }

  function updateFreq(newTenths) {
    const clamped = Math.max(880, Math.min(1080, Math.round(newTenths)));
    if (clamped !== state.freqTenths) {
      const diff = clamped - state.freqTenths;
      state.freqTenths = clamped;
      state.freqRotation += diff * 8;
      freqValue.textContent = (state.freqTenths / 10).toFixed(1);
      freqKnob.style.transform = "rotate(" + state.freqRotation + "deg)";

      const ratio = ((state.freqTenths - 880) / (1080 - 880)) * 100;
      fmPointer.style.left = "calc(" + ratio + "% - 1.5px)";
      playClickTick(520 + (state.freqTenths - 880));
    }
  }

  // 초기 바늘 위치 세팅
  fmPointer.style.left = "0%";

  // 미세 조정 버튼 이벤트
  document.querySelectorAll(".step-btn[data-dial]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (state.isConnected) return;
      const dial = btn.getAttribute("data-dial");
      const step = parseFloat(btn.getAttribute("data-step"));
      if (dial === "year") updateYear(state.year + step);
      else if (dial === "angle") updateAngle(state.angle + step);
      else if (dial === "freq") updateFreq(state.freqTenths + Math.round(step * 10));
    });
  });

  // 드래그 회전 공통 헬퍼 (연도 / 주파수 증분 노브)
  function bindIncrementalKnob(stageEl, degreesPerUnit, onStep) {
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
      if (state.isConnected) return;
      dragging = true;
      prevAngle = getPointerDeg(e);
      remainder = 0;
      stageEl.setPointerCapture(e.pointerId);
    });

    stageEl.addEventListener("pointermove", function (e) {
      if (!dragging || state.isConnected) return;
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

  bindIncrementalKnob(yearKnobStage, 12, function (units) {
    updateYear(state.year + units);
  });

  bindIncrementalKnob(freqKnobStage, 9, function (units) {
    updateFreq(state.freqTenths + units);
  });

  // 나침반은 가리키는 절대 방향으로 바로 회전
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

  // =========================
  // 소리 토글 및 잡음 테스트
  // =========================
  soundToggleBtn.addEventListener("click", function () {
    state.soundOn = !state.soundOn;
    soundToggleBtn.textContent = state.soundOn ? "🔊 효과음 켜짐" : "🔇 효과음 꺼짐";
    if (state.soundOn) playClickTick(660);
  });

  noiseTestBtn.addEventListener("click", function () {
    playRadioStatic(1.1);
  });

  // =========================
  // 정답 확인 및 찍기 방지 대기시간
  // =========================
  function startCooldown(seconds) {
    let left = seconds;
    connectBtn.disabled = true;
    connectBtn.textContent = "⏳ 다시 연결 가능까지 " + left + "초...";

    clearInterval(state.cooldownTimer);
    state.cooldownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.cooldownTimer);
        connectBtn.disabled = false;
        connectBtn.textContent = "📡 무전 연결하기";
      } else {
        connectBtn.textContent = "⏳ 다시 연결 가능까지 " + left + "초...";
      }
    }, 1000);
  }

  connectBtn.addEventListener("click", function () {
    if (state.isConnected) return;

    let matchCount = 0;
    if (state.year === ANSWER.year) matchCount += 1;
    if (state.angle === ANSWER.angle) matchCount += 1;
    if (state.freqTenths === ANSWER.freqTenths) matchCount += 1;

    if (matchCount === 3) {
      state.isConnected = true;
      playResultSound(true);

      statusPill.classList.add("connected");
      statusText.textContent = "무전 연결 완료! (신호 깨끗함)";
      voiceBox.textContent =
        '"아! 이제 소리가 아주 잘 들립니다! 아래 메시지를 확인하고 1번 봉투를 열어주세요!"';

      feedbackBanner.className = "feedback-banner success";
      feedbackBanner.textContent = "정답입니다! 2000년 전 다메섹과 무전이 연결되었습니다!";

      connectBtn.style.display = "none";
      missionClearCard.classList.add("show");
      dialsSection.style.opacity = "0.65";
    } else {
      playResultSound(false);
      playRadioStatic(0.6);

      feedbackBanner.className = "feedback-banner error";
      feedbackBanner.textContent =
        "신호가 아직 맞지 않습니다! (3개 다이얼 중 " +
        matchCount +
        "개 맞음) 15초 뒤에 다시 시도해 주세요.";
      startCooldown(15);
    }
  });

  resetGameBtn.addEventListener("click", function () {
    state.isConnected = false;
    statusPill.classList.remove("connected");
    statusText.textContent = "신호 약함 (지지직거림)";
    voiceBox.textContent =
      '"치직... 아, 아! 들리십니까?! 여기는 다메섹... 바울 선생님이 위험합니... 치직... 다이얼 3개를 맞춰서 신호를 잡아주세..."';
    feedbackBanner.className = "feedback-banner";
    feedbackBanner.textContent = "";
    connectBtn.style.display = "block";
    connectBtn.disabled = false;
    connectBtn.textContent = "📡 무전 연결하기";
    missionClearCard.classList.remove("show");
    dialsSection.style.opacity = "1";

    updateYear(50);
    updateAngle(180);
    updateFreq(880);
  });

  renderQrCode();
})();
