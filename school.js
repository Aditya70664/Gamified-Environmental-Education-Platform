/* ---------- school.js (full) ---------- */

/* ---------- STORAGE KEYS ---------- */
const KEY_USER = 'ecoUser';
const KEY_TASKS = 'ecorise_tasks_pool';
const KEY_USERS = 'ecoAllUsers';   // global leaderboard (array)
const KEY_MARKERS = 'ecoMarkers';  // saved geo markers

/* ---------- STORAGE HELPERS ---------- */
function saveUser(u){
  localStorage.setItem(KEY_USER, JSON.stringify(u));
  saveToLeaderboard(u);
}
function loadUser(){
  try { return JSON.parse(localStorage.getItem(KEY_USER)); } catch(e){ return null; }
}
function resetAll(){
  localStorage.removeItem(KEY_USER);
  localStorage.removeItem(KEY_TASKS);
  localStorage.removeItem(KEY_USERS);
  localStorage.removeItem(KEY_MARKERS);
}

/* ---------- TASK POOL ---------- */
const DEFAULT_TASKS = [
  {id:'t1',title:'Segregate household waste for 3 days',city:'All',pts:30,proof:true},
  {id:'t2',title:'Plant a sapling in your area',city:'All',pts:50,proof:true,trees:1},
  {id:'t3',title:'Organize a 3-friend awareness talk',city:'All',pts:25,proof:false},
  {id:'t4',title:'Avoid single-use plastic this week',city:'All',pts:20,proof:false,plasticKg:0.6}
];
function seedTasks(){
  if(!localStorage.getItem(KEY_TASKS)) localStorage.setItem(KEY_TASKS, JSON.stringify(DEFAULT_TASKS));
}
function loadTasks(){ seedTasks(); return JSON.parse(localStorage.getItem(KEY_TASKS)); }

/* ---------- LEADERBOARD ---------- */
function saveToLeaderboard(user){
  const all = JSON.parse(localStorage.getItem(KEY_USERS)) || [];
  // Use email as unique key when provided; fallback to name
  const idKey = user.email ? 'email' : 'name';
  const idVal = user[idKey];
  let idx = all.findIndex(u => u[idKey] === idVal);
  if(idx >= 0){
    all[idx] = Object.assign({}, all[idx], user); // update
  } else {
    all.push(user);
  }
  localStorage.setItem(KEY_USERS, JSON.stringify(all));
}
function loadLeaderboard(){ return JSON.parse(localStorage.getItem(KEY_USERS)) || []; }

/* ---------- MARKERS (map) ---------- */
function saveMarker(marker){
  const arr = JSON.parse(localStorage.getItem(KEY_MARKERS)) || [];
  arr.push(marker);
  localStorage.setItem(KEY_MARKERS, JSON.stringify(arr));
}
function loadMarkers(){ return JSON.parse(localStorage.getItem(KEY_MARKERS)) || []; }

/* ---------- POINTS & BADGES ---------- */
function addPoints(user, pts){
  user.points = (user.points||0) + pts;
  const prevLevel = user.level || 1;
  user.level = Math.max(1, Math.floor(user.points/100)+1);
  if(user.level > prevLevel) awardBadge(user, `Leveled to ${user.level}`);
  if(user.points >= 100 && !hasBadge(user,'Eco Novice')) awardBadge(user,'Eco Novice');
  if(user.points >= 300 && !hasBadge(user,'Green Guardian')) awardBadge(user,'Green Guardian');
  if(user.points >= 600 && !hasBadge(user,'Planet Protector')) awardBadge(user,'Planet Protector');
  saveUser(user);
}
function hasBadge(user,label){ return (user.badges||[]).includes(label); }
function awardBadge(user,label){ user.badges = user.badges||[]; if(!user.badges.includes(label)) user.badges.push(label); }

