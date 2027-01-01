import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getFirestore, collection, addDoc, getDocs, query, where, doc, setDoc, deleteDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDdlYUW5ib0jY8RRPdTiRV5XCOPA2FZoec",
  authDomain: "new-6bf20.firebaseapp.com",
  projectId: "new-6bf20",
  storageBucket: "new-6bf20.firebasestorage.app",
  messagingSenderId: "738670530020",
  appId: "1:738670530020:web:5a1a77cd6aff424923cbf1"
};

const app = getApps().find(a => a.name === 'studycareNewData')
  ? getApp('studycareNewData')
  : initializeApp(firebaseConfig, 'studycareNewData');
const db = getFirestore(app);

window.SC = {
  db, collection, addDoc, getDocs, query, where, doc, setDoc, deleteDoc, serverTimestamp,
  site: document.documentElement.dataset.site || 'unknown',

  async logVisit(data = {}) {
    const entry = {
      site: this.site, page: location.pathname,
      user_name: localStorage.getItem('studycare_name_ps_v1') || 'Anonymous',
      visitor_id: localStorage.getItem('sc_vid_' + this.site) || (() => {
        const id = 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        localStorage.setItem('sc_vid_' + this.site, id);
        return id;
      })(),
      ip: data.device?.ip || 'unknown',
      device: data.device || {},
      time: data.time || new Date().toLocaleString('hi-IN'),
      created_at: serverTimestamp()
    };
    try { await addDoc(collection(db, 'visits'), entry); } catch (e) { console.warn(e); }
  },

  async logUser(name) {
    try {
      await addDoc(collection(db, 'users'), {
        site: this.site, name: name,
        time: new Date().toLocaleString('hi-IN'),
        created_at: serverTimestamp()
      });
    } catch (e) { console.warn(e); }
  },

  async logTest(data) {
    try {
      await addDoc(collection(db, 'tests'), {
        site: this.site, ...data,
        time: new Date().toLocaleString('hi-IN'),
        created_at: serverTimestamp()
      });
    } catch (e) { console.warn(e); }
  },

  async getVisitors() {
    const snap = await getDocs(query(collection(db, 'visits'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  },
  async getUsers() {
    const snap = await getDocs(query(collection(db, 'users'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr;
  },
  async getTests() {
    const snap = await getDocs(query(collection(db, 'tests'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  }
};

window.SC_QUEUE_PUSH = function(type, data) {
  if (!window.SC) return;
  if (type === 'logUser')  return window.SC.logUser(data);
  if (type === 'logTest')  return window.SC.logTest(data);
  if (type === 'logVisit') return window.SC.logVisit(data);
};

if (window.__scQueue && window.__scQueue.length) {
  const q = window.__scQueue.slice();
  window.__scQueue = [];
  q.forEach(([type, data]) => window.SC_QUEUE_PUSH(type, data));
}
