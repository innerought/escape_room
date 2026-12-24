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
      sudokuFeedback.textContent = "해금 완료";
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
  // 채널 II: 4x4 한붓그리기 순찰로
  // =========================
  // 장애물: idx 2=(0,2), idx 9=(2,1) -> 남은 14칸, 출발점 0에서 유일해 존재
  // 유일해: 0->1->5->4->8->12->13->14->15->11->10->6->7->3
  const PATH_BLOCKED = new Set([2, 9]);
  const PATH_TARGET_LEN = 14;
  let pathSeq = [0];
  let ch2Done = false;

  const pathGrid = document.getElementById("pathGrid");
  const pathFeedback = document.getElementById("pathFeedback");
  const resetPathBtn = document.getElementById("resetPathBtn");
  const clue2 = document.getElementById("clue2");

  function isAdjacent(a, b) {
    const ar = Math.floor(a / 4);
    const ac = a % 4;
    const br = Math.floor(b / 4);
    const bc = b % 4;
    return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
  }

  function renderPath() {
    pathGrid.innerHTML = "";
    const head = pathSeq[pathSeq.length - 1];

    for (let i = 0; i < 16; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "path-cell";

      if (PATH_BLOCKED.has(i)) {
        btn.classList.add("blocked");
        btn.textContent = "✕";
        btn.disabled = true;
      } else {
        const order = pathSeq.indexOf(i);
        if (order !== -1) {
          btn.textContent = String(order + 1);
          if (ch2Done) {
            btn.classList.add("done");
          } else if (i === head) {
            btn.classList.add("head");
          } else {
            btn.classList.add("visited");
          }
        }
        btn.disabled = ch2Done;

        btn.addEventListener("click", (function (idx) {
          return function () {
            if (ch2Done) return;
            const curHead = pathSeq[pathSeq.length - 1];
            if (idx === curHead && pathSeq.length > 1) {
              // 마지막 칸을 다시 누르면 한 칸 되돌리기
              pathSeq.pop();
            } else if (!pathSeq.includes(idx) && isAdjacent(curHead, idx)) {
              pathSeq.push(idx);
              if (pathSeq.length === PATH_TARGET_LEN) {
                ch2Done = true;
                resetPathBtn.disabled = true;
                pathFeedback.className = "feedback ok";
                pathFeedback.textContent = "해금 완료";
                clue2.hidden = false;
                markTabDone("ch2");
              }
            }
            if (!ch2Done) {
              pathFeedback.className = "feedback";
              pathFeedback.textContent = pathSeq.length + " / " + PATH_TARGET_LEN;
            }
            renderPath();
          };
        })(i));
      }

      pathGrid.appendChild(btn);
    }
  }

  resetPathBtn.addEventListener("click", function () {
    if (ch2Done) return;
    pathSeq = [0];
    pathFeedback.className = "feedback";
    pathFeedback.textContent = "1 / " + PATH_TARGET_LEN;
    renderPath();
  });

  renderPath();

  // =========================
  // 채널 III: 3x3 통신선 회전 연결 (Pipe Rotate)
  // =========================
  const BASE_PORTS = {
    straight: [1, 3],
    corner: [1, 2]
  };
  const PIPE_TYPES = [
    "straight", "corner", "corner",
    "corner",   "corner", "straight",
    "corner",   "straight", "straight"
  ];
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

  function isPipeConnected() {
    const lit = getConnectedSet();
    return lit.has(8) && getPorts(8).includes(1);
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
          pipeFeedback.textContent = "해금 완료";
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
  // 채널 IV: 3자리 숫자야구 암호 해독 (정답: 481)
  // =========================
  const BB_ANSWER = ["4", "8", "1"];
  const bbSlots = document.getElementById("bbSlots");
  const bbKeypad = document.getElementById("bbKeypad");
  const bbFeedback = document.getElementById("bbFeedback");
  const bbClearBtn = document.getElementById("bbClearBtn");
  const bbSubmitBtn = document.getElementById("bbSubmitBtn");
  const bbHistory = document.getElementById("bbHistory");
  const clue4 = document.getElementById("clue4");

  let bbInput = [];
  let ch4Done = false;

  function renderBb() {
    const slotEls = bbSlots.querySelectorAll(".bb-slot");
    slotEls.forEach(function (el, idx) {
      const v = bbInput[idx];
      el.textContent = v !== undefined ? v : "_";
      el.classList.toggle("filled", v !== undefined);
    });

    bbKeypad.querySelectorAll(".bb-key").forEach(function (btn) {
      const d = btn.getAttribute("data-digit");
      btn.disabled = ch4Done || bbInput.includes(d) || bbInput.length >= 3;
    });

    bbClearBtn.disabled = ch4Done || bbInput.length === 0;
    bbSubmitBtn.disabled = ch4Done || bbInput.length !== 3;
  }

  for (let d = 0; d <= 9; d++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bb-key";
    btn.setAttribute("data-digit", String(d));
    btn.textContent = String(d);
    btn.addEventListener("click", function () {
      if (ch4Done || bbInput.length >= 3 || bbInput.includes(String(d))) return;
      bbInput.push(String(d));
      bbFeedback.textContent = "";
      bbFeedback.className = "feedback";
      renderBb();
    });
    bbKeypad.appendChild(btn);
  }

  bbClearBtn.addEventListener("click", function () {
    if (ch4Done) return;
    bbInput = [];
    renderBb();
  });

  bbSubmitBtn.addEventListener("click", function () {
    if (ch4Done || bbInput.length !== 3) return;
    let strikes = 0;
    let balls = 0;
    bbInput.forEach(function (digit, idx) {
      if (digit === BB_ANSWER[idx]) strikes += 1;
      else if (BB_ANSWER.includes(digit)) balls += 1;
    });

    const guessStr = bbInput.join("");
    const row = document.createElement("div");
    row.className = "bb-row";

    let resText = strikes + "S " + balls + "B";
    let resClass = "bb-res";
    if (strikes === 3) {
      resText = "3S";
      resClass = "bb-res win";
    } else if (strikes === 0 && balls === 0) {
      resText = "OUT";
      resClass = "bb-res out";
    }

    row.innerHTML =
      '<span class="bb-guess">' + guessStr + '</span>' +
      '<span class="' + resClass + '">' + resText + '</span>';
    bbHistory.insertBefore(row, bbHistory.firstChild);

    if (strikes === 3) {
      ch4Done = true;
      bbFeedback.className = "feedback ok";
      bbFeedback.textContent = "해금 완료";
      clue4.hidden = false;
      markTabDone("ch4");
    } else {
      bbInput = [];
    }
    renderBb();
  });

  renderBb();
})();
