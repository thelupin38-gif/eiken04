"use strict";

/* ===================== 定数・ユーティリティ ===================== */
const CIRC = ["①", "②", "③", "④", "⑤"];
const KEY_USED = "eiken4_used_v1";
const KEY_HISTORY = "eiken4_history_v1";
const KEY_PROGRESS = "eiken4_inprogress_v1";

const $ = (id) => document.getElementById(id);

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function loadJSON(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v == null ? fallback : v;
  } catch { return fallback; }
}
function saveJSON(key, v) { localStorage.setItem(key, JSON.stringify(v)); }

/* ===================== 音声合成(TTS) ===================== */
const TTS = {
  voiceF: null, voiceM: null, ready: false, timer: null, activeBtn: null,

  init() {
    if (!("speechSynthesis" in window)) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith("en"));
      if (!vs.length) return;
      const female = ["samantha", "zira", "jenny", "aria", "susan", "karen", "victoria", "google us english", "female"];
      const male = ["david", "mark", "daniel", "alex", "guy", "fred", "google uk english male", "male"];
      const findBy = (names) => vs.find(v => names.some(n => v.name.toLowerCase().includes(n)));
      this.voiceF = findBy(female) || vs[0];
      this.voiceM = findBy(male) || vs.find(v => v !== this.voiceF) || vs[0];
      this.ready = true;
    };
    pick();
    speechSynthesis.onvoiceschanged = pick;
  },

  stop() {
    if (!("speechSynthesis" in window)) return;
    clearTimeout(this.timer);
    speechSynthesis.cancel();
    if (this.activeBtn) { this.activeBtn.classList.remove("playing"); this.activeBtn = null; }
  },

  // parts: [{t: テキスト, v: "M"|"F"|"M2"|"N", pause: 直前の間(ms)}]
  playSeq(parts, btn) {
    if (!("speechSynthesis" in window)) { alert("この端末は音声合成に対応していません。"); return; }
    this.stop();
    this.activeBtn = btn || null;
    if (btn) btn.classList.add("playing");

    const queue = parts.slice();
    const next = () => {
      const p = queue.shift();
      if (!p) { if (btn) btn.classList.remove("playing"); this.activeBtn = null; return; }
      this.timer = setTimeout(() => {
        const u = new SpeechSynthesisUtterance(p.t);
        u.lang = "en-US";
        u.rate = 0.88;
        if (p.v === "F") { u.voice = this.voiceF; u.pitch = 1.05; }
        else if (p.v === "M") { u.voice = this.voiceM; u.pitch = 1.0; }
        else if (p.v === "M2") { u.voice = this.voiceM; u.pitch = 1.25; }
        else { u.voice = this.voiceM; u.pitch = 0.9; u.rate = 0.85; } // N: ナレーター
        u.onend = next;
        u.onerror = next;
        speechSynthesis.speak(u);
      }, p.pause || 0);
    };
    next();
  }
};

// リスニング問題ごとの読み上げシーケンスを作る
function buildSeq(item) {
  const parts = [];
  if (item.type === "l1") {
    item.data.script.forEach((line, i) => parts.push({ t: line.t, v: line.s, pause: i === 0 ? 0 : 550 }));
    item.data.options.forEach((opt, i) => {
      parts.push({ t: `${i + 1}.`, v: "N", pause: i === 0 ? 900 : 700 });
      parts.push({ t: opt, v: item.data.optVoice, pause: 250 });
    });
  } else if (item.type === "l2") {
    item.data.script.forEach((line, i) => parts.push({ t: line.t, v: line.s, pause: i === 0 ? 0 : 550 }));
    parts.push({ t: "Question. " + item.data.question, v: "N", pause: 900 });
  } else if (item.type === "l3") {
    parts.push({ t: item.data.text, v: item.data.voice, pause: 0 });
    parts.push({ t: "Question. " + item.data.question, v: "N", pause: 900 });
  }
  return parts;
}

