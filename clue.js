(function () {
  "use strict";

  // 팀 번호 표시
  const params = new URLSearchParams(window.location.search);
  const team = params.get("team") || "1";
  const mobileTeamBadge = document.getElementById("mobileTeamBadge");
  if (["1", "2", "3", "4"].includes(team)) {
    mobileTeamBadge.textContent = team + "팀";
  }

  // =========================
  // 탭 전환
  // =========================
  const tabBtns = document.querySelectorAll(".tab-btn");
  const sections = document.querySelectorAll(".clue-section");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const targetId = btn.getAttribute("data-tab");
      tabBtns.forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      sections.forEach(function (sec) {
        sec.classList.toggle("active", sec.id === targetId);
      });
      stopMorsePlayback();
    });
  });

  // =========================
  // [탭 2] 원형 나침반 지도 SVG 그리기
  // =========================
  function renderCompassMap() {
    const svg = document.getElementById("compassMapSvg");
    if (!svg) return;

    const cx = 200;
    const cy = 200;
    const places = [
      { deg: 0, icon: "⛰️", name: "산" },
      { deg: 30, icon: "🏜️", name: "사막" },
      { deg: 60, icon: "🏰", name: "성벽" },
      { deg: 90, icon: "⛺", name: "천막" },
      { deg: 120, icon: "🏰", name: "성벽" },
      { deg: 150, icon: "🌴", name: "오아시스" },
      { deg: 180, icon: "🏛️", name: "성전", isStart: true },
      { deg: 210, icon: "🏰", name: "성벽" },
      { deg: 240, icon: "🏰", name: "성벽" },
      { deg: 270, icon: "🌊", name: "바다" },
      { deg: 300, icon: "🌲", name: "숲" },
      { deg: 330, icon: "⚓", name: "항구" }
    ];

    let html = "";

    // 배경 원과 보조선
    html += '<circle cx="200" cy="200" r="192" fill="#0d111a" stroke="#334263" stroke-width="2" />';
    html += '<circle cx="200" cy="200" r="128" fill="none" stroke="#25324c" stroke-width="1.5" stroke-dasharray="4 4" />';
    html += '<circle cx="200" cy="200" r="52" fill="#151d2e" stroke="#334263" stroke-width="1.5" />';

    // 12방향 방사선 및 각도/거점 노드
    places.forEach(function (p) {
      const rad = ((p.deg - 90) * Math.PI) / 180;
      const lineX = cx + Math.cos(rad) * 156;
      const lineY = cy + Math.sin(rad) * 156;
      html +=
        '<line x1="' +
        cx +
        '" y1="' +
        cy +
        '" x2="' +
        lineX.toFixed(1) +
        '" y2="' +
        lineY.toFixed(1) +
        '" stroke="#202b42" stroke-width="1.2" />';
    });

    // 중앙 나침반 십자 표시
    html += '<text x="200" y="196" text-anchor="middle" fill="#a3b1cc" font-size="12" font-weight="800">나침반</text>';
    html += '<text x="200" y="213" text-anchor="middle" fill="#6e7d9c" font-size="10" font-weight="700">시계방향 ↻</text>';

    places.forEach(function (p) {
      const rad = ((p.deg - 90) * Math.PI) / 180;

      // 바깥 각도 라벨 (반지름 174)
      const degX = cx + Math.cos(rad) * 174;
      const degY = cy + Math.sin(rad) * 174;
      const degColor = p.isStart ? "#ffd166" : "#a3b1cc";

      html +=
        '<text x="' +
        degX.toFixed(1) +
        '" y="' +
        (degY + 4).toFixed(1) +
        '" text-anchor="middle" fill="' +
        degColor +
        '" font-size="12.5" font-weight="800">' +
        p.deg +
        "°</text>";

      // 거점 원 (반지름 126)
      const nodeX = cx + Math.cos(rad) * 126;
      const nodeY = cy + Math.sin(rad) * 126;
      const fillBg = p.isStart ? "#3b2f16" : "#1e273d";
      const strokeCol = p.isStart ? "#ffd166" : "#3f5178";
      const strokeW = p.isStart ? "2.5" : "1.5";

      html +=
        '<circle cx="' +
        nodeX.toFixed(1) +
        '" cy="' +
        nodeY.toFixed(1) +
        '" r="25" fill="' +
        fillBg +
        '" stroke="' +
        strokeCol +
        '" stroke-width="' +
        strokeW +
        '" />';

      html +=
        '<text x="' +
        nodeX.toFixed(1) +
        '" y="' +
        (nodeY - 2).toFixed(1) +
        '" text-anchor="middle" font-size="16">' +
        p.icon +
        "</text>";

      html +=
        '<text x="' +
        nodeX.toFixed(1) +
        '" y="' +
        (nodeY + 14).toFixed(1) +
        '" text-anchor="middle" fill="#eef2ff" font-size="9.5" font-weight="700">' +
        p.name +
        "</text>";
    });

    svg.innerHTML = html;
  }

  renderCompassMap();

  // =========================
  // [탭 3] 모스 부호 소리 재생기
  // =========================
  const MORSE_MAP = {
    "1": ".- - - -".replace(/\s+/g, ""),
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

  // 정답 주파수 94.7 MHz -> 숫자 9, 4, 7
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

  // 모스 부호 표 렌더링 (1~9, 0)
  const displayOrder = ["1", "6", "2", "7", "3", "8", "4", "9", "5", "0"];
  displayOrder.forEach(function (num) {
    const raw = MORSE_MAP[num];
    const pretty = raw
      .split("")
      .map(function (ch) {
        return ch === "." ? "●" : "▬";
      })
      .join(" ");

    const card = document.createElement("button");
    card.type = "button";
    card.className = "morse-card";
    card.innerHTML =
      '<span class="morse-num">' +
      num +
      "</span>" +
      '<span class="morse-code">' +
      pretty +
      "</span>" +
      '<span class="sample-icon">🔈</span>';

    card.addEventListener("click", function () {
      playSampleDigit(num, card);
    });
    morseTableGrid.appendChild(card);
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
    document.querySelectorAll(".morse-card.active-sample").forEach(function (c) {
      c.classList.remove("active-sample");
    });
    stopMorseBtn.classList.remove("show");
    playerStateText.textContent = "버튼을 눌러 무전 신호를 들어보세요";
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

    // 램프 점등 동기화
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
      playerStateText.textContent = "이 브라우저에서는 소리를 재생할 수 없어요";
      return;
    }

    const dotDur = isSlow ? 0.2 : 0.13;
    const dashDur = isSlow ? 0.58 : 0.39;
    const symbolGap = isSlow ? 0.22 : 0.15;
    const digitGap = isSlow ? 1.15 : 0.85;

    stopMorseBtn.classList.add("show");
    playerStateText.textContent = isSlow ? "천천히 신호 재생 중..." : "무전 신호 재생 중...";

    let cursor = 0.15;

    SECRET_DIGITS.forEach(function (digit, idx) {
      const slotStart = cursor;
      const pattern = MORSE_MAP[digit];

      const highlightTimer = setTimeout(function () {
        slotEls.forEach(function (el, sIdx) {
          el.classList.toggle("playing", sIdx === idx);
        });
        playerStateText.textContent = (idx + 1) + "번째 숫자 신호가 울리고 있어요!";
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
      playerStateText.textContent = "재생 완료! 다시 들으려면 버튼을 눌러주세요";
    }, cursor * 1000);
    scheduledTimers.push(endTimer);
  }

  function playSampleDigit(num, cardEl) {
    stopMorsePlayback();
    const ctx = getAudioCtx();
    if (!ctx) return;

    cardEl.classList.add("active-sample");
    playerStateText.textContent = "숫자 " + num + " 모스 부호 미리듣기 중...";

    const pattern = MORSE_MAP[num];
    let cursor = 0.05;
    for (let i = 0; i < pattern.length; i++) {
      const dur = pattern[i] === "." ? 0.14 : 0.42;
      scheduleBeep(ctx, cursor, dur, 660);
      cursor += dur + 0.15;
    }

    const doneTimer = setTimeout(function () {
      cardEl.classList.remove("active-sample");
      playerStateText.textContent = "버튼을 눌러 무전 신호를 들어보세요";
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
