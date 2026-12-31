// Admin Panel Logic
const PASS = '@1234';
const SUBJECTS = [
  { key: 'english', name: 'English', emoji: '📘', url: 'https://studycare1.github.io/English-/eng/' },
  { key: 'history', name: 'History', emoji: '📜', url: 'https://studycare1.github.io/History/hist/' },
  { key: 'geography', name: 'Geography', emoji: '🌍', url: 'https://studycare1.github.io/Geography/geo/' },
  { key: 'hindi', name: 'Hindi', emoji: '📖', url: 'https://studycare1.github.io/Hindi/hin/' },
  { key: 'political-science', name: 'Political Science', emoji: '🏛️', url: 'https://studycare1.github.io/Political-science/' }
];

let currentSubject = null;
let currentTab = 'visitors';
let currentVid = null;

window.login = () => {
  const pass = document.getElementById('passInput').value;
  if (pass === PASS) {
    document.getElementById('loginBox').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    loadDashboard();
  } else {
    alert('❌ Galat password');
  }
};

async function loadDashboard() {
  const box = document.getElementById('subjectView');
  box.innerHTML = '<p>लोड हो रहा है...</p>';
  try {
    const [visits, tests, users] = await Promise.all([
      window.SC.getAllVisitors(),
      window.SC.getAllTests(),
      window.SC.getAllUsers()
    ]);
    const counts = {};
    SUBJECTS.forEach(s => counts[s.key] = { visits: 0, tests: 0, users: 0 });
    visits.forEach(v => { if (counts[v.site]) counts[v.site].visits++; });
    tests.forEach(t => { if (counts[t.site]) counts[t.site].tests++; });
    users.forEach(u => { if (counts[u.site]) counts[u.site].users++; });

    let html = '<div class="subject-grid">';
    SUBJECTS.forEach(s => {
      html += `<div class="subject-card" onclick="openSubject('${s.key}')">
        <div class="emoji">${s.emoji}</div>
        <div class="name">${s.name}</div>
        <div class="stats">👣 ${counts[s.key].visits} • 📝 ${counts[s.key].tests} • 👥 ${counts[s.key].users}</div>
      </div>`;
    });
    html += '</div>';
    box.innerHTML = html;
  } catch(e) { box.innerHTML = '<p style="color:red">Error: ' + e.message + '</p>'; }
}

window.openSubject = async (key) => {
  currentSubject = key;
  currentTab = 'visitors';
  renderSubjectView();
};

async function renderSubjectView() {
  const s = SUBJECTS.find(x => x.key === currentSubject);
  const box = document.getElementById('subjectView');
  box.innerHTML = `<button class="back-btn" onclick="loadDashboard()">⬅️ Back to Subjects</button>
    <h2>${s.emoji} ${s.name}</h2>
    <div class="tabs">
      <button class="tab ${currentTab === 'visitors' ? 'active' : ''}" onclick="setTab('visitors')">👣 Visitors</button>
      <button class="tab ${currentTab === 'tests' ? 'active' : ''}" onclick="setTab('tests')">📝 Tests</button>
      <button class="tab ${currentTab === 'users' ? 'active' : ''}" onclick="setTab('users')">👥 Users</button>
      <button class="tab ${currentTab === 'chats' ? 'active' : ''}" onclick="setTab('chats')">💬 Chats</button>
    </div>
    <div id="contentBox" class="content"><p>लोड हो रहा है...</p></div>`;
  await loadContent();
}

window.setTab = async (tab) => {
  currentTab = tab;
  await renderSubjectView();
};

