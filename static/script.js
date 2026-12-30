let points = [];
let questions = [];

const get = (id) => document.getElementById(id);

// Make an element with text inside it (textContent keeps it safe)
function make(tag, text, parent) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.appendChild(element);
  return element;
}

get("reviewButton").onclick = async () => {
  const text = get("request").value.trim();
  if (text.length < 10) {
    get("message").textContent = "Paste a request with at least 10 characters.";
    return;
  }
  get("reviewButton").disabled = true;
  get("message").textContent = "Reviewing…";
  try {
    const response = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text }),
    });
    if (!response.ok) throw new Error();
    const data = await response.json();
    points = data.points;
    questions = data.questions;
    get("original").textContent = text;
    get("brief").value = "";
    get("results").hidden = false;
    get("message").textContent = "";
    showPoints();
    showQuestions();
  } catch {
    get("message").textContent = "Could not review the request. Please try again.";
  }
  get("reviewButton").disabled = false;
};

function showPoints() {
  get("points").replaceChildren();
  for (const point of points) {
    const card = make("div", "", get("points"));
    card.className = "card";
    let label = point.status;
    if (point.decision) label += " (" + point.decision + ")";
    make("strong", label, card);
    make("p", point.text, card);
    if (point.quote) make("p", "Client’s words: “" + point.quote + "”", card);
    if (point.answer) make("p", "Client’s answer: " + point.answer, card);
    // Only quoted, confirmed points need your approval
    if (point.status === "Confirmed" && !point.answer) {
      make("button", "Approve", card).onclick = () => decide(point, "approved");
      make("button", "Reject", card).onclick = () => decide(point, "rejected");
    }
  }
}

function decide(point, decision) {
  point.decision = decision;
  showPoints();
}

function showQuestions() {
  const order = { High: 1, Medium: 2, Low: 3 };
  questions.sort((a, b) => order[a.priority] - order[b.priority]);
  get("questions").replaceChildren();

  questions.forEach((q, number) => {
    const card = make("div", "", get("questions"));
    card.className = "card";
    make("strong", number + 1 + ". " + q.question + " (" + q.priority + ")", card);
    make("p", "Why it matters: " + q.why, card);

    for (const choice of [q.option_a, q.option_b, "Not sure"]) {
      const label = make("label", "", card);
      const radio = make("input", "", label);
      radio.type = "radio";
      radio.name = "question" + number;
      radio.onchange = () => saveAnswer(q, choice === "Not sure" ? "" : choice);
      label.append(" " + choice);
    }
    const other = make("input", "", card);
    other.type = "text";
    other.placeholder = "Other answer";
    other.onchange = () => saveAnswer(q, other.value.trim());
  });
  showProgress();
}

// Only the points linked to this question change
function saveAnswer(question, answer) {
  question.answer = answer;
  for (const point of points) {
    if (!question.point_ids.includes(point.id)) continue;
    // A point can have more than one question
    const linked = questions.filter((q) => q.point_ids.includes(point.id));
    point.answer = linked.map((q) => q.answer).filter(Boolean).join("; ");
  }
  showPoints();
  showProgress();
}

function showProgress() {
  const done = questions.filter((q) => q.answer).length;
  get("progress").textContent = done + " of " + questions.length + " answered";
}

function isConfirmed(point) {
  if (point.answer) return true;
  return point.status === "Confirmed" && point.decision === "approved";
}

get("makeBrief").onclick = () => {
  const confirmed = points.filter(isConfirmed);
  const open = points.filter((p) => !isConfirmed(p) && p.decision !== "rejected");
  const line = (p) => "- " + p.text + (p.answer ? ": " + p.answer : "");
  const list = (items, format) => items.map(format).join("\n") || "- None yet";

  get("brief").value = [
    "PROJECT BRIEF",
    "\nOriginal request:\n" + get("original").textContent,
    "\nConfirmed requirements:\n" + list(confirmed, line),
    "\nTo be confirmed:\n" + list(open, (p) => "- " + p.text + " (" + p.status + ")"),
    "\nDeliverables checklist:\n" +
      list(confirmed.filter((p) => p.category === "deliverable" || p.category === "feature"),
           (p) => "[ ] " + p.text + (p.answer ? ": " + p.answer : "")),
    "\nOutstanding questions:\n" + list(questions.filter((q) => !q.answer), (q) => "- " + q.question),
  ].join("\n");
};

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    get("message").textContent = "Copied.";
    alert("Copied.");
  } catch {
    alert("Could not copy. Select the text and copy it yourself.");
  }
}

get("copyBrief").onclick = () => copy(get("brief").value);
get("copyQuestions").onclick = () => {
  const text = questions.map((q, i) =>
    `${i + 1}. ${q.question}\nA) ${q.option_a}\nB) ${q.option_b}\nOr: Not sure / your own answer`);
  copy(text.join("\n\n"));
};

// The review is shown as a short sequence, so the user can focus on one task.
let currentStep = 1;
const screens = () => [...document.querySelectorAll('.wizard-screen')];
function showStep(step, animate = true) {
  currentStep = Math.max(1, Math.min(4, step));
  const burn = get('pageBurn');
  if (animate) {
    burn.classList.remove('burning');
    void burn.offsetWidth;
    burn.classList.add('burning');
  }
  screens().forEach((screen) => {
    screen.hidden = Number(screen.dataset.step) !== currentStep;
  });
  get('backStep').disabled = currentStep === 1;
  get('nextStep').innerHTML = currentStep === 4
    ? '<span>Back to start</span><span class="button-arrow">↺</span>'
    : '<span>Continue</span><span class="button-arrow">→</span>';
  document.querySelectorAll('.step-dots span').forEach((dot, index) => {
    dot.classList.toggle('active', index < currentStep);
  });
  get('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

get('backStep').onclick = () => showStep(currentStep - 1);
get('nextStep').onclick = () => {
  if (currentStep < 4) showStep(currentStep + 1);
  else {
    get('results').hidden = true;
    get('startScreen').hidden = false;
    get('hero').hidden = false;
    get('request').focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

// Replace the original result reveal with the first page of the guided flow.
const reviewButton = get('reviewButton');
const originalReviewHandler = reviewButton.onclick;
reviewButton.onclick = async () => {
  await originalReviewHandler();
  if (!get('results').hidden) {
    get('startScreen').hidden = true;
    get('hero').hidden = true;
    showStep(1, false);
  }
};