/* ---------- RENDER HELPERS ---------- */
function renderUserHeader(user){
  if(document.getElementById("profileInfo")){
    document.getElementById("profileInfo").textContent =
      `${user.name} from ${user.school}, Class ${user.class}, ${user.city}`;
  }
  if(document.getElementById("userPoints")) document.getElementById("userPoints").textContent = user.points||0;
  if(document.getElementById("userLevel")) document.getElementById("userLevel").textContent = user.level||1;
  if(document.getElementById("userCO2")) document.getElementById("userCO2").textContent = user.impact?.co2SavedKg||0;
  if(document.getElementById("progressBar")) document.getElementById("progressBar").style.width = Math.min(user.points,100) + "%";
  // demo level text
  const demoLevel = document.getElementById('demoLevel');
  if(demoLevel) demoLevel.textContent = user.level || 1;
}

/* ---------- GARDEN GROWTH (Avatar) ---------- */
function renderGarden(user){
  const tree = document.getElementById('treeSvg');
  if(!tree) return;
  const level = (user.level || 1);
  const scale = Math.min(1 + (level-1)*0.08, 2.0);
  tree.style.transform = `scale(${scale})`;
}

/* ---------- MAP INITIALIZATION ---------- */
let _map = null;
let _markersLayer = null;
function initMap(){
  const container = document.getElementById('activityMap');
  if(!container) return;
  if(_map) return; // already
  _map = L.map('activityMap').setView([20.5937,78.9629], 4); // India center default
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
  }).addTo(_map);
  _markersLayer = L.layerGroup().addTo(_map);

  // render saved markers
  const markers = loadMarkers();
  markers.forEach(m => { addMarkerToMap(m, false); });
}
function addMarkerToMap(m, pan = true){
  if(!_map) initMap();
  const marker = L.marker([m.lat, m.lon]).addTo(_markersLayer);
  const when = new Date(m.at).toLocaleString();
  marker.bindPopup(`<strong>${m.name}</strong><div class="text-xs">${m.taskTitle}</div><div class="text-xs">${when}</div><div class="text-xs">${m.verified ? '✅ Verified' : '⚠️ Unverified'}</div>`);
  if(pan) _map.panTo([m.lat, m.lon]);
}

/* ---------- IMAGE VERIFICATION (TensorFlow MobileNet) ---------- */
let mobileNetModel = null;
async function loadMobileNet(){
  if(mobileNetModel) return mobileNetModel;
  try {
    mobileNetModel = await mobilenet.load();
    console.log('MobileNet loaded');
    return mobileNetModel;
  } catch (err) {
    console.warn('Mobilenet load failed', err);
    return null;
  }
}

// check whether classifier predictions contain tree/plant words
function isTreePrediction(preds){
  if(!preds || !preds.length) return false;
  const keywords = ['tree','plant','forest','leaf','palm','tree trunk','evergreen','pine','oak','sapling','flora'];
  const threshold = 0.15; // low threshold for demo; adjust in prod
  return preds.some(p => {
    const lbl = p.className.toLowerCase();
    return keywords.some(k => lbl.includes(k)) && p.probability >= threshold;
  });
}

/* ---------- QUIZ (existing logic) ---------- */
const quizData = [
  { q: "Which gas causes global warming?", options: ["Oxygen","Carbon Dioxide","Nitrogen"], answer: 1 },
  { q: "What does 3R stand for?", options: ["Reduce, Reuse, Recycle","Run, Rest, Repeat","Refuse, Restore, Reuse"], answer: 0 },
  { q: "Which activity saves water?", options: ["Running tap while brushing","Fixing leaks","Washing car daily"], answer: 1 },
];
let currentQ = 0;
function loadQuiz(){
  if(document.getElementById("quizQuestion")){
    const q = quizData[currentQ];
    document.getElementById("quizQuestion").textContent = q.q;
    const box = document.getElementById("quizOptions"); box.innerHTML = "";
    q.options.forEach((opt,i)=>{
      const btn = document.createElement("button");
      btn.textContent = opt;
      btn.className = "block w-full text-left p-2 border rounded hover:bg-green-50";
      btn.onclick = ()=>checkAnswer(i, btn);
      box.appendChild(btn);
    });
  }
}
function checkAnswer(i, btn){
  const q = quizData[currentQ];
  const user = loadUser();
  if(!user) return alert('Please sign in to play the quiz.');
  document.querySelectorAll("#quizOptions button").forEach(b=>b.disabled = true);
  if(i === q.answer){
    alert("✅ Correct! +10 points");
    addPoints(user,10);
    renderUserHeader(user);
    renderGarden(user);
  } else {
    btn.classList.add("bg-red-200");
    alert("❌ Wrong answer. No retries.");
  }
}
function nextQuestion(){ currentQ++; if(currentQ < quizData.length) loadQuiz(); else alert("🎉 Quiz Finished!"); }