/* ===================== 出題管理(重複なし) ===================== */
const P4_POOL = [];
[DATA_PART4A, DATA_PART4B, DATA_PART4C].forEach(set =>
  set.forEach(passage => passage.questions.forEach((q, qi) =>
    P4_POOL.push({ id: `${passage.id}-q${qi + 1}`, passage, data: q, qNoInSet: qi + 1 })
  ))
);

function getUsed() {
  const used = loadJSON(KEY_USED, {});
  ["p1", "p2", "p3", "p4a", "p4b", "p4c", "p4m", "l1", "l2", "l3"].forEach(k => { if (!used[k]) used[k] = []; });
  return used;
}

function pickN(pool, usedIds, n) {
  let unused = pool.filter(x => !usedIds.includes(x.id));
  let didReset = false;
  if (unused.length < n) { unused = pool.slice(); didReset = true; }
  const picked = shuffle(unused).slice(0, n);
  return { picked, didReset };
}

function remainingSets() {
  const used = getUsed();
  const calc = (pool, usedIds, need) => Math.floor(pool.filter(x => !usedIds.includes(x.id)).length / need);
  return Math.min(
    calc(DATA_PART1, used.p1, 15), calc(DATA_PART2, used.p2, 5), calc(DATA_PART3, used.p3, 5),
    calc(DATA_PART4A, used.p4a, 1), calc(DATA_PART4B, used.p4b, 1), calc(DATA_PART4C, used.p4c, 1),
    calc(DATA_LISTEN1, used.l1, 10), calc(DATA_LISTEN2, used.l2, 10), calc(DATA_LISTEN3, used.l3, 10)
  );
}

/* ===================== 試験の組み立て ===================== */
// item: { type, data, passage(共有), qIndexInPassage }
function buildExam(mode) {
  const used = getUsed();
  let resetHappened = false;
  const take = (pool, key, n) => {
    const { picked, didReset } = pickN(pool, used[key], n);
    if (didReset) { used[key] = []; resetHappened = true; }
    picked.forEach(x => used[key].push(x.id));
    return picked;
  };

  let sections;

  if (mode === "mini") {
    const items = [
      ...take(DATA_PART1, "p1", 2).map(d => ({ type: "p1", data: d })),
      ...take(DATA_PART2, "p2", 1).map(d => ({ type: "p2", data: d })),
      ...take(DATA_PART3, "p3", 1).map(d => ({ type: "p3", data: d })),
      ...take(P4_POOL, "p4m", 1).map(x => ({ type: "p4", data: x.data, passage: x.passage, qNoInSet: x.qNoInSet })),
      ...take(DATA_LISTEN1, "l1", 2).map(d => ({ type: "l1", data: d })),
      ...take(DATA_LISTEN2, "l2", 2).map(d => ({ type: "l2", data: d })),
      ...take(DATA_LISTEN3, "l3", 1).map(d => ({ type: "l3", data: d }))
    ];
    sections = [
      { key: "mini", label: "ミニテスト", title: "10問チャレンジ", desc: "筆記5問・リスニング5問を、本番と同じ形式でバランスよく出題します。\n所要時間の目安:5分前後。\n\n結果は正答率に応じた実力診断でお知らせします。", items }
    ];
  } else {
    const p1 = take(DATA_PART1, "p1", 15).map(d => ({ type: "p1", data: d }));
    const p2 = take(DATA_PART2, "p2", 5).map(d => ({ type: "p2", data: d }));
    const p3 = take(DATA_PART3, "p3", 5).map(d => ({ type: "p3", data: d }));

    const p4 = [];
    [[DATA_PART4A, "p4a"], [DATA_PART4B, "p4b"], [DATA_PART4C, "p4c"]].forEach(([pool, key]) => {
      const set = take(pool, key, 1)[0];
      set.questions.forEach((q, qi) => p4.push({ type: "p4", data: q, passage: set, qNoInSet: qi + 1 }));
    });

    const l1 = take(DATA_LISTEN1, "l1", 10).map(d => ({ type: "l1", data: d }));
    const l2 = take(DATA_LISTEN2, "l2", 10).map(d => ({ type: "l2", data: d }));
    const l3 = take(DATA_LISTEN3, "l3", 10).map(d => ({ type: "l3", data: d }));

    sections = [
      { key: "p1", label: "筆記 大問1", title: "短文の語句 空所補充", desc: "次の(15問の)文の(　)に入れるのに最も適切なものを 1〜4 の中から一つ選びなさい。", items: p1 },
      { key: "p2", label: "筆記 大問2", title: "会話文の 空所補充", desc: "次の会話文の(　)に入れるのに最も適切なものを 1〜4 の中から一つ選びなさい。", items: p2 },
      { key: "p3", label: "筆記 大問3", title: "日本文付き短文の 語句整序", desc: "日本文の意味を表すように①〜⑤を並べかえ、2番目と4番目にくるものの最も適切な組合せを 1〜4 の中から一つ選びなさい。\n※文のはじめにくる語も小文字になっています。", items: p3 },
      { key: "p4", label: "筆記 大問4", title: "長文の内容 一致選択", desc: "掲示・Eメール・長文を読み、質問に対する答えとして最も適切なものを 1〜4 の中から一つ選びなさい。", items: p4 },
      { key: "l1", label: "リスニング 第1部", title: "会話の応答文 選択", desc: "🔊ボタンで会話と応答の選択肢(1〜3)を聞き、最も適切な応答を選びなさい。\n※選択肢は音声のみで、画面には表示されません。\n※本番では英文は2回読まれます。何度でも再生できます。", items: l1 },
      { key: "l2", label: "リスニング 第2部", title: "会話の内容 一致選択", desc: "🔊ボタンで会話と質問を聞き、その答えとして最も適切なものを 1〜4 の中から一つ選びなさい。\n※本番では英文は2回読まれます。何度でも再生できます。", items: l2 },
      { key: "l3", label: "リスニング 第3部", title: "文の内容 一致選択", desc: "🔊ボタンで英文と質問を聞き、その答えとして最も適切なものを 1〜4 の中から一つ選びなさい。\n※本番では英文は2回読まれます。何度でも再生できます。", items: l3 }
    ];
  }

  saveJSON(KEY_USED, used);
  return { sections, resetHappened };
}

