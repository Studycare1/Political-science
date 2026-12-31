import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getFirestore, collection, addDoc, getDocs, query, where, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDdlYUW5ib0jY8RRPdTiRV5XCOPA2FZoec",
  authDomain: "new-6bf20.firebaseapp.com",
  projectId: "new-6bf20",
  storageBucket: "new-6bf20.firebasestorage.app",
  messagingSenderId: "738670530020",
  appId: "1:738670530020:web:5a1a77cd6aff424923cbf1",
  measurementId: "G-ZGCPPCVWS2"
};

const app = getApps().find(a => a.name === 'studycareNewData')
  ? getApp('studycareNewData')
  : initializeApp(firebaseConfig, 'studycareNewData');
const db = getFirestore(app);

async function getDeviceInfo() {
  const ua = navigator.userAgent;
  let model = 'Unknown Device', os = 'Unknown OS', browser = 'Unknown Browser';
  let m = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build|\))/i);
  if (m && m[1]) model = m[1].trim();
  else if (/iPhone/.test(ua)) model = 'iPhone';
  else if (/iPad/.test(ua)) model = 'iPad';
  else if (/Windows NT 10/.test(ua)) model = 'Windows 10/11 PC';
  else if (/Macintosh/.test(ua)) model = 'Mac';
  else if (/Linux/.test(ua) && !/Android/.test(ua)) model = 'Linux PC';
  try {
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
      const d = await navigator.userAgentData.getHighEntropyValues(['model', 'platform', 'platformVersion']);
      if (d.model && d.model.trim() !== '') model = d.model.trim();
      if (d.platform) os = d.platform + (d.platformVersion ? ' ' + d.platformVersion : '');
    }
  } catch (e) {}
  if (/Android\s*([\d.]+)/i.test(ua)) os = 'Android ' + ua.match(/Android\s*([\d.]+)/i)[1];
  else if (/Windows NT/.test(ua)) os = 'Windows';
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/Chrome\//.test(ua) && !/Edg/.test(ua)) browser = 'Chrome';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = 'Safari';
  return {
    model, os, browser,
    platform: navigator.platform || '-',
    screen: screen.width + 'x' + screen.height,
    lang: navigator.language || '-',
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '-',
    ua
  };
}

function getOrCreateVid() {
  let vid = localStorage.getItem('sc_vid_new');
  if (!vid) {
    vid = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
    localStorage.setItem('sc_vid_new', vid);
  }
  return vid;
}

window.SC = {
  db, collection, addDoc, getDocs, query, where, doc, setDoc, serverTimestamp, getDeviceInfo,
  site: document.documentElement.dataset.site || 'unknown',

  async logVisit() {
    const vid = getOrCreateVid();
    const info = await getDeviceInfo();
    const name = localStorage.getItem('sc_user_name') || localStorage.getItem('studycare_name_ps_v1') || 'Anonymous';
    await addDoc(collection(db, 'visits'), {
      site: this.site, page: location.pathname,
      visitor_id: vid, user_name: name,
      model: info.model, os: info.os, browser: info.browser,
      device_info: info, created_at: serverTimestamp()
    });
  },

  async logUser(name) {
    const vid = getOrCreateVid();
    const info = await getDeviceInfo();
    localStorage.setItem('sc_user_name', name);
    await setDoc(doc(db, 'users', vid), {
      site: this.site, visitor_id: vid, name: name,
      model: info.model, os: info.os, browser: info.browser,
      device_info: info, updated_at: serverTimestamp()
    }, { merge: true });
  },

  async logTest(data) {
    const vid = getOrCreateVid();
    const info = await getDeviceInfo();
    await addDoc(collection(db, 'tests'), {
      site: this.site, visitor_id: vid,
      name: data.name || localStorage.getItem('sc_user_name') || 'Anonymous',
      chapter: data.chapter, score: data.score, total: data.total, pct: data.pct,
      wrong: data.wrong || 0, unattempted: data.unattempted || 0,
      timeTaken: data.timeTaken || '-',
      totalClicks: data.totalClicks || 0,
      clickHistory: data.clickHistory || [],
      answers: data.answers || {},
      doubts: data.doubts || [],
      model: info.model, os: info.os, browser: info.browser,
      device_info: info, created_at: serverTimestamp()
    });
  },

  async getAllVisitors() {
    const snap = await getDocs(collection(db, 'visits'));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  },
  async getAllTests() {
    const snap = await getDocs(collection(db, 'tests'));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  },
  async getAllUsers() {
    const snap = await getDocs(collection(db, 'users'));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr;
  },
  async getVisitors() {
    const snap = await getDocs(query(collection(db, 'visits'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  },
  async getTests() {
    const snap = await getDocs(query(collection(db, 'tests'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  },
  async getUsers() {
    const snap = await getDocs(query(collection(db, 'users'), where('site', '==', this.site)));
    const arr = []; snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    return arr;
  }
};
window.dispatchEvent(new Event('SC_READY'));
