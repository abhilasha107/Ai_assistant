(() => {
"use strict";
/* ---------- data ---------- */
const SUBJECTS = [
  {id:"math", name:"Mathematics", c:"#2F5BEA", starters:["Explain the Pythagoras theorem with an example","Solve 3x + 7 = 22 step by step","Why is any number to the power 0 equal to 1?"]},
  {id:"phy", name:"Physics", c:"#7A4DE0", starters:["What is the difference between speed and velocity?","Explain Newton's third law with daily-life examples","How does a convex lens form an image?"]},
  {id:"chem", name:"Chemistry", c:"#0F9C8C", starters:["Balance: Fe + O2 → Fe2O3","What is the difference between an acid and a base?","Explain covalent bonding simply"]},
  {id:"bio", name:"Biology", c:"#1E8A5A", starters:["How does photosynthesis work?","Explain the parts of a cell","What is the role of the heart in circulation?"]},
  {id:"eng", name:"English", c:"#D2412A", starters:["Check my grammar: 'She don't like apples'","Explain active vs passive voice","Help me write a formal letter to my principal"]},
  {id:"hin", name:"Hindi", c:"#E07A1F", starters:["संज्ञा के भेद समझाइए","'परिश्रम का महत्व' पर निबंध की रूपरेखा","मुहावरे और लोकोक्ति में अंतर बताइए"]},
  {id:"hist", name:"History", c:"#9C6B2F", starters:["Causes of the Revolt of 1857","Summarise the French Revolution in 5 points","Who was Ashoka and why is he important?"]},
  {id:"geo", name:"Geography", c:"#2C8FC2", starters:["How are monsoons formed?","Explain the types of rocks","What causes earthquakes?"]},
  {id:"civ", name:"Civics & Economics", c:"#B5427A", starters:["What are Fundamental Rights?","Explain demand and supply simply","How is a bill passed in Parliament?"]},
  {id:"cs", name:"Computer Science", c:"#3B4A6B", starters:["Explain loops in Python with an example","What's the difference between HTML and CSS?","What is an algorithm?"]},
  {id:"ai", name:"AI & Cybersecurity", c:"#5E6AD2", starters:["What is machine learning, simply?","How do phishing attacks work and how to stay safe?","What is a strong password?"]},
  {id:"gk", name:"General / Other", c:"#6B7280", starters:["Help me make a study timetable for exams","How should I revise a chapter effectively?","Explain any topic I ask, simply"]}
];
const GRADES = ["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6","Class 7","Class 8","Class 9","Class 10","Class 11","Class 12","College"];
const MODES = [
  {id:"explain", name:"Explain", rule:"Explain clearly with a simple example, then a one-line summary."},
  {id:"steps", name:"Step by step", rule:"Solve or explain in numbered steps, showing the working for each step, then state the final answer clearly."},
  {id:"hint", name:"Hint only", rule:"Do NOT give the final answer. Give one helpful hint or guiding question so the student can try themselves. If they try, tell them if they are on track."},
  {id:"check", name:"Check my answer", rule:"The student is sharing their own answer or work. Check it, point out exactly what is right and what is wrong, and show the correction kindly."},
  {id:"eli5", name:"Explain like I'm 10", rule:"Explain using very simple words and a fun everyday analogy. Keep it short."}
];

/* ---------- state ---------- */
const store = {
  get(k, d){ try { const v = localStorage.getItem("sahayak:"+k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v){ try { localStorage.setItem("sahayak:"+k, JSON.stringify(v)); } catch {} }
};
const S = {
  subject: store.get("subject","math"),
  grade: store.get("grade","Class 8"),
  board: store.get("board","CBSE"),
  lang: store.get("lang","English"),
  mode: "explain",
  turns: [], // {role, content, img?}
  example: true
};
let sample = null, canImages = false, attached = null;

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const subj = () => SUBJECTS.find(s => s.id === S.subject) || SUBJECTS[0];

/* ---------- tiny markdown ---------- */
function md(src){
  const blocks = [];
  src = String(src).replace(/```(\w*)\n?([\s\S]*?)```/g, (_, l, code) => { blocks.push(code); return "\u0000" + (blocks.length-1) + "\u0000"; });
  const inline = t => esc(t)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/==([^=]+)==/g, "<mark>$1</mark>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  const out = []; let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of src.split("\n")) {
    const line = raw.trimEnd();
    let m;
    if (/^\u0000\d+\u0000$/.test(line.trim())) { close(); const i = +line.trim().slice(1,-1); out.push(`<pre><code>${esc(blocks[i])}</code></pre>`); continue; }
    if ((m = line.match(/^(#{1,4})\s+(.*)/))) { close(); const lv = m[1].length <= 2 ? 3 : 4; out.push(`<h${lv}>${inline(m[2])}</h${lv}>`); continue; }
    if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; } out.push(`<li>${inline(m[1])}</li>`); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; } out.push(`<li>${inline(m[1])}</li>`); continue; }
    if (!line.trim()) { close(); continue; }
    close(); out.push(`<p>${inline(line)}</p>`);
  }
  close();
  return out.join("");
}

/* ---------- rail ---------- */
function renderRail(){
  const box = $("#subjects"); box.textContent = "";
  for (const s of SUBJECTS) {
    const b = document.createElement("button");
    b.className = "subj"; b.type = "button"; b.setAttribute("aria-pressed", String(s.id === S.subject));
    b.innerHTML = `<span class="sw" style="background:${s.c}"></span>`; b.append(s.name);
    b.onclick = () => { S.subject = s.id; store.set("subject", s.id); renderRail(); renderStarters(); updatePill(); };
    box.append(b);
  }
}
function fillSelect(el, opts, val){ el.textContent=""; for (const o of opts){ const op=document.createElement("option"); op.textContent=o; el.append(op);} el.value = val; }
fillSelect($("#grade"), GRADES, S.grade);
$("#board").value = S.board; $("#lang").value = S.lang;
$("#grade").onchange = e => { S.grade = e.target.value; store.set("grade", S.grade); updatePill(); };
$("#board").onchange = e => { S.board = e.target.value; store.set("board", S.board); };
$("#lang").onchange = e => { S.lang = e.target.value; store.set("lang", S.lang); };
function updatePill(){ $("#ctxPill").textContent = `${subj().name} · ${S.grade}`; }

/* ---------- tabs ---------- */
const VIEWS = ["tutor","quiz","cards","plan"];
function show(v){
  if (!VIEWS.includes(v)) v = "tutor";
  document.querySelectorAll("nav.tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.view === v)));
  VIEWS.forEach(x => $("#view-"+x).hidden = x !== v);
}
document.querySelectorAll("nav.tabs button").forEach(b => b.onclick = () => { location.hash = b.dataset.view; show(b.dataset.view); });
addEventListener("hashchange", () => show(location.hash.slice(1)));
show(location.hash.slice(1));

/* ---------- context for prompts ---------- */
function ctx(){
  return `You are Sahayak, a patient, encouraging school teaching assistant.
Student context: ${S.grade}, ${S.board} curriculum, subject: ${subj().name}.
Write your answer in ${S.lang}. Match the vocabulary and depth to ${S.grade}.
Formatting: short paragraphs, "- " bullet lists or "1. " numbered steps, **bold** for key terms, ==text== to highlight the single most important idea. Write maths in plain text (e.g. x^2, sqrt(2), 3/4). No tables. No HTML.
Stay safe and age-appropriate. If a question is unrelated to learning, gently steer back to studies.`;
}
function errCopy(e){
  switch (e && e.code) {
    case "not_granted": case "sampling_disabled": case "not_declared": case "capability_disabled": case "capability_removed":
      return "AI help isn't allowed in this view. Allow Claude for this page to use it.";
    case "rate_limited": return e.reason === "usage_limit" ? "You've reached your Claude usage limit. Try again later." : "Too many requests at once. Wait a moment and try again.";
    case "session_expired": return "Please sign in to Claude again.";
    case "refused": return "The AI couldn't answer that. Try rephrasing the question.";
    case "invalid_json": return "The AI's answer came back in the wrong shape. Press the button to try again.";
    case "prompt_too_large": return "That's too long. Shorten the text or start a new conversation.";
    case "image_rejected": return "That image couldn't be used. Try a JPG or PNG photo.";
    default: return "Something went wrong reaching the AI. Try again.";
  }
}
const HARD = new Set(["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"]);
function aiOff(msg){
  sample = null;
  $("#aiStatus").innerHTML = `<span class="dot off"></span><b>AI unavailable</b><br>`; $("#aiStatus").append(msg || "AI is not connected. Examples are shown.");
  ["#sendBtn","#quizBtn","#cardBtn","#planBtn"].forEach(s => $(s).disabled = true);
  $("#photoBtn").hidden = true;
}

/* ---------- tutor ---------- */
function renderModes(){
  const box = $("#modes"); box.textContent = "";
  for (const m of MODES) {
    const b = document.createElement("button"); b.type="button"; b.className="mode"; b.textContent=m.name;
    b.setAttribute("aria-pressed", String(m.id === S.mode));
    b.onclick = () => { S.mode = m.id; renderModes(); };
    box.append(b);
  }
}
function renderStarters(){
  const box = $("#starters"); box.textContent = "";
  for (const q of subj().starters) {
    const b = document.createElement("button"); b.type="button"; b.className="starter"; b.textContent=q;
    b.onclick = () => { $("#ask").value = q; $("#ask").focus(); autosize(); };
    box.append(b);
  }
}
function addMsg(role, html, imgUrl){
  const m = document.createElement("div"); m.className = "msg " + (role === "user" ? "me" : "ai");
  m.innerHTML = `<div class="av" aria-hidden="true">${role === "user" ? "You" .slice(0,1) : "स"}</div><div class="bubble"></div>`;
  const bub = m.querySelector(".bubble");
  if (imgUrl) { const im = document.createElement("img"); im.src = imgUrl; im.alt = "Attached question photo"; bub.append(im); }
  const body = document.createElement("div"); body.innerHTML = html; bub.append(body);
  $("#chat").append(m); $("#chat").scrollTop = $("#chat").scrollHeight;
  return body;
}
function renderExample(){
  $("#chat").textContent = "";
  const tag = document.createElement("div"); tag.innerHTML = `<span class="example-tag">Example conversation</span>`; $("#chat").append(tag);
  addMsg("user", md("Solve 3x + 7 = 22 step by step"));
  addMsg("ai", md(`Let's find **x** together.

1. Start with the equation: 3x + 7 = 22
2. Subtract 7 from both sides: 3x = 22 - 7 = 15
3. Divide both sides by 3: x = 15 / 3 = 5
4. Check: 3(5) + 7 = 15 + 7 = 22 ✔

==Whatever you do to one side of an equation, do the same to the other side.==

**Answer:** x = 5. Want to try one yourself? Solve 4x - 5 = 19.`));
}
function autosize(){ const t = $("#ask"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 180) + "px"; }
$("#ask").addEventListener("input", autosize);
$("#ask").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#composer").requestSubmit(); } });

$("#photo").onchange = e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  attached = f; const url = URL.createObjectURL(f);
  const chip = $("#attachChip"); chip.hidden = false; chip.textContent = "";
  const im = document.createElement("img"); im.src = url; im.alt = "";
  const x = document.createElement("button"); x.type="button"; x.className="btn ghost small"; x.textContent="Remove";
  x.onclick = () => { attached = null; chip.hidden = true; $("#photo").value = ""; };
  chip.append(im, document.createTextNode(f.name), x);
};

let chatCtl = null;
$("#stopBtn").onclick = () => chatCtl && chatCtl.abort();
$("#clearChat").onclick = () => { chatCtl && chatCtl.abort(); S.turns = []; S.example = false; $("#chat").textContent = ""; addMsg("ai", md(`Hi! I'm Sahayak. Ask me anything in **${subj().name}** for ${S.grade}.`)); };

$("#composer").addEventListener("submit", async e => {
  e.preventDefault();
  const text = $("#ask").value.trim();
  if ((!text && !attached) || !sample) return;
  if (S.example) { S.example = false; $("#chat").textContent = ""; }
  const img = attached; const imgUrl = img ? URL.createObjectURL(img) : null;
  const content = (text || "Please help me with the question in this photo.") + (img ? "\n\n[The student attached a photo of their question.]" : "");
  addMsg("user", md(text || "(photo)"), imgUrl);
  $("#ask").value = ""; autosize(); attached = null; $("#attachChip").hidden = true; $("#photo").value = "";
  const mode = MODES.find(m => m.id === S.mode);
  S.turns.push({role:"user", content: `[Help style: ${mode.name}. ${mode.rule}]\n\n${content}`});
  while (S.turns.length > 16) S.turns.shift();
  if (S.turns[0].role !== "user") S.turns.shift();
  const body = addMsg("ai", `<p class="thinking">Thinking…</p>`);
  chatCtl = new AbortController();
  $("#sendBtn").hidden = true; $("#stopBtn").hidden = false;
  try {
    const opts = { cache:false, signal: chatCtl.signal, onText: ({text}) => { body.innerHTML = md(text); $("#chat").scrollTop = $("#chat").scrollHeight; } };
    if (img) opts.images = [img];
    const res = await sample([{role:"user", content: ctx() + "\n\nThe conversation follows."}, ...S.turns], opts);
    body.innerHTML = md(res.text);
    if (res.truncated) body.insertAdjacentHTML("beforeend", `<p class="note">Cut short. Ask me to continue.</p>`);
    S.turns.push({role:"assistant", content: res.text});
  } catch (err) {
    if (err.code === "cancelled") { body.innerHTML = err.text ? md(err.text) : `<p class="note">Stopped.</p>`; if (err.text) S.turns.push({role:"assistant", content: err.text}); }
    else { body.innerHTML = (err.text && err.code !== "refused" ? md(err.text) : "") + `<p class="err">${esc(errCopy(err))}</p>`; S.turns.pop(); if (HARD.has(err.code)) aiOff(errCopy(err)); }
  } finally {
    $("#sendBtn").hidden = false; $("#stopBtn").hidden = true; chatCtl = null;
  }
});

/* ---------- quiz ---------- */
const EX_QUIZ = [
  {q:"What is the value of x in 2x + 5 = 17?", options:["5","6","7","11"], answer:1, explanation:"Subtract 5: 2x = 12. Divide by 2: x = 6."},
  {q:"Which of these is a linear equation in one variable?", options:["x^2 + 1 = 5","2x + 3y = 7","5x - 2 = 13","xy = 4"], answer:2, explanation:"It has only one variable (x) and its highest power is 1."},
  {q:"If 3(x - 2) = 12, then x = ?", options:["2","4","6","8"], answer:2, explanation:"Divide by 3: x - 2 = 4, so x = 6."},
  {q:"The sum of two consecutive numbers is 41. The smaller number is:", options:["19","20","21","22"], answer:1, explanation:"x + (x + 1) = 41 gives 2x = 40, so x = 20."},
  {q:"Solve: x/4 = 3", options:["3/4","7","12","4/3"], answer:2, explanation:"Multiply both sides by 4: x = 12."}
];
function renderQuiz(qs, isExample){
  const out = $("#quizOut"); out.textContent = "";
  if (isExample) out.insertAdjacentHTML("beforeend", `<p style="margin:18px 0 0"><span class="example-tag">Example quiz</span></p>`);
  const list = document.createElement("div"); list.className = "qlist"; out.append(list);
  let answered = 0, right = 0;
  const score = document.createElement("div"); score.className = "score";
  score.innerHTML = `<b>0/${qs.length}</b><div class="bar"><i></i></div><span class="note">Answer all questions to see your score.</span>`;
  qs.forEach((q, i) => {
    const card = document.createElement("div"); card.className = "q";
    card.innerHTML = `<span class="num">Q${i+1} of ${qs.length}</span><h4></h4><div class="opts"></div>`;
    card.querySelector("h4").textContent = q.q;
    const opts = card.querySelector(".opts");
    q.options.forEach((o, j) => {
      const b = document.createElement("button"); b.type="button"; b.className="opt";
      b.innerHTML = `<span class="k">${"ABCD"[j]}</span><span></span>`; b.lastChild.textContent = o;
      b.onclick = () => {
        opts.querySelectorAll("button").forEach((x, k) => { x.disabled = true; if (k === q.answer) x.classList.add("right"); });
        if (j !== q.answer) b.classList.add("wrong"); else right++;
        answered++;
        const ex = document.createElement("p"); ex.className="explain"; ex.textContent = (j === q.answer ? "Correct. " : "Not quite. ") + (q.explanation || ""); card.append(ex);
        score.querySelector("b").textContent = `${right}/${qs.length}`;
        score.querySelector("i").style.width = (right/qs.length*100) + "%";
        if (answered === qs.length) score.querySelector(".note").textContent = right === qs.length ? "Perfect score! 🎉" : right >= qs.length*0.6 ? "Good work. Review the ones you missed." : "Keep practising. Ask the Tutor about the ones you missed.";
      };
      opts.append(b);
    });
    list.append(card);
  });
  out.append(score);
}
$("#quizForm").addEventListener("submit", async e => {
  e.preventDefault(); if (!sample) return;
  const topic = $("#quizTopic").value.trim(); if (!topic) return;
  const n = +$("#quizN").value, diff = $("#quizDiff").value;
  $("#quizErr").hidden = true; $("#quizBtn").disabled = true; $("#quizBtn").textContent = "Making quiz…";
  $("#quizOut").innerHTML = `<p class="thinking" style="margin-top:18px">Writing ${n} ${diff.toLowerCase()} questions on ${esc(topic)}…</p>`;
  try {
    const data = await sample.json(`${ctx()}

Make a ${diff} multiple-choice quiz of exactly ${n} questions on the topic: "${topic}".
Each question has exactly 4 options and one correct answer. Mix recall, understanding and application questions. Write questions in ${S.lang}.
Reply with ONLY a JSON array, no other text. Each item: {"q": string, "options": [4 strings], "answer": index 0-3 of the correct option, "explanation": one or two sentences}.
Example item: {"q":"2 + 2 = ?","options":["3","4","5","6"],"answer":1,"explanation":"Two plus two is four."}`, { cache:false });
    const qs = (Array.isArray(data) ? data : data && data.questions || []).filter(q => q && q.q && Array.isArray(q.options) && q.options.length >= 2)
      .map(q => ({q:String(q.q), options:q.options.slice(0,4).map(String), answer: Math.max(0, Math.min(3, Number(q.answer)||0)), explanation: String(q.explanation||"")}));
    if (!qs.length) throw {code:"invalid_json"};
    renderQuiz(qs, false);
  } catch (err) {
    $("#quizOut").textContent = ""; $("#quizErr").textContent = errCopy(err); $("#quizErr").hidden = false;
    if (HARD.has(err.code)) aiOff(errCopy(err));
  } finally { $("#quizBtn").disabled = !sample; $("#quizBtn").textContent = "Make quiz"; }
});

/* ---------- flashcards ---------- */
const EX_CARDS = [
  {front:"What is photosynthesis?", back:"The process by which green plants make glucose from carbon dioxide and water using sunlight, releasing oxygen."},
  {front:"Word equation for photosynthesis", back:"Carbon dioxide + Water → (sunlight, chlorophyll) → Glucose + Oxygen"},
  {front:"Where does photosynthesis happen?", back:"In the chloroplasts, mostly in the leaf's mesophyll cells."},
  {front:"What is chlorophyll?", back:"The green pigment in chloroplasts that absorbs light energy."},
  {front:"What are stomata?", back:"Tiny pores on leaves that let carbon dioxide in and oxygen and water vapour out."},
  {front:"Name two factors that affect the rate", back:"Light intensity, carbon dioxide concentration and temperature."}
];
function renderCards(cards, isExample){
  const out = $("#cardOut"); out.textContent = "";
  const bar = document.createElement("div"); bar.className = "row"; bar.style.marginTop = "18px"; bar.style.justifyContent = "space-between";
  bar.innerHTML = `<span>${isExample ? '<span class="example-tag">Example deck</span>' : `<span class="note">${cards.length} cards</span>`}</span>`;
  const shuf = document.createElement("button"); shuf.type="button"; shuf.className="btn ghost small"; shuf.textContent="Shuffle";
  shuf.onclick = () => renderCards(cards.slice().sort(() => Math.random() - .5), isExample);
  bar.append(shuf); out.append(bar);
  const grid = document.createElement("div"); grid.className = "cards"; out.append(grid);
  cards.forEach((c, i) => {
    const b = document.createElement("button"); b.type="button"; b.className="card"; b.setAttribute("aria-label", "Flashcard " + (i+1) + ", tap to flip");
    b.innerHTML = `<div class="in"><div class="f"><p></p><small>Tap to flip</small></div><div class="b"><p></p><small>Answer</small></div></div>`;
    b.querySelector(".f p").textContent = c.front; b.querySelector(".b p").textContent = c.back;
    b.onclick = () => b.classList.toggle("flip");
    grid.append(b);
  });
}
$("#cardForm").addEventListener("submit", async e => {
  e.preventDefault(); if (!sample) return;
  const topic = $("#cardTopic").value.trim(); if (!topic) return; const n = +$("#cardN").value;
  $("#cardErr").hidden = true; $("#cardBtn").disabled = true; $("#cardBtn").textContent = "Making cards…";
  $("#cardOut").innerHTML = `<p class="thinking" style="margin-top:18px">Writing ${n} cards on ${esc(topic)}…</p>`;
  try {
    const data = await sample.json(`${ctx()}

Make exactly ${n} revision flashcards on: "${topic}". Cover key definitions, formulas, facts and common exam questions. Keep the front under 12 words and the back under 35 words. Write in ${S.lang}.
Reply with ONLY a JSON array: [{"front": string, "back": string}, ...]`, { cache:false, modelTier:"quick" });
    const cards = (Array.isArray(data) ? data : data && data.cards || []).filter(c => c && c.front && c.back).map(c => ({front:String(c.front), back:String(c.back)}));
    if (!cards.length) throw {code:"invalid_json"};
    renderCards(cards, false);
  } catch (err) {
    $("#cardOut").textContent = ""; $("#cardErr").textContent = errCopy(err); $("#cardErr").hidden = false;
    if (HARD.has(err.code)) aiOff(errCopy(err));
  } finally { $("#cardBtn").disabled = !sample; $("#cardBtn").textContent = "Make cards"; }
});

/* ---------- lesson plan ---------- */
const EX_PLAN = `# Fractions on a Number Line · Class 5 · 40 min

#### Learning objectives
- Place proper fractions such as 1/4, 2/4 and 3/4 on a number line
- Compare two fractions using their positions

#### Materials
- Chalk, a long rope or skipping rope, paper strips, number-line worksheet

#### Lesson flow
1. **Warm-up (5 min):** Fold a paper strip in half, then in quarters. Ask: "How many equal parts?"
2. **Teach (10 min):** Draw 0 to 1 on the board. Split it into 4 equal parts and label 1/4, 2/4, 3/4.
3. **Human number line (10 min):** Stretch the rope across the room. Students holding fraction cards stand where their fraction belongs.
4. **Practice (10 min):** Worksheet: mark 1/3, 2/3, 1/5 and 4/5 on number lines.
5. **Exit ticket (5 min):** "Which is bigger, 2/5 or 3/5? Show it on a number line."

#### Differentiation
- **Support:** Pre-marked number lines with equal parts drawn
- **Stretch:** Place 5/4 and 3/2 beyond 1

==Key idea: the denominator tells how many equal parts the gap from 0 to 1 is split into.==

#### Assessment
- Observe the human number line; collect exit tickets to plan the next lesson.`;
let planCtl = null;
$("#planStop").onclick = () => planCtl && planCtl.abort();
function renderPlan(text, isExample){
  const out = $("#planOut"); out.textContent = "";
  if (isExample) out.insertAdjacentHTML("beforeend", `<p style="margin:18px 0 0"><span class="example-tag">Example plan</span></p>`);
  const d = document.createElement("div"); d.className = "doc"; d.innerHTML = md(text); out.append(d);
  const act = document.createElement("div"); act.className = "doc-actions";
  const cp = document.createElement("button"); cp.type="button"; cp.className="btn ghost small"; cp.textContent="Copy plan";
  cp.onclick = () => navigator.clipboard.writeText(text).then(() => { cp.textContent = "Copied"; setTimeout(() => cp.textContent = "Copy plan", 1500); })
    .catch(() => { const r = document.createRange(); r.selectNodeContents(d); const s = getSelection(); s.removeAllRanges(); s.addRange(r); cp.textContent = "Selected: press Ctrl+C"; });
  act.append(cp); out.append(act);
  return d;
}
$("#planForm").addEventListener("submit", async e => {
  e.preventDefault(); if (!sample) return;
  const topic = $("#planTopic").value.trim(); if (!topic) return;
  const mins = +$("#planMins").value || 40, style = $("#planStyle").value, notes = $("#planNotes").value.trim();
  $("#planErr").hidden = true; $("#planBtn").disabled = true; $("#planStop").hidden = false;
  const d = renderPlan("", false); d.innerHTML = `<p class="thinking">Planning your lesson…</p>`;
  let last = "";
  planCtl = new AbortController();
  try {
    const res = await sample(`${ctx().replace("Student context","Class context").replace("school teaching assistant","teaching assistant helping a school teacher")}

Write a complete, practical lesson plan for the teacher.
Topic: ${topic}. Duration: ${mins} minutes. Approach: ${style}. ${notes ? "Teacher notes: " + notes : ""}
Use this structure with markdown headings: a "# Title · ${S.grade} · ${mins} min" line, then "#### Learning objectives", "#### Materials", "#### Lesson flow" (numbered steps with minutes in brackets that add up to ${mins}), "#### Differentiation" (support and stretch), "#### Homework", "#### Assessment / exit ticket". Include one ==highlighted== key idea. Keep it concise and classroom-ready, using low-cost materials.`,
      { cache:false, signal: planCtl.signal, onText: ({text}) => { last = text; d.innerHTML = md(text); } });
    last = res.text; renderPlan(res.text, false);
  } catch (err) {
    if (err.code === "cancelled") { last ? renderPlan(last, false) : ($("#planOut").textContent = ""); }
    else { if (!err.text) $("#planOut").textContent = ""; $("#planErr").textContent = errCopy(err); $("#planErr").hidden = false; if (HARD.has(err.code)) aiOff(errCopy(err)); }
  } finally { $("#planBtn").disabled = !sample; $("#planStop").hidden = true; planCtl = null; }
});

/* ---------- boot ---------- */
renderRail(); renderModes(); renderStarters(); updatePill();
renderExample(); renderQuiz(EX_QUIZ, true); renderCards(EX_CARDS, true); renderPlan(EX_PLAN, true);
["#sendBtn","#quizBtn","#cardBtn","#planBtn"].forEach(s => $(s).disabled = true);

/* ---------- AI connection ----------
   Inside claude.ai the page uses the built-in Claude runtime.
   Anywhere else it talks to your own server (server.js) at /api/ask,
   which keeps the API key secret. */
function fileToB64(f){
  return new Promise((res, rej) => { const r = new FileReader();
    r.onload = () => { const s = String(r.result); res({ media_type: f.type || "image/jpeg", data: s.slice(s.indexOf(",") + 1) }); };
    r.onerror = rej; r.readAsDataURL(f); });
}
function parseJSONLoose(t){
  try { return JSON.parse(t); } catch {}
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (fence) { try { return JSON.parse(fence[1]); } catch {} }
  const a = Math.min(...["[","{"].map(c => { const i = t.indexOf(c); return i < 0 ? Infinity : i; }));
  const b = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  if (a < b) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  throw { code: "invalid_json", text: t };
}
function makeServerSample(){
  async function ask(input, opts = {}){
    const messages = typeof input === "string" ? [{ role: "user", content: input }] : input;
    const images = [];
    if (opts.images) for (const f of [].concat(Array.from(opts.images.length != null ? opts.images : [opts.images]))) images.push(await fileToB64(f));
    let r, text = "";
    try {
      r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, images, quick: opts.modelTier === "quick" }), signal: opts.signal });
    } catch (e) { throw { code: e && e.name === "AbortError" ? "cancelled" : "upstream_error" }; }
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw { code: j.code || "upstream_error" }; }
    const reader = r.body.getReader(), dec = new TextDecoder();
    try {
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        const delta = dec.decode(value, { stream: true });
        if (delta) { text += delta; opts.onText && opts.onText({ text, delta }); }
      }
    } catch (e) { throw { code: e && e.name === "AbortError" ? "cancelled" : "upstream_error", text }; }
    const truncated = text.endsWith("\u0000TRUNCATED");
    if (truncated) text = text.replace("\u0000TRUNCATED", "");
    if (text.includes("\u0000ERROR")) throw { code: "upstream_error", text: text.split("\u0000ERROR")[0] };
    if (!text.trim()) throw { code: "empty_completion" };
    return { text, truncated };
  }
  ask.json = async (input, opts) => {
    const { text } = await ask(input + "\n\nReply with valid JSON only.", opts);
    return parseJSONLoose(text);
  };
  ask.limits = async () => ({ images: { mediaTypes: ["image/jpeg","image/png","image/webp","image/gif"] } });
  return ask;
}
function aiReady(s, note){
  sample = s;
  $("#aiStatus").innerHTML = `<span class="dot on"></span><b>AI ready</b><br>`; $("#aiStatus").append(note);
  ["#sendBtn","#quizBtn","#cardBtn","#planBtn"].forEach(x => $(x).disabled = false);
}
(async () => {
  try {
    if (window.claude && window.claude.use) {
      const s = await window.claude.use("sample");
      if (!s) return aiOff();
      aiReady(s, "Uses your Claude account. You'll be asked to allow it on first use.");
      const lim = await s.limits().catch(() => null);
      canImages = !!(lim && lim.images);
      if (canImages) { $("#photoBtn").hidden = false; $("#photo").accept = lim.images.mediaTypes.join(","); }
      return;
    }
    const h = await fetch("/api/health").then(r => r.ok ? r.json() : null).catch(() => null);
    if (!h || !h.ok) return aiOff("The AI server isn't running. Start it with: npm start");
    aiReady(makeServerSample(), "Connected to the school AI server.");
    canImages = true; $("#photoBtn").hidden = false; $("#photo").accept = "image/jpeg,image/png,image/webp,image/gif";
  } catch { aiOff(); }
})();
})();