/* ===================== 画面制御 ===================== */
const App = {
  exam: null,          // sections
  flat: [],            // 全問題(フラット) {secIdx, idxInSec, item}
  answers: [],         // 選択インデックス(null=未回答)
  mode: "full",         // "full" | "mini"
  cur: 0,
  startTime: 0,
  timerId: null,

  show(screenId) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    $(screenId).classList.add("active");
    window.scrollTo(0, 0);
  },

  /* ---------- ホーム ---------- */
  renderHome() {
    TTS.stop();
    clearInterval(this.timerId);
    const remain = remainingSets();
    $("remain-info").textContent = remain > 0 ? `あと${remain}回分` : "一巡済み(自動で再出題)";
    const hist = loadJSON(KEY_HISTORY, []);
    const box = $("history-box");
    if (hist.length) {
      box.innerHTML = "<h3>これまでの成績</h3>" + hist.slice(-5).reverse().map(h =>
        `<div class="history-item"><span><span class="mode-tag ${h.mode === "mini" ? "mini" : ""}">${h.mode === "mini" ? "ミニ" : "フル"}</span>${h.date}</span><span class="score">${h.score} / ${h.total}(${h.pct}%)</span></div>`
      ).join("");
    } else {
      box.innerHTML = "";
    }

    const progress = loadJSON(KEY_PROGRESS, null);
    const banner = $("resume-banner");
    if (progress) {
      const modeLabel = progress.mode === "mini" ? "ミニテスト" : "フル模擬試験";
      const total = progress.exam.reduce((s, sec) => s + sec.items.length, 0);
      $("resume-detail").textContent = `${modeLabel}・${progress.cur + 1} / ${total} 問目まで進行中`;
      banner.style.display = "";
    } else {
      banner.style.display = "none";
    }

    this.show("screen-home");
  },

  /* ---------- 進行状況の保存・再開 ---------- */
  persist() {
    if (!this.exam) return;
    saveJSON(KEY_PROGRESS, {
      mode: this.mode,
      exam: this.exam,
      answers: this.answers,
      cur: this.cur,
      elapsedMs: Date.now() - this.startTime
    });
  },

  clearProgress() {
    localStorage.removeItem(KEY_PROGRESS);
  },

  resumeExam() {
    const p = loadJSON(KEY_PROGRESS, null);
    if (!p) return;
    this.exam = p.exam;
    this.mode = p.mode;
    this.flat = [];
    this.exam.forEach((sec, si) => sec.items.forEach((item, qi) => this.flat.push({ secIdx: si, idxInSec: qi, item })));
    this.answers = p.answers;
    this.cur = Math.min(p.cur, this.flat.length - 1);
    this.startTime = Date.now() - p.elapsedMs;
    clearInterval(this.timerId);
    this.timerId = setInterval(() => this.tickTimer(), 1000);
    this.show("screen-question");
    this.renderQuestion();
  },

  discardProgress() {
    if (!confirm("中断中のテストを破棄しますか?")) return;
    this.clearProgress();
    this.renderHome();
  },

  suspend() {
    if (!confirm("テストを中断してホームに戻りますか?続きから再開できます。")) return;
    this.persist();
    TTS.stop();
    clearInterval(this.timerId);
    this.renderHome();
  },

  /* ---------- 試験開始 ---------- */
  startExam(mode) {
    if (loadJSON(KEY_PROGRESS, null) && !confirm("中断中のテストがあります。破棄して新しく始めますか?")) return;
    this.clearProgress();
    const { sections, resetHappened } = buildExam(mode);
    this.exam = sections;
    this.mode = mode;
    this.flat = [];
    sections.forEach((sec, si) => sec.items.forEach((item, qi) => this.flat.push({ secIdx: si, idxInSec: qi, item })));
    this.answers = new Array(this.flat.length).fill(null);
    this.cur = 0;
    this.startTime = Date.now();
    clearInterval(this.timerId);
    this.timerId = setInterval(() => this.tickTimer(), 1000);
    if (resetHappened) alert("問題プールを一巡したため、出題履歴をリセットして再出題します。");
    this.persist();
    this.showSectionCover(0);
  },

  tickTimer() {
    const s = Math.floor((Date.now() - this.startTime) / 1000);
    $("q-timer").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  },

  showSectionCover(secIdx) {
    TTS.stop();
    const sec = this.exam[secIdx];
    $("sec-label").textContent = sec.label;
    $("sec-title").textContent = sec.title;
    $("sec-desc").textContent = sec.desc + `\n\n問題数:${sec.items.length}問`;
    $("btn-sec-start").onclick = () => { this.show("screen-question"); this.renderQuestion(); };
    this.show("screen-section");
  },

  /* ---------- 問題表示 ---------- */
  renderQuestion() {
    TTS.stop();
    const { secIdx, idxInSec, item } = this.flat[this.cur];
    const sec = this.exam[secIdx];
    $("q-progress-text").textContent = `${sec.label}(${idxInSec + 1}/${sec.items.length})`;
    $("q-progress-fill").style.width = `${((this.cur + 1) / this.flat.length) * 100}%`;

    const body = $("q-body");
    body.innerHTML = "";
    body.scrollTop = 0;

    const qNumEl = document.createElement("div");
    qNumEl.className = "q-number";
    qNumEl.textContent = `問題 ${this.cur + 1} / ${this.flat.length}`;
    body.appendChild(qNumEl);

    if (item.type === "p1" || item.type === "p2") this.renderTextQ(body, item);
    else if (item.type === "p3") this.renderArrangeQ(body, item);
    else if (item.type === "p4") this.renderReadingQ(body, item);
    else this.renderListeningQ(body, item);

    $("btn-prev").disabled = this.cur === 0;
    $("btn-next").textContent = this.cur === this.flat.length - 1 ? "採点する ✓" : "次へ →";
  },

  choiceButtons(body, texts, numLabels) {
    const wrap = document.createElement("div");
    wrap.className = "choices";
    texts.forEach((txt, i) => {
      const btn = document.createElement("button");
      btn.className = "choice" + (this.answers[this.cur] === i ? " selected" : "");
      btn.innerHTML = `<span class="c-num">${numLabels ? numLabels[i] : i + 1}</span><span>${txt}</span>`;
      btn.onclick = () => {
        this.answers[this.cur] = i;
        wrap.querySelectorAll(".choice").forEach((b, bi) => b.classList.toggle("selected", bi === i));
        this.persist();
      };
      wrap.appendChild(btn);
    });
    body.appendChild(wrap);
  },

  renderTextQ(body, item) {
    const stem = document.createElement("div");
    stem.className = "q-stem";
    stem.innerHTML = item.data.q.split("\n").map(l => `<div class="dialog-line">${l.replace("(　)", '<span class="blank">(　　)</span>')}</div>`).join("");
    body.appendChild(stem);
    this.choiceButtons(body, item.data.choices);
  },

  renderArrangeQ(body, item) {
    const d = item.data;
    const stem = document.createElement("div");
    stem.className = "q-stem";
    stem.innerHTML = `<div class="q-ja">${d.ja}</div>`;
    body.appendChild(stem);

    const hint = document.createElement("div");
    hint.className = "dnd-hint";
    hint.textContent = "タイルをドラッグ、またはタップして2つ選ぶと入れ替えられます。正しい語順に並べかえよう。";
    body.appendChild(hint);

    const wrap = document.createElement("div");
    wrap.className = "dnd-tiles";
    body.appendChild(wrap);

    const frame = document.createElement("div");
    frame.className = "sentence-frame-live";
    body.appendChild(frame);

    // currentOrder[スロット位置] = pieces配列のインデックス。既存の回答があれば復元、なければ与えられた順(①②③④⑤)。
    const saved = this.answers[this.cur];
    let currentOrder = Array.isArray(saved) ? [...saved] : [0, 1, 2, 3, 4];
    let tapSelected = null;
    let dragging = null;
    let justDragged = false;

    const renderTiles = () => {
      wrap.innerHTML = "";
      currentOrder.forEach((pieceIdx, slotIdx) => {
        const tile = document.createElement("div");
        tile.className = "dnd-tile" + (tapSelected === slotIdx ? " picked" : "");
        tile.dataset.slot = slotIdx;
        tile.innerHTML = `<span class="circ">${CIRC[pieceIdx]}</span>${d.pieces[pieceIdx]}`;
        wrap.appendChild(tile);
        attachHandlers(tile, slotIdx);
      });
      frame.textContent = `${d.lead ? d.lead + " " : ""}` +
        currentOrder.map(pieceIdx => d.pieces[pieceIdx]).join(" ") + ` ${d.tail}`;
    };

    const swap = (i, j) => {
      tapSelected = null;
      if (i === j) { renderTiles(); return; }
      [currentOrder[i], currentOrder[j]] = [currentOrder[j], currentOrder[i]];
      this.answers[this.cur] = [...currentOrder];
      this.persist();
      renderTiles();
    };

    const attachHandlers = (tile, slotIdx) => {
      tile.addEventListener("click", () => {
        if (justDragged) { justDragged = false; return; }
        if (tapSelected === null) { tapSelected = slotIdx; renderTiles(); }
        else swap(tapSelected, slotIdx);
      });

      tile.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        dragging = { fromSlot: slotIdx, tile, startX: e.clientX, startY: e.clientY };
        tile.setPointerCapture(e.pointerId);
        tile.classList.add("dragging");
      });

      tile.addEventListener("pointermove", (e) => {
        if (!dragging || dragging.tile !== tile) return;
        e.preventDefault();
        const dx = e.clientX - dragging.startX;
        const dy = e.clientY - dragging.startY;
        tile.style.transform = `translate(${dx}px, ${dy}px)`;
        const others = [...wrap.children].filter(t => t !== tile);
        const hovered = others.find(o => {
          const r = o.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        });
        others.forEach(o => o.classList.toggle("drop-target", o === hovered));
      });

      const endDrag = (e) => {
        if (!dragging || dragging.tile !== tile) return;
        const from = dragging.fromSlot;
        const others = [...wrap.children].filter(t => t !== tile);
        const dropTarget = others.find(o => {
          const r = o.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        });
        const moved = Math.abs(e.clientX - dragging.startX) > 6 || Math.abs(e.clientY - dragging.startY) > 6;
        dragging = null;
        justDragged = moved;
        tile.classList.remove("dragging");
        tile.style.transform = "";
        others.forEach(o => o.classList.remove("drop-target"));
        if (moved && dropTarget) swap(from, Number(dropTarget.dataset.slot));
      };
      tile.addEventListener("pointerup", endDrag);
      tile.addEventListener("pointercancel", endDrag);
    };

    renderTiles();
  },

  renderReadingQ(body, item) {
    const pas = document.createElement("div");
    pas.className = "passage";
    pas.textContent = item.passage.passage;
    body.appendChild(pas);
    const stem = document.createElement("div");
    stem.className = "q-stem";
    stem.textContent = item.data.q;
    body.appendChild(stem);
    this.choiceButtons(body, item.data.choices);
  },

  renderListeningQ(body, item) {
    const box = document.createElement("div");
    box.className = "listen-box";
    const scene = item.type === "l1"
      ? `<div class="listen-scene">${item.data.scene}</div><div class="listen-scene-desc">${item.data.sceneJa}</div>`
      : `<div class="listen-scene">🎧</div>`;
    box.innerHTML = scene;
    const btn = document.createElement("button");
    btn.className = "btn-primary inline";
    btn.innerHTML = "🔊 音声を再生";
    btn.onclick = () => TTS.playSeq(buildSeq(item), btn);
    box.appendChild(btn);
    const hint = document.createElement("div");
    hint.className = "listen-hint";
    hint.textContent = item.type === "l1"
      ? "会話のあと、応答の選択肢 1〜3 が読まれます(何度でも再生可)"
      : "英文のあとに質問(Question)が読まれます(何度でも再生可)";
    box.appendChild(hint);
    body.appendChild(box);

    if (item.type === "l1") {
      this.choiceButtons(body, ["(音声の 1 番)", "(音声の 2 番)", "(音声の 3 番)"]);
    } else {
      const qEl = document.createElement("div");
      qEl.className = "q-stem";
      qEl.textContent = "(質問は音声で読まれます)";
      qEl.style.color = "var(--gray)";
      qEl.style.fontSize = "0.85rem";
      body.appendChild(qEl);
      this.choiceButtons(body, item.data.choices);
    }
  },

  /* ---------- ナビゲーション ---------- */
  next() {
    if (this.cur === this.flat.length - 1) {
      const unanswered = this.answers.filter(a => a === null).length;
      if (unanswered > 0 && !confirm(`未回答が ${unanswered} 問あります。採点しますか?`)) return;
      this.finish();
      return;
    }
    const nextIdx = this.cur + 1;
    const crossing = this.flat[nextIdx].secIdx !== this.flat[this.cur].secIdx;
    this.cur = nextIdx;
    this.persist();
    if (crossing) this.showSectionCover(this.flat[nextIdx].secIdx);
    else this.renderQuestion();
  },

  prev() {
    if (this.cur === 0) return;
    this.cur--;
    this.persist();
    this.show("screen-question");
    this.renderQuestion();
  },

  /* ---------- 採点・結果 ---------- */
  isCorrect(item, ans) {
    if (item.type === "p3") {
      return Array.isArray(ans) && ans[1] === item.data.order[1] && ans[3] === item.data.order[3];
    }
    return ans === item.data.answer;
  },

  miniTier(pct) {
    if (pct >= 90) return { emoji: "🌟", label: "素晴らしい正答率です!", comment: "本番の英検4級でも十分合格圏に入る実力です。フル模擬試験にもぜひ挑戦してみましょう。" };
    if (pct >= 70) return { emoji: "😊", label: "良い調子です!", comment: "合格ラインの目安(正答率62%前後)を超えています。この調子でフル模擬試験も試してみましょう。" };
    if (pct >= 50) return { emoji: "🙂", label: "もう一息です", comment: "基礎はできています。間違えた問題の解説を読んで復習すれば、合格ラインが見えてきます。" };
    return { emoji: "📚", label: "これから伸びしろあり", comment: "まずは解説を読んで、基礎的な単語や表現から復習してみましょう。" };
  },

  finish() {
    TTS.stop();
    clearInterval(this.timerId);
    this.clearProgress();
    const secResults = this.exam.map(() => ({ correct: 0, total: 0 }));
    this.flat.forEach((f, i) => {
      secResults[f.secIdx].total++;
      if (this.isCorrect(f.item, this.answers[i])) secResults[f.secIdx].correct++;
    });
    const total = this.flat.length;
    const score = secResults.reduce((s, r) => s + r.correct, 0);
    const pct = Math.round((score / total) * 100);

    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    const timeStr = `${Math.floor(elapsed / 60)}分${elapsed % 60}秒`;

    const hist = loadJSON(KEY_HISTORY, []);
    const d = new Date();
    hist.push({ date: `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, score, total, pct, mode: this.mode });
    saveJSON(KEY_HISTORY, hist);

    const wrap = $("result-wrap");
    if (this.mode === "mini") {
      const tier = this.miniTier(pct);
      wrap.innerHTML = `
        <div class="result-hero">
          <div class="r-judge mini">${tier.emoji} ${tier.label}</div>
          <div class="score-circle"><span class="big-num">${score}</span><span class="denom">/ ${total} 問正解(${pct}%)</span></div>
          <div class="result-note">所要時間 ${timeStr} ・ ミニテスト(10問)の実力診断です</div>
        </div>
        <div class="mini-comment">${tier.comment}</div>
        <button id="btn-review" class="btn-primary big">答え合わせ・解説を見る</button>
        <button id="btn-home" class="btn-text">ホームに戻る</button>
      `;
    } else {
      const pass = pct >= 62;
      wrap.innerHTML = `
        <div class="result-hero">
          <div class="r-judge ${pass ? "pass" : "fail"}">${pass ? "🎉 合格圏です!" : "💪 もう少し!"}</div>
          <div class="score-circle"><span class="big-num">${score}</span><span class="denom">/ ${total} 問正解(${pct}%)</span></div>
          <div class="result-note">所要時間 ${timeStr} ・ 合格の目安は正答率62%前後です</div>
        </div>
        <div class="sec-scores">
          ${this.exam.map((sec, i) => `<div class="sec-score-row"><span>${sec.label} ${sec.title}</span><span class="val">${secResults[i].correct} / ${secResults[i].total}</span></div>`).join("")}
        </div>
        <button id="btn-review" class="btn-primary big">答え合わせ・解説を見る</button>
        <button id="btn-home" class="btn-text">ホームに戻る</button>
      `;
    }
    $("btn-review").onclick = () => this.renderReview();
    $("btn-home").onclick = () => this.renderHome();
    this.show("screen-result");
  },

  /* ---------- 見直し ---------- */
  renderReview() {
    TTS.stop();
    const body = $("review-body");
    body.innerHTML = "";
    this.flat.forEach((f, i) => {
      const item = f.item;
      const yourIdx = this.answers[i];
      const ok = this.isCorrect(item, yourIdx);

      const div = document.createElement("div");
      div.className = "review-item";

      let stemHtml = "", scriptHtml = "", choicesTxt = null, expl = "";
      const okIdx = item.data.answer;
      if (item.type === "p1" || item.type === "p2") {
        stemHtml = item.data.q; choicesTxt = item.data.choices; expl = item.data.expl;
      } else if (item.type === "p3") {
        const d = item.data;
        const sentence = (order) => `${d.lead ? d.lead + " " : ""}${order.map(pi => d.pieces[pi]).join(" ")} ${d.tail}`;
        stemHtml = d.ja;
        expl = d.expl;
        const answerHtml = `
          <div><span class="ok-txt">正解:</span> ${sentence(d.order)}</div>
          ${!ok ? `<div><span class="ng-txt">あなたの並べた文:</span> ${Array.isArray(yourIdx) ? sentence(yourIdx) : "(未回答)"}</div>` : ""}
        `;
        div.innerHTML = `
          <div class="rv-head"><span class="rv-mark ${ok ? "ok" : "ng"}">${ok ? "○" : "×"}</span><span class="rv-qnum">問題 ${i + 1}(${this.exam[f.secIdx].label})</span></div>
          <div class="rv-stem">${stemHtml}</div>
          <div class="rv-answer">${answerHtml}</div>
          <div class="rv-expl">${expl}</div>
        `;
        body.appendChild(div);
        return;
      } else if (item.type === "p4") {
        stemHtml = `【${item.passage.title}】\n${item.data.q}`;
        choicesTxt = item.data.choices; expl = item.data.expl;
      } else if (item.type === "l1") {
        stemHtml = `${item.data.scene} ${item.data.sceneJa}`;
        scriptHtml = item.data.script.map(l => l.t).join("\n") + "\n---\n" + item.data.options.map((o, oi) => `${oi + 1}. ${o}`).join("\n");
        choicesTxt = item.data.options.map((o, oi) => `${oi + 1}. ${o}`);
        expl = item.data.ja;
      } else if (item.type === "l2") {
        stemHtml = item.data.question;
        scriptHtml = item.data.script.map(l => l.t).join("\n");
        choicesTxt = item.data.choices; expl = item.data.ja;
      } else {
        stemHtml = item.data.question;
        scriptHtml = item.data.text;
        choicesTxt = item.data.choices; expl = item.data.ja;
      }

      div.innerHTML = `
        <div class="rv-head"><span class="rv-mark ${ok ? "ok" : "ng"}">${ok ? "○" : "×"}</span><span class="rv-qnum">問題 ${i + 1}(${this.exam[f.secIdx].label})</span></div>
        <div class="rv-stem">${stemHtml}</div>
        ${scriptHtml ? `<div class="rv-script">${scriptHtml}</div>` : ""}
        <div class="rv-answer">
          <div><span class="ok-txt">正解:</span> ${choicesTxt[okIdx]}</div>
          ${!ok ? `<div><span class="ng-txt">あなたの回答:</span> ${yourIdx === null ? "(未回答)" : choicesTxt[yourIdx]}</div>` : ""}
        </div>
        <div class="rv-expl">${expl}</div>
      `;

      if (item.type === "l1" || item.type === "l2" || item.type === "l3") {
        const sp = document.createElement("button");
        sp.className = "btn-outline inline sm";
        sp.textContent = "🔊 音声をもう一度聞く";
        sp.onclick = () => TTS.playSeq(buildSeq(item), sp);
        div.insertBefore(sp, div.querySelector(".rv-answer"));
      }
      body.appendChild(div);
    });
    this.show("screen-review");
  }
};

/* ===================== 初期化 ===================== */
document.addEventListener("DOMContentLoaded", () => {
  TTS.init();
  $("btn-start-full").onclick = () => App.startExam("full");
  $("btn-start-mini").onclick = () => App.startExam("mini");
  $("btn-resume").onclick = () => App.resumeExam();
  $("btn-resume-discard").onclick = () => App.discardProgress();
  $("btn-suspend").onclick = () => App.suspend();
  $("btn-prev").onclick = () => App.prev();
  $("btn-next").onclick = () => App.next();
  $("btn-review-back").onclick = () => App.show("screen-result");
  $("btn-reset").onclick = () => {
    if (confirm("出題履歴と成績をすべてリセットしますか?")) {
      localStorage.removeItem(KEY_USED);
      localStorage.removeItem(KEY_HISTORY);
      localStorage.removeItem(KEY_PROGRESS);
      App.renderHome();
    }
  };
  App.renderHome();
});
