(function () {
  "use strict";

  const tabBtns = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".ch-panel");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const target = btn.getAttribute("data-tab");
      tabBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
      panels.forEach(function (p) { p.classList.toggle("active", p.id === target); });
    });
  });

  function markTabDone(tabId) {
    const btn = document.querySelector('.tab-btn[data-tab="' + tabId + '"]');
    if (!btn) return;
    const dot = btn.querySelector(".done-dot");
    if (dot) dot.hidden = false;
  }

  // =========================
  // 채널 I: 4x4 미니 스도쿠
  // =========================
  const SUDOKU_GIVENS = [
    [1, 0, 0, 4],
    [0, 0, 1, 0],
    [0, 1, 0, 0],
    [4, 0, 2, 0]
  ];
  const SUDOKU_SOLUTION = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1]
  ];

  const sudokuGrid = document.getElementById("sudokuGrid");
  const sudokuFeedback = document.getElementById("sudokuFeedback");
  const checkSudokuBtn = document.getElementById("checkSudokuBtn");
  const clue1 = document.getElementById("clue1");
  const suState = SUDOKU_GIVENS.map(function (row) { return row.slice(); });
  let ch1Done = false;

  function renderSudoku() {
    sudokuGrid.innerHTML = "";
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const isGiven = SUDOKU_GIVENS[r][c] !== 0;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "su-cell";
        if (c === 1 || c === 3) btn.classList.add("box-r");
        if (r === 1 || r === 3) btn.classList.add("box-b");
        if (isGiven) btn.classList.add("given");
        btn.textContent = suState[r][c] ? String(suState[r][c]) : "";
        btn.disabled = isGiven || ch1Done;

        btn.addEventListener("click", (function (rr, cc) {
          return function () {
            if (ch1Done) return;
            suState[rr][cc] = (suState[rr][cc] + 1) % 5;
            sudokuFeedback.textContent = "";
            sudokuFeedback.className = "feedback";
            renderSudoku();
          };
        })(r, c));

        sudokuGrid.appendChild(btn);
      }
    }
  }

  checkSudokuBtn.addEventListener("click", function () {
    if (ch1Done) return;
    let ok = true;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (suState[r][c] !== SUDOKU_SOLUTION[r][c]) ok = false;
      }
    }
    if (ok) {
      ch1Done = true;
      checkSudokuBtn.disabled = true;
      sudokuFeedback.className = "feedback ok";
      sudokuFeedback.textContent = "완료";
      clue1.hidden = false;
      markTabDone("ch1");
      renderSudoku();
    } else {
      sudokuFeedback.className = "feedback error";
      sudokuFeedback.textContent = "불일치";
    }
  });

  renderSudoku();

  // =========================
  // 채널 II: 3x3 횃불 끄기 (Lights Out)
  // =========================
  // 초기 상태: 모두 꺼진 상태에서 0, 5, 6번 칸을 눌러 생성 (3회 최소 해법)
  const LIGHTS_INIT = [1, 1, 1, 0, 1, 1, 1, 1, 1];
  let lights = LIGHTS_INIT.slice();
  let ch2Done = false;

  const lightsGrid = document.getElementById("lightsGrid");
  const lightsFeedback = document.getElementById("lightsFeedback");
  const resetLightsBtn = document.getElementById("resetLightsBtn");
  const clue2 = document.getElementById("clue2");

  function toggleLight(idx) {
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    const targets = [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
    targets.forEach(function (pt) {
      if (pt[0] >= 0 && pt[0] < 3 && pt[1] >= 0 && pt[1] < 3) {
        const ti = pt[0] * 3 + pt[1];
        lights[ti] = lights[ti] ? 0 : 1;
      }
    });
  }

  function renderLights() {
    lightsGrid.innerHTML = "";
    lights.forEach(function (val, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "light-cell" + (val ? " on" : "");
      btn.setAttribute("aria-label", "횃불 " + (idx + 1));
      btn.disabled = ch2Done;
      btn.addEventListener("click", function () {
        if (ch2Done) return;
        toggleLight(idx);
        const allOff = lights.every(function (v) { return v === 0; });
        if (allOff) {
          ch2Done = true;
          lightsFeedback.className = "feedback ok";
          lightsFeedback.textContent = "완료";
          clue2.hidden = false;
          markTabDone("ch2");
        }
        renderLights();
      });
      lightsGrid.appendChild(btn);
    });
  }

  resetLightsBtn.addEventListener("click", function () {
    if (ch2Done) return;
    lights = LIGHTS_INIT.slice();
    lightsFeedback.textContent = "";
    renderLights();
  });

  renderLights();

  // =========================
  // 채널 III: 3x3 통신선 회전 연결 (Pipe Rotate)
  // =========================
  // 0=N, 1=E, 2=S, 3=W
  const BASE_PORTS = {
    straight: [1, 3], // 가로 (E-W)
    corner: [1, 2]    // 우하 (E-S)
  };

  // 목표 경로 예시: (0,0) W->E -> (0,1) W->S -> (1,1) N->E -> (1,2) W->S -> ...
  // 타일 배치는 고정, 회전(0~3)만 터치로 시계 90° 회전
  const PIPE_TYPES = [
    "straight", "corner", "corner",
    "corner",   "corner", "straight",
    "corner",   "straight", "straight"
  ];
  // 초기 회전 스크램블 (해법 존재: 예 (0,0)0->(0,1)2->(1,1)3->(1,0)0->(2,0)3->(2,1)0->(2,2)0)
  const pipeRot = [1, 0, 1, 2, 1, 1, 1, 1, 1];
  let ch3Done = false;

  const pipeGrid = document.getElementById("pipeGrid");
  const pipeFeedback = document.getElementById("pipeFeedback");
  const clue3 = document.getElementById("clue3");

  function getPorts(idx) {
    const base = BASE_PORTS[PIPE_TYPES[idx]];
    const r = pipeRot[idx];
    return base.map(function (d) { return (d + r) % 4; });
  }

  function isPipeConnected() {
    // 시작: (0,0)에 W(3) 포트 열려 있어야 함
    if (!getPorts(0).includes(3)) return false;

    const visited = new Set([0]);
    const queue = [0];
    const dirs = [
      { d: 0, dr: -1, dc: 0, opp: 2 },
      { d: 1, dr: 0, dc: 1, opp: 3 },
      { d: 2, dr: 1, dc: 0, opp: 0 },
      { d: 3, dr: 0, dc: -1, opp: 1 }
    ];

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur === 8 && getPorts(8).includes(1)) return true;

      const r = Math.floor(cur / 3);
      const c = cur % 3;
      const ports = getPorts(cur);

      dirs.forEach(function (info) {
        if (!ports.includes(info.d)) return;
        const nr = r + info.dr;
        const nc = c + info.dc;
        if (nr < 0 || nr >= 3 || nc < 0 || nc >= 3) return;
        const next = nr * 3 + nc;
        if (visited.has(next)) return;
        if (getPorts(next).includes(info.opp)) {
          visited.add(next);
          queue.push(next);
        }
      });
    }
    return false;
  }

  function getConnectedSet() {
    const connected = new Set();
    if (!getPorts(0).includes(3)) return connected;
    connected.add(0);
    const queue = [0];
    const dirs = [
      { d: 0, dr: -1, dc: 0, opp: 2 },
      { d: 1, dr: 0, dc: 1, opp: 3 },
      { d: 2, dr: 1, dc: 0, opp: 0 },
      { d: 3, dr: 0, dc: -1, opp: 1 }
    ];
    while (queue.length > 0) {
      const cur = queue.shift();
      const r = Math.floor(cur / 3);
      const c = cur % 3;
      const ports = getPorts(cur);
      dirs.forEach(function (info) {
        if (!ports.includes(info.d)) return;
        const nr = r + info.dr;
        const nc = c + info.dc;
        if (nr < 0 || nr >= 3 || nc < 0 || nc >= 3) return;
        const next = nr * 3 + nc;
        if (connected.has(next)) return;
        if (getPorts(next).includes(info.opp)) {
          connected.add(next);
          queue.push(next);
        }
      });
    }
    return connected;
  }

  function renderPipes() {
    const lit = getConnectedSet();
    pipeGrid.innerHTML = "";
    PIPE_TYPES.forEach(function (type, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pipe-cell";
      btn.disabled = ch3Done;
      const color = ch3Done ? "#58a368" : (lit.has(idx) ? "#d69838" : "#6f7068");
      const shape =
        type === "straight"
          ? '<line x1="0" y1="40" x2="80" y2="40" stroke="' + color + '" stroke-width="10" stroke-linecap="square" />'
          : '<path d="M 80 40 H 40 V 80" fill="none" stroke="' + color + '" stroke-width="10" stroke-linecap="square" />';

      btn.innerHTML =
        '<svg viewBox="0 0 80 80" style="transform: rotate(' + (pipeRot[idx] * 90) + 'deg);">' +
        shape +
        '<circle cx="40" cy="40" r="5" fill="' + color + '" />' +
        "</svg>";

      btn.addEventListener("click", function () {
        if (ch3Done) return;
        pipeRot[idx] = (pipeRot[idx] + 1) % 4;
        if (isPipeConnected()) {
          ch3Done = true;
          pipeFeedback.className = "feedback ok";
          pipeFeedback.textContent = "연결 완료";
          clue3.hidden = false;
          markTabDone("ch3");
        }
        renderPipes();
      });

      pipeGrid.appendChild(btn);
    });
  }

  renderPipes();

  // =========================
  // 채널 IV: 거짓말쟁이 첩자 색출 (정답: 병)
  // =========================
  const SPY_ANSWER = "병";
  const spyFeedback = document.getElementById("spyFeedback");
  const clue4 = document.getElementById("clue4");
  const stmtBtns = document.querySelectorAll(".stmt-btn");
  let ch4Done = false;
  let spyCooldown = null;

  stmtBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (ch4Done || spyCooldown) return;
      const g = btn.getAttribute("data-guard");
      stmtBtns.forEach(function (b) { b.classList.remove("wrong"); });

      if (g === SPY_ANSWER) {
        ch4Done = true;
        btn.classList.add("correct");
        stmtBtns.forEach(function (b) { b.disabled = true; });
        spyFeedback.className = "feedback ok";
        spyFeedback.textContent = "색출 완료";
        clue4.hidden = false;
        markTabDone("ch4");
      } else {
        btn.classList.add("wrong");
        let left = 5;
        spyFeedback.className = "feedback error";
        spyFeedback.textContent = "오답 · " + left + "s";
        spyCooldown = setInterval(function () {
          left -= 1;
          if (left <= 0) {
            clearInterval(spyCooldown);
            spyCooldown = null;
            spyFeedback.textContent = "";
          } else {
            spyFeedback.textContent = "오답 · " + left + "s";
          }
        }, 1000);
      }
    });
  });
})();