/* ---------- CHALLENGES + PROOF ----------------
   When a proof file is uploaded we run quick TF check (if available).
   If verification fails we still accept the submission but mark verified=false.
------------------------------------------------- */
async function completeChallengeTask(taskId){
  const user = loadUser();
  if(!user) return alert('Please login/create demo profile first.');

  const task = loadTasks().find(t=>t.id===taskId);
  if(!task) return alert('Task not found');

  // if already done
  if(user.tasks && user.tasks.some(x=>x.id===task.id)) return alert('You already completed this task.');

  // handle proof-required tasks
  if(task.proof){
    const inp = document.getElementById(`proof_${taskId}`);
    if(!inp || !inp.files || !inp.files[0]) return alert('Attach photo proof (demo)');

    // Quick local preview & classification
    const file = inp.files[0];
    const img = document.createElement('img');
    const reader = new FileReader();
    reader.onload = async () => {
      img.src = reader.result;
      img.width = 224; img.height = 224; // mobilenet size works on varying sizes

      // load model
      await loadMobileNet();

      let verified = false;
      try {
        if(mobileNetModel){
          const preds = await mobileNetModel.classify(img);
          verified = isTreePrediction(preds);
          console.log('mobilenet preds', preds, 'verified?', verified);
        } else {
          console.warn('MobileNet not loaded — skipping verification (will mark unverified).');
        }
      } catch(err){
        console.warn('Classification failed', err);
      }

      // record task completion and marker
      recordTaskCompletion(user, task, verified, reader.result);
    };
    reader.readAsDataURL(file);
  } else {
    // no proof required: just record and optionally capture geolocation
    recordTaskCompletion(user, task, false, null);
  }
}

function recordTaskCompletion(user, task, verified=false, proofDataUrl=null){
  user.tasks = user.tasks || [];
  if(user.tasks.some(t=>t.id===task.id)) return alert('Already completed');

  const completion = {id: task.id, at: Date.now(), verified: !!verified, proof: proofDataUrl? true : false};
  user.tasks.push(completion);

  addPoints(user, task.pts);

  user.impact = user.impact || {co2SavedKg:0, plasticAvoidedKg:0, treesPlanted:0};
  if(task.trees) user.impact.treesPlanted += task.trees;
  if(task.plasticKg) user.impact.plasticAvoidedKg += task.plasticKg;
  user.impact.co2SavedKg += 2; // base saving
  saveUser(user);

  // attempt to get geolocation and save marker with verification flag
  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(pos => {
      const marker = {
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        at: Date.now(),
        name: user.name,
        taskId: task.id,
        taskTitle: task.title,
        verified: !!verified
      };
      saveMarker(marker);
      addMarkerToMap(marker, true);
    }, err => {
      console.log('geo error', err);
    }, {enableHighAccuracy: false, timeout: 7000});
  }

  alert(`Good job! +${task.pts} pts`); // user feedback

  // re-render UI
  renderUserHeader(user);
  renderGarden(user);
  renderChallenges(user);
  renderBadges(user);
  renderLeaderboard();
}

/* ---------- RENDER CHALLENGES ---------- */
function renderChallenges(user){
  const box = document.getElementById('challenges');
  if(!box) return;
  const tasks = loadTasks();
  const done = new Set((user.tasks||[]).map(t=>t.id));
  box.innerHTML = tasks.map(t => `
    <div class="p-3 border rounded flex items-center justify-between mb-2">
      <div>
        <div class="font-medium">${t.title}</div>
        <div class="text-xs text-slate-500">${t.city} • +${t.pts} pts ${t.proof ? '• Photo proof' : ''}</div>
      </div>
      <div class="space-y-2 text-right">
        ${done.has(t.id) ? '<div class="text-emerald-600 font-semibold">Completed</div>' : `
          ${t.proof ? `<input id="proof_${t.id}" type="file" accept="image/*" class="text-xs"/>` : ''}
          <button class="px-3 py-1 border rounded text-sm" onclick="completeChallengeTask('${t.id}')">Mark Done</button>
        `}
      </div>
    </div>
  `).join('');
}

