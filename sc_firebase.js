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

async function getDeviceInfo() {
  const ua = navigator.userAgent;
  let model = 'Unknown', os = 'Unknown', browser = 'Unknown';

  // 1. Android / iPhone model
  let m = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build|\))/i);
  if (m) model = m[1].trim();
  else if (/iPhone/.test(ua)) model = 'iPhone';
  else if (/iPad/.test(ua)) model = 'iPad';
  else if (/Windows NT 10/.test(ua)) model = 'Windows 10/11 PC';
  else if (/Windows NT 6\.3/.test(ua)) model = 'Windows 8.1 PC';
  else if (/Windows NT 6\.1/.test(ua)) model = 'Windows 7 PC';
  else if (/Macintosh/.test(ua)) model = 'Mac';
  else if (/Linux/.test(ua) && !/Android/.test(ua)) model = 'Linux PC';

  // 2. Client Hints API (behtar model ke liye)
  try {
    if (navigator.userAgentData) {
      const d = await navigator.userAgentData.getHighEntropyValues(['model', 'platform', 'platformVersion']);
      if (d.model) model = d.model;
      if (d.platform) os = d.platform + (d.platformVersion ? ' ' + d.platformVersion : '');
    }
  } catch (e) {}

  if (os === 'Unknown') {
    if (/Android (\d+)/i.test(ua)) os = 'Android ' + ua.match(/Android (\d+)/i)[1];
    else if (/iPhone OS/.test(ua)) os = 'iOS';
    else if (/Windows NT 10/.test(ua)) os = 'Windows 10/11';
    else if (/Mac OS X/.test(ua)) os = 'macOS';
    else if (/Linux/.test(ua)) os = 'Linux';
  }
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/Chrome\//.test(ua) && !/Edg/.test(ua)) browser = 'Chrome';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = 'Safari';

  return {
    model, os, browser,
    platform: navigator.platform || '-',
    screen: screen.width + 'x' + screen.height,
    language: navigator.language || '-',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '-'
  };
}

async function getVid() {
  let vid = localStorage.getItem('sc_vid');
  if (!vid) {
    vid = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
    localStorage.setItem('sc_vid', vid);
  }
  return vid;
}

window.SC = {
  db, collection, addDoc, getDocs, query, where, doc, setDoc, serverTimestamp, getDeviceInfo, getVid,
  site: document.documentElement.dataset.site || 'unknown',

  async logVisit() {
    const key = 'sc_fb_seen_' + this.site;
    if (localStorage.getItem(key)) return;
    const vid = await getVid();
    const info = await getDeviceInfo();
    const name = localStorage.getItem('sc_user_name') || localStorage.getItem('studycare_name_ps_v1') || null;
    await addDoc(collection(db, 'visits'), {
      site: this.site, page: location.pathname,
      visitor_id: vid, user_name: name,
      model: info.model, device_info: info,
      created_at: serverTimestamp()
    });
    localStorage.setItem(key, '1');
  },

  async logUser(name) {
    const vid = await getVid();
    const info = await getDeviceInfo();
    localStorage.setItem('sc_user_name', name);
    await setDoc(doc(db, 'users', vid), {
      site: this.site, visitor_id: vid, name,
      model: info.model, device_info: info,
      updated_at: serverTimestamp()
    }, { merge: true });
  },

  async logTest(data) {
    const vid = await getVid();
    const info = await getDeviceInfo();
    await addDoc(collection(db, 'tests'), {
      site: this.site, visitor_id: vid,
      name: data.name || localStorage.getItem('sc_user_name') || 'Anonymous',
      chapter: data.chapter || '-',
      score: data.score, total: data.total, pct: data.pct,
      model: info.model, device_info: info,
      created_at: serverTimestamp()
    });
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