async function loadContent() {
  const box = document.getElementById('contentBox');
  box.innerHTML = '<p>लोड हो रहा है...</p>';
  try {
    if (currentTab === 'visitors') {
      const arr = (await window.SC.getAllVisitors()).filter(v => v.site === currentSubject);
      if (!arr.length) { box.innerHTML = '<p>कोई visitor नहीं</p>'; return; }
      const map = {};
      arr.forEach(v => { const id=v.visitor_id||'unknown'; if(!map[id]) map[id]={info:v,visits:0}; map[id].visits++; });
      let html = '';
      Object.entries(map).forEach(([id,v]) => {
        const info = v.info.device_info || {};
        const t = v.info.created_at?.toDate ? v.info.created_at.toDate().toLocaleString('hi-IN') : '-';
        html += `<div class="item" onclick="openVisitor('${id}')">
          <b>📱 ${v.info.model||info.model||'Unknown'}</b><br>
          <b>👤 ${v.info.user_name||'Anonymous'}</b><br>
          <span style="font-size:12px;color:#666">Visits: ${v.visits} | 🕒 ${t}</span>
        </div>`;
      });
      box.innerHTML = html;
    }
    else if (currentTab === 'tests') {
      const arr = (await window.SC.getAllTests()).filter(t => t.site === currentSubject);
      if (!arr.length) { box.innerHTML = '<p>कोई test नहीं</p>'; return; }
      let html = '';
      arr.forEach(t => {
        const dt = t.created_at?.toDate ? t.created_at.toDate().toLocaleString('hi-IN') : '-';
        html += `<div class="item">
          <b>👤 ${t.name||'Anonymous'}</b> — ${t.chapter||'-'}<br>
          स्कोर: ${t.score}/${t.total} (${t.pct}%) | 📱 ${t.model||'-'}<br>
          <span style="font-size:12px;color:#666">🕒 ${dt}</span>
        </div>`;
      });
      box.innerHTML = html;
    }
    else if (currentTab === 'users') {
      const arr = (await window.SC.getAllUsers()).filter(u => u.site === currentSubject);
      if (!arr.length) { box.innerHTML = '<p>कोई user नहीं</p>'; return; }
      let html = '';
      arr.forEach(u => {
        const t = u.updated_at?.toDate ? u.updated_at.toDate().toLocaleString('hi-IN') : '-';
        html += `<div class="item" onclick="openVisitor('${u.visitor_id}')">
          <b>👤 ${u.name||'Anonymous'}</b><br>
          <span style="font-size:12px;color:#666">📱 ${u.model||'-'} • 🕒 ${t}</span>
        </div>`;
      });
      box.innerHTML = html;
    }
    else if (currentTab === 'chats') {
      const arr = (await window.SC.getChats()).filter(c => c.site === currentSubject);
      const map = {};
      arr.forEach(c => { if(!map[c.visitor_id]) map[c.visitor_id] = []; map[c.visitor_id].push(c); });
      if (!Object.keys(map).length) { box.innerHTML = '<p>कोई chat नहीं</p>'; return; }
      let html = '';
      Object.entries(map).forEach(([vid, msgs]) => {
        const last = msgs[msgs.length-1];
        html += `<div class="item" onclick="openChat('${vid}')">
          <b>👤 ${vid.slice(0,12)}</b><br>
          <span style="font-size:12px;color:#666">${msgs.length} messages | Last: ${last.text.slice(0,50)}</span>
        </div>`;
      });
      box.innerHTML = html;
    }
  } catch(e) { box.innerHTML = '<p style="color:red">Error: '+e.message+'</p>'; }
}

window.openVisitor = async (vid) => {
  currentVid = vid;
  const box = document.getElementById('contentBox');
  box.innerHTML = '<p>लोड हो रहा है...</p>';
  try {
    const visits = (await window.SC.getAllVisitors()).filter(v => v.visitor_id === vid);
    const tests = (await window.SC.getAllTests()).filter(t => t.visitor_id === vid);
    const chats = await window.SC.getChats(vid);
    const v = visits[0] || {};
    const info = v.device_info || {};
    let html = `<button class="back-btn" onclick="renderSubjectView()">⬅️ Back</button>
      <div style="padding:12px;background:#f9f9f9;border-radius:8px">
        <b>👤 ${v.user_name||'Anonymous'}</b><br>
        <b>📱 Model:</b> ${v.model||info.model||'-'}<br>
        <b>💻 OS:</b> ${v.os||info.os||'-'}<br>
        <b>🌐 Browser:</b> ${v.browser||info.browser||'-'}<br>
        <b>👣 Visits:</b> ${visits.length}<br>
        <b>📝 Tests:</b> ${tests.length}
      </div>
      <h3 style="margin-top:20px">📝 Tests</h3>`;
    tests.forEach((t,i) => {
      const dt = t.created_at?.toDate ? t.created_at.toDate().toLocaleString('hi-IN') : '-';
      html += `<div class="item">${i+1}. ${t.chapter||'-'} — ${t.score}/${t.total} (${t.pct}%)<br>
        <span style="font-size:12px;color:#666">🕒 ${dt}</span></div>`;
    });
    html += `<h3 style="margin-top:20px">💬 Chat</h3>
      <div id="chatBox" class="chat-box"></div>
      <div class="chat-input">
        <input type="text" id="chatInput" placeholder="Message...">
        <button onclick="sendChat()">Send</button>
      </div>`;
    box.innerHTML = html;
    renderChats(chats);
  } catch(e) { box.innerHTML = '<p style="color:red">Error: '+e.message+'</p>'; }
};

function renderChats(chats) {
  const box = document.getElementById('chatBox');
  if (!box) return;
  let html = '';
  chats.forEach(c => {
    html += `<div class="chat-msg ${c.from === 'admin' ? 'admin' : 'user'}">${c.text}</div>`;
  });
  box.innerHTML = html || '<p style="color:#666">कोई chat नहीं</p>';
  box.scrollTop = box.scrollHeight;
}

window.sendChat = async () => {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  await window.SC.sendMessage(currentVid, 'admin', text);
  input.value = '';
  const chats = await window.SC.getChats(currentVid);
  renderChats(chats);
};

window.openChat = (vid) => openVisitor(vid);