/* ---------- BADGES ---------- */
function renderBadges(user){
  const container = document.getElementById('badges') || document.getElementById('badgeList');
  if(!container) return;
  const list = (user.badges||[]).concat(
    user.points >= 600 ? ['Gold Tier'] : user.points >=300 ? ['Silver Tier'] : user.points >=100 ? ['Bronze Tier'] : []
  );
  container.innerHTML = list.length ? list.map(b=>`<li class="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 rounded">${b}</li>`).join('') :
    '<div class="text-slate-500">No badges yet — complete tasks to earn them!</div>';
}

/* ---------- RENDER LEADERBOARD ---------- */
function renderLeaderboard(){
  const tbody = document.getElementById('leaderboardBody');
  if(!tbody) return;
  tbody.innerHTML = '';
  const users = loadLeaderboard().sort((a,b)=> (b.points||0) - (a.points||0));
  users.forEach((u,i)=>{
    const tr = document.createElement('tr');
    tr.className = "border-t";
    tr.innerHTML = `
      <td class="py-2 px-4">${i+1}</td>
      <td class="py-2 px-4">${u.name || 'Anonymous'}</td>
      <td class="py-2 px-4">${u.points || 0}</td>
      <td class="py-2 px-4">${u.level || 1}</td>
    `;
    tbody.appendChild(tr);
  });
}

/* ---------- LOGIN / QUICKSTART ---------- */
document.addEventListener("DOMContentLoaded", async ()=>{
  // init map
  initMap();
  // load mobilenet in background (non-blocking) for faster first use
  loadMobileNet().catch(()=>{});

  const user = loadUser();
  const loginForm = document.getElementById("quickStart");
  const demoSection = document.getElementById("get-started");

  if(user){
    // hide quick start if user exists
    if(loginForm) loginForm.style.display = "none";
    if(demoSection) demoSection.style.display = "none";
    renderUserHeader(user);
    renderGarden(user);
    renderChallenges(user);
    renderBadges(user);
    renderLeaderboard();
    loadQuiz();
  }

  // Quick-start form submit
  if(loginForm){
    loginForm.addEventListener("submit", e => {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const school = document.getElementById('school').value.trim();
      const cls = document.getElementById('class').value.trim();
      const city = document.getElementById('city').value.trim();
      if(!name||!email||!school||!cls||!city) return alert('Please fill all fields.');

      const newUser = {
        name, email, school, class: cls, city,
        points:0, level:1, badges:[], tasks:[], impact:{co2SavedKg:0, plasticAvoidedKg:0, treesPlanted:0}
      };
      saveUser(newUser);
      // also ensure new user appears on leaderboard
      saveToLeaderboard(newUser);
      // hide login
      if(loginForm) loginForm.style.display = "none";
      if(demoSection) demoSection.style.display = "none";
      // refresh UI
      renderUserHeader(newUser);
      renderGarden(newUser);
      renderChallenges(newUser);
      renderBadges(newUser);
      renderLeaderboard();
      loadQuiz();
      // navigate to dashboard (optional)
      window.location.href = 'dashboard.html';
    });
  }

  // Reset demo
  const resetBtn = document.getElementById('resetDemo');
  if(resetBtn){
    resetBtn.addEventListener('click', ()=> {
      resetAll();
      alert('Demo reset. Refresh page to login again.');
      location.reload();
    });
  }
});

/* ---------- LOGOUT ---------- */
function logout(){
  // remove current session but keep leaderboard data
  localStorage.removeItem(KEY_USER);
  alert("🚪 Logged out successfully!");
  window.location.reload();
}

/* ---------- Expose some functions for other pages if needed ---------- */
window.saveUser = saveUser;
window.loadUser = loadUser;
window.resetAll = resetAll;
window.recordTaskCompletion = recordTaskCompletion;
window.completeChallengeTask = completeChallengeTask;
window.renderLeaderboard = renderLeaderboard;
