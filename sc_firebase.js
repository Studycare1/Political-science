import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getFirestore, collection, addDoc, getDocs, query, where, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyCjg_Dt86mKEgP5k1gVIKjMCw5BkxJLgf8",
  authDomain: "visitors-26ec7.firebaseapp.com",
  projectId: "visitors-26ec7",
  storageBucket: "visitors-26ec7.firebasestorage.app",
  messagingSenderId: "50480298775",
  appId: "1:50480298775:web:bca72131c17aa19b2d9552",
  measurementId: "G-NC7N8GLH4B"
};

const app = getApps().find(a => a.name === 'visitors26ec7') ? getApp('visitors26ec7') : initializeApp(firebaseConfig, 'visitors26ec7');
const db = getFirestore(app);

function getDeviceModel() {
  const ua = navigator.userAgent;
  let m = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build|\))/i);
  if (m) return m[1].trim();
  m = ua.match(/iPhone\s*OS\s*([\d_]+)/i);
  if (m) return 'iPhone (iOS ' + m[1].replace(/_/g, '.') + ')';
  m = ua.match(/iPad[^;]*;\s*CPU\s*OS\s*([\d_]+)/i);
  if (m) return 'iPad (iOS ' + m[1].replace(/_/g, '.') + ')';
  if (/Windows NT 10/.test(ua)) return 'Windows 10/11 PC';
  if (/Macintosh/.test(ua)) return 'Mac';
  if (/Linux/.test(ua) && !/Android/.test(ua)) return 'Linux PC';
  return 'Unknown Device';
}

window.SC = {
  db, collection, addDoc, getDocs, query, where, doc, setDoc, serverTimestamp, getDeviceModel,
  site: document.documentElement.dataset.site || 'political-science',
  async logVisit() {
    const key = 'sc_fb_seen_' + this.site;
    if (localStorage.getItem(key)) return;
    let vid = localStorage.getItem('sc_vid');
    if (!vid) {
      vid = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
      localStorage.setItem('sc_vid', vid);
    }
    const name = localStorage.getItem('sc_user_name') || localStorage.getItem('studentName') || null;
    await addDoc(collection(db, 'visits'), {
      site: this.site, page: location.pathname, visitor_id: vid, user_name: name,
      model: getDeviceModel(), created_at: serverTimestamp()
    });
    localStorage.setItem(key, '1');
  },
  async logTest(data) {
    const vid = localStorage.getItem('sc_vid') || 'unknown';
    await addDoc(collection(db, 'tests'), {
      site: this.site, visitor_id: vid,
      name: data.name || localStorage.getItem('sc_user_name') || 'Anonymous',
      chapter: data.chapter, score: data.score, total: data.total, pct: data.pct,
      model: getDeviceModel(), created_at: serverTimestamp()
    });
  },
  async logUser(name) {
    const vid = localStorage.getItem('sc_vid') || 'unknown';
    await setDoc(doc(db, 'users', vid), {
      site: this.site, visitor_id: vid, name: name, model: getDeviceModel(), updated_at: serverTimestamp()
    }, { merge: true });
    localStorage.setItem('sc_user_name', name);
  },
  async getVisitors() {
    const snap = await getDocs(query(collection(db, 'visits'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a,b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  },
  async getTests() {
    const snap = await getDocs(query(collection(db, 'tests'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a,b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  },
  async getUsers() {
    const snap = await getDocs(query(collection(db, 'users'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr;
  }
};
