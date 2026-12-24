(function () {
  "use strict";

  // 팀 번호 표시
  const params = new URLSearchParams(window.location.search);
  const team = params.get("team") || "1";
  const mobileTeamLabel = document.getElementById("mobileTeamLabel");
  if (["1", "2", "3", "4"].includes(team)) {
    mobileTeamLabel.textContent = team + "팀";
  }

  // =========================
  // 탭 전환
  // =========================
  const tabBtns = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".clue-panel");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const targetId = btn.getAttribute("data-tab");
      tabBtns.forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      panels.forEach(function (p) {
        p.classList.toggle("active", p.id === targetId);
      });
      stopMorsePlayback();
    });
  });

  // =========================
  // [탭 II] 나침반 지도 SVG (단색 기하학 라인아트)
  // =========================
  function getPlaceGlyph(kind) {
    switch (kind) {
      case "mountain":
        return '<path d="M-8 5L-2 -6L3 2L5 -1L8 5Z" fill="none" stroke="currentColor" stroke-width="1.5"/>';
      case "desert":
        return '<path d="M-8 4C-4 -2 0 4 4 -2C6 -4 7 -2 8 4" fill="none" stroke="currentColor" stroke-width="1.5"/>';
      case "wall":
        return '<path d="M-7 5V-3H-4V0H-1V-3H2V0H5V-3H7V5Z" fill="none" stroke="currentColor" stroke-width="1.4"/>';
      case "tent":
        return '<path d="M-7 5L0 -6L7 5Z M0 -6V5" fill="none" stroke="currentColor" stroke-width="1.4"/>';
      case "oasis":
        return '<path d="M0 5V-2M-5 -2C-3 -6 3 -6 5 -2M-4 0C-1 -3 2 -3 4 0M-6 5H6" fill="none" stroke="currentColor" stroke-width="1.4"/>';
      case "temple":
        return '<path d="M-8 -1L0 -6L8 -1Z M-6 -1V5M-2 -1V5M2 -1V5M6 -1V5M-8 5H8" fill="none" stroke="currentColor" stroke-width="1.5"/>';
      case "sea":
        return '<path d="M-8 -1C-5 -4 -2 2 1 -1C4 -4 6 2 8 -1M-8 4C-5 1 -2 7 1 4C4 1 6 7 8 4" fill="none" stroke="currentColor" stroke-width="1.4"/>';
      case "forest":
        return '<path d="M0 -6L-5 2H5Z M0 2V6" fill="none" stroke="currentColor" stroke-width="1.4"/>';
      case "port":
        return '<path d="M0 -6V5M-3 -3H3M-6 2C-5 5 5 5 6 2M-6 2L-4 1M6 2L4 1" fill="none" stroke="currentColor" stroke-width="1.4"/>';
      default:
        return "";
    }
  }

  function renderCompassMap() {
    const svg = document.getElementById("compassMapSvg");
    if (!svg) return;

    const cx = 200;
    const cy = 200;
    const places = [
      { deg: 0, kind: "mountain", name: "산" },
      { deg: 30, kind: "desert", name: "사막" },
      { deg: 60, kind: "wall", name: "성벽" },
      { deg: 90, kind: "tent", name: "천막" },
      { deg: 120, kind: "wall", name: "성벽" },
      { deg: 150, kind: "oasis", name: "오아시스" },
      { deg: 180, kind: "temple", name: "성전", isStart: true },
      { deg: 210, kind: "wall", name: "성벽" },
      { deg: 240, kind: "wall", name: "성벽" },
      { deg: 270, kind: "sea", name: "바다" },
      { deg: 300, kind: "forest", name: "숲" },
      { deg: 330, kind: "port", name: "항구" }
    ];

    let html = "";

    // 평면 도면 원형 눈금
    html += '<circle cx="200" cy="200" r="158" fill="none" stroke="#2c2f2a" stroke-width="1" />';
    html += '<circle cx="200" cy="200" r="126" fill="none" stroke="#2c2f2a" stroke-width="1" stroke-dasharray="3 4" />';
    html += '<circle cx="200" cy="200" r="34" fill="none" stroke="#464942" stroke-width="1" />';

    // 12방향 보조선
    places.forEach(function (p) {
      const rad = ((p.deg - 90) * Math.PI) / 180;
      const x1 = cx + Math.cos(rad) * 34;
      const y1 = cy + Math.sin(rad) * 34;
      const x2 = cx + Math.cos(rad) * 158;
      const y2 = cy + Math.sin(rad) * 158;
      html +=
        '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) +
        '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
        '" stroke="#232520" stroke-width="1" />';
    });

    // 중심 십자 및 회전 표시
    html += '<line x1="194" y1="200" x2="206" y2="200" stroke="#5c5950" stroke-width="1" />';
    html += '<line x1="200" y1="194" x2="200" y2="206" stroke="#5c5950" stroke-width="1" />';
    html += '<text x="200" y="185" text-anchor="middle" fill="#5c5950" font-family="Consolas, Menlo, monospace" font-size="10">N</text>';
    html += '<text x="200" y="223" text-anchor="middle" fill="#5c5950" font-family="Consolas, Menlo, monospace" font-size="11">↻</text>';

    places.forEach(function (p) {
      const rad = ((p.deg - 90) * Math.PI) / 180;

      // 각도 텍스트 (바깥쪽)
      const degX = cx + Math.cos(rad) * 179;
      const degY = cy + Math.sin(rad) * 179;
      const degColor = p.isStart ? "#d69838" : "#8f8b80";

      html +=
        '<text x="' + degX.toFixed(1) + '" y="' + (degY + 4).toFixed(1) +
        '" text-anchor="middle" fill="' + degColor +
        '" font-family="Consolas, Menlo, monospace" font-size="12" font-weight="700">' +
        p.deg + '°</text>';

      // 거점 노드
      const nx = cx + Math.cos(rad) * 126;
      const ny = cy + Math.sin(rad) * 126;
      const nodeStroke = p.isStart ? "#d69838" : "#464942";
      const nodeStrokeW = p.isStart ? "1.8" : "1";
      const glyphColor = p.isStart ? "#d69838" : "#e3dfd5";
      const labelColor = p.isStart ? "#d69838" : "#8f8b80";

      html +=
        '<circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) +
        '" r="23" fill="#141513" stroke="' + nodeStroke +
        '" stroke-width="' + nodeStrokeW + '" />';

      html +=
        '<g transform="translate(' + nx.toFixed(1) + ',' + (ny - 5).toFixed(1) +
        ')" color="' + glyphColor + '">' + getPlaceGlyph(p.kind) + '</g>';

      html +=
        '<text x="' + nx.toFixed(1) + '" y="' + (ny + 14).toFixed(1) +
        '" text-anchor="middle" fill="' + labelColor +
        '" font-size="9.5" font-weight="600">' + p.name + '</text>';
    });

    svg.innerHTML = html;
  }

  renderCompassMap();

  // =========================
  // [탭 III] 모스 부호 소리 재생기
  // =========================
  const MORSE_MAP = {
    "1": ".----",
    "2": "..---",
    "3": "...--",
    "4": "....-",
    "5": ".....",
    "6": "-....",
    "7": "--...",
    "8": "---..",
    "9": "----.",
    "0": "-----"
  };

  // 정답 주파수 94.7 MHz
  const SECRET_DIGITS = ["9", "4", "7"];

  const morseLamp = document.getElementById("morseLamp");
  const playerStateText = document.getElementById("playerStateText");
  const playNormalBtn = document.getElementById("playNormalBtn");
  const playSlowBtn = document.getElementById("playSlowBtn");
  const stopMorseBtn = document.getElementById("stopMorseBtn");
  const morseTableGrid = document.getElementById("morseTableGrid");
  const slotEls = [
    document.getElementById("slot0"),
    document.getElementById("slot1"),
    document.getElementById("slot2")
  ];

  const displayOrder = ["1", "6", "2", "7", "3", "8", "4", "9", "5", "0"];
  displayOrder.forEach(function (num) {
    const raw = MORSE_MAP[num];
    const pretty = raw
      .split("")
      .map(function (ch) {
        return ch === "." ? "·" : "—";
      })
      .join(" ");

    const row = document.createElement("button");
    row.type = "button";
    row.className = "morse-row";
    row.innerHTML =
      '<span class="morse-num">' + num + '</span>' +
      '<span class="morse-code">' + pretty + '</span>';

    row.addEventListener("click", function () {
      playSampleDigit(num, row);
    });
    morseTableGrid.appendChild(row);
  });

  let audioCtx = null;
  let scheduledTimers = [];
  let activeNodes = [];

  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function stopMorsePlayback() {
    scheduledTimers.forEach(function (id) {
      clearTimeout(id);
    });
    scheduledTimers = [];

    activeNodes.forEach(function (node) {
      try {
        node.stop();
      } catch (e) {
        // 이미 정지됨
      }
    });
    activeNodes = [];

    morseLamp.classList.remove("on");
    slotEls.forEach(function (el) {
      el.classList.remove("playing");
    });
    document.querySelectorAll(".morse-row.active-sample").forEach(function (c) {
      c.classList.remove("active-sample");
    });
    stopMorseBtn.hidden = true;
    playerStateText.textContent = "대기";
  }

  function scheduleBeep(ctx, startOffsetSec, durationSec, freqHz) {
    const startAt = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freqHz || 720, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(0.24, startAt + 0.01);
    gain.gain.setValueAtTime(0.24, startAt + durationSec - 0.012);
    gain.gain.linearRampToValueAtTime(0.0001, startAt + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.01);
    activeNodes.push(osc);

    const onTimer = setTimeout(function () {
      morseLamp.classList.add("on");
    }, startOffsetSec * 1000);

    const offTimer = setTimeout(function () {
      morseLamp.classList.remove("on");
    }, (startOffsetSec + durationSec) * 1000);

    scheduledTimers.push(onTimer, offTimer);
  }

  function playFullSequence(isSlow) {
    stopMorsePlayback();
    const ctx = getAudioCtx();
    if (!ctx) {
      playerStateText.textContent = "오디오 오류";
      return;
    }

    const dotDur = isSlow ? 0.2 : 0.13;
    const dashDur = isSlow ? 0.58 : 0.39;
    const symbolGap = isSlow ? 0.22 : 0.15;
    const digitGap = isSlow ? 1.15 : 0.85;

    stopMorseBtn.hidden = false;
    playerStateText.textContent = "1/3";

    let cursor = 0.15;

    SECRET_DIGITS.forEach(function (digit, idx) {
      const slotStart = cursor;
      const pattern = MORSE_MAP[digit];

      const highlightTimer = setTimeout(function () {
        slotEls.forEach(function (el, sIdx) {
          el.classList.toggle("playing", sIdx === idx);
        });
        playerStateText.textContent = (idx + 1) + "/3";
      }, slotStart * 1000);
      scheduledTimers.push(highlightTimer);

      for (let i = 0; i < pattern.length; i++) {
        const dur = pattern[i] === "." ? dotDur : dashDur;
        scheduleBeep(ctx, cursor, dur, 720);
        cursor += dur + symbolGap;
      }

      cursor += digitGap;
    });

    const endTimer = setTimeout(function () {
      stopMorsePlayback();
      playerStateText.textContent = "완료";
    }, cursor * 1000);
    scheduledTimers.push(endTimer);
  }

  function playSampleDigit(num, rowEl) {
    stopMorsePlayback();
    const ctx = getAudioCtx();
    if (!ctx) return;

    rowEl.classList.add("active-sample");
    stopMorseBtn.hidden = false;
    playerStateText.textContent = num;

    const pattern = MORSE_MAP[num];
    let cursor = 0.05;
    for (let i = 0; i < pattern.length; i++) {
      const dur = pattern[i] === "." ? 0.14 : 0.42;
      scheduleBeep(ctx, cursor, dur, 660);
      cursor += dur + 0.15;
    }

    const doneTimer = setTimeout(function () {
      rowEl.classList.remove("active-sample");
      stopMorseBtn.hidden = true;
      playerStateText.textContent = "대기";
    }, (cursor + 0.1) * 1000);
    scheduledTimers.push(doneTimer);
  }

  playNormalBtn.addEventListener("click", function () {
    playFullSequence(false);
  });

  playSlowBtn.addEventListener("click", function () {
    playFullSequence(true);
  });

  stopMorseBtn.addEventListener("click", function () {
    stopMorsePlayback();
  });
})();
