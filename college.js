// ----------------- Local Storage Helpers -----------------
function loadUser() {
  return JSON.parse(localStorage.getItem("collegeUser")) || null;
}

function saveUser(user) {
  localStorage.setItem("collegeUser", JSON.stringify(user));
}

// ----------------- Profile Loading -----------------
if (document.getElementById("profileInfo")) {
  const user = loadUser();
  if (user) {
    document.getElementById("profileInfo").textContent =
      `${user.name} from ${user.college}, ${user.course}, ${user.city}`;
    document.getElementById("userPoints").textContent = user.points;
    document.getElementById("userLevel").textContent = user.level;
    document.getElementById("userCO2").textContent = user.impact.co2SavedKg;
    document.getElementById("progressBar").style.width = Math.min(user.points, 100) + "%";

    // animate tree growth
    growTree(user.points);
  }
}

// ----------------- Quiz Section -----------------
const quizData = [
  { q: "Which renewable energy source is most widely used?", options: ["Solar", "Wind", "Hydro"], answer: 2 },
  { q: "What is the primary cause of ozone depletion?", options: ["CFCs", "CO₂", "Plastic"], answer: 0 },
  { q: "Which practice reduces e-waste?", options: ["Frequent phone upgrades", "Repair & reuse", "Throwing in trash"], answer: 1 },
];

let currentQ = 0;
let answered = false;

function loadQuiz() {
  if (document.getElementById("quizQuestion")) {
    const q = quizData[currentQ];
    answered = false;
    document.getElementById("quizQuestion").textContent = q.q;
    const box = document.getElementById("quizOptions");
    box.innerHTML = "";
    q.options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.textContent = opt;
      btn.className =
        "block w-full text-left p-2 border rounded hover:bg-green-50 transition";
      btn.onclick = () => checkAnswer(i, btn);
      box.appendChild(btn);
    });
  }
}

function checkAnswer(i, btn) {
  if (answered) return; // prevent multiple selections
  answered = true;

  const q = quizData[currentQ];
  const user = loadUser();

  if (i === q.answer) {
    btn.classList.add("bg-green-200");
    alert("✅ Correct! +15 points");
    user.points += 15;
  } else {
    btn.classList.add("bg-red-200");
    alert("❌ Wrong! No points this time");
  }

  saveUser(user);
  document.getElementById("userPoints").textContent = user.points;
  document.getElementById("progressBar").style.width =
    Math.min(user.points, 100) + "%";

  growTree(user.points);
}

function nextQuestion() {
  currentQ++;
  if (currentQ < quizData.length) {
    loadQuiz();
  } else {
    alert("🎉 Quiz Finished!");
  }
}

if (document.getElementById("quizBox")) loadQuiz();

// ----------------- Challenge of the Week -----------------
function completeChallenge() {
  const user = loadUser();
  user.points += 30;
  user.impact.co2SavedKg += 5;
  saveUser(user);

  document.getElementById("userPoints").textContent = user.points;
  document.getElementById("userCO2").textContent = user.impact.co2SavedKg;
  document.getElementById("progressBar").style.width =
    Math.min(user.points, 100) + "%";

  growTree(user.points);
  alert("🌟 Challenge Completed! +30 points, +5kg CO₂ saved");
}

// ----------------- Daily Tasks -----------------
function completeTask(el) {
  if (el.checked) {
    const user = loadUser();
    user.points += 5;
    user.impact.co2SavedKg += 1;
    saveUser(user);

    document.getElementById("userPoints").textContent = user.points;
    document.getElementById("userCO2").textContent = user.impact.co2SavedKg;
    document.getElementById("progressBar").style.width =
      Math.min(user.points, 100) + "%";

    growTree(user.points);
    alert("🌱 Task Completed! +5 points, +1kg CO₂ saved");
  }
}

// ----------------- Tree Animation -----------------
function growTree(points) {
  const scale = 1 + points / 100; // tree grows as points increase
  anime({
    targets: "#treeCanopy",
    scale: scale,
    duration: 1000,
    easing: "easeOutElastic(1, .8)",
  });
}




// Weekly challenges pool
const WEEKLY_CHALLENGES = [
  { title: "🚴 Cycle to college for 3 days", pts: 30, co2: 5 },
  { title: "🌱 Plant a sapling with friends", pts: 40, co2: 7 },
  { title: "♻️ Segregate waste at home for 1 week", pts: 35, co2: 6 },
  { title: "💧 Save water by fixing leaks", pts: 25, co2: 4 },
  { title: "🚶 Walk instead of using vehicles for short trips", pts: 30, co2: 5 },
  { title: "📢 Organize a mini awareness session in class", pts: 50, co2: 8 }
];

// Pick challenge based on current week number
function getWeeklyChallenge() {
  const weekNumber = Math.floor((Date.now() / (1000*60*60*24*7)));
  return WEEKLY_CHALLENGES[weekNumber % WEEKLY_CHALLENGES.length];
}

function renderWeeklyChallenge() {
  const c = getWeeklyChallenge();
  const box = document.getElementById("weeklyChallengeBox");
  if (!box) return;

  box.innerHTML = `
    <div class="p-4 border rounded-lg flex flex-col md:flex-row items-center justify-between gap-4">
      <div>
        <h3 class="font-semibold text-lg">${c.title}</h3>
        <p class="text-sm text-slate-500">+${c.pts} points • ~${c.co2}kg CO₂ saved</p>
      </div>
      <button onclick="completeChallenge(${c.pts}, ${c.co2})" 
        class="px-4 py-2 bg-green-600 text-white rounded shadow hover:bg-green-700 transition">
        Mark as Completed
      </button>
    </div>
  `;
}

function completeChallenge(pts, co2) {
  const user = loadUser();
  if (!user) return;

  if (user.completedWeekly && user.completedWeekly === getWeeklyChallenge().title) {
    alert("✅ You already completed this week's challenge!");
    return;
  }

  user.points += pts;
  user.impact.co2SavedKg += co2;
  user.completedWeekly = getWeeklyChallenge().title;
  saveUser(user);

  document.getElementById("userPoints").textContent = user.points;
  document.getElementById("userCO2").textContent = user.impact.co2SavedKg;
  document.getElementById("progressBar").style.width = Math.min(user.points,100) + "%";

  alert(`🌟 Challenge Completed! +${pts} points, +${co2}kg CO₂ saved`);
  renderWeeklyChallenge();
}

// Run on load
if (document.getElementById("weeklyChallengeBox")) renderWeeklyChallenge();
