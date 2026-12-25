(() => {
'use strict';
/* ================= helpers ================= */
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const thisMonth = () => todayISO().slice(0, 7);
const safe = (fn) => async (...a) => { try { await fn(...a); } catch (err) { routeErr(err); } };
const classLabel = (u) => `${u.program || '—'}${u.branch && u.branch !== 'General' ? ' · ' + u.branch : ''}`;
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DAYS_SHORT = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
/* v112: system sirf BCA + BBA departments ke liye — picker/defaults me wahi dikhega */
const PROGRAMS = {
  'BCA': { sems: 6, branches: ['General'] },
  'BBA': { sems: 6, branches: ['General'] },
};

/* ================= i18n ================= */
const LANG = {
  en: { overview:'Overview', students:'Students', teachers:'Teachers', timetable:'Timetable', reports:'Reports', requests:'Leaves & Fixes', announce:'Announcements', audit:'Audit Log', mark:'Mark Attendance', marks:'Marks Entry', sessions:'My Sessions', attendance:'My Attendance', selfmark:'Self Mark (QR)', leave:'Apply Leave', child:'My Child', childMarks:'Marks Report', childAssn:'Assignments', childTT:'Weekly Timetable', childLeaves:'Leaves', save:'Save', load:'Load Students', allPresent:'All Present', print:'Print', export:'Export', threshold:'Attendance Threshold', present:'Present', late:'Late', absent:'Absent', date:'Date', subject:'Subject', program:'Program', branch:'Branch', semester:'Semester', section:'Section', dwr:'Daily Report', dwreports:'Daily Reports', assn:'Assignments', progress:'Progress Report', archive:'Archive & Rollover' },
  hi: { overview:'अवलोकन', students:'छात्र', teachers:'शिक्षक', timetable:'समय-सारणी', reports:'रिपोर्ट', requests:'अवकाश व सुधार', announce:'सूचनाएँ', audit:'ऑडिट लॉग', mark:'उपस्थिति लगाएँ', marks:'अंक प्रविष्टि', sessions:'मेरे सत्र', attendance:'मेरी उपस्थिति', selfmark:'स्वयं उपस्थित (QR)', leave:'अवकाश लगाएँ', child:'मेरा बच्चा', childMarks:'अंक रिपोर्ट', childAssn:'गृहकार्य', childTT:'समय-सारणी', childLeaves:'अवकाश', save:'सहेजें', load:'छात्र लोड करें', allPresent:'सब उपस्थित', print:'प्रिंट', export:'एक्सपोर्ट', threshold:'उपस्थिति सीमा', present:'उपस्थित', late:'देर', absent:'अनुपस्थित', date:'दिनांक', subject:'विषय', program:'प्रोग्राम', branch:'शाखा', semester:'सेमेस्टर', section:'वर्ग', dwr:'दैनिक रिपोर्ट', dwreports:'दैनिक रिपोर्ट', assn:'गृहकार्य', progress:'प्रगति रिपोर्ट', archive:'आर्काइव' },
};
const t = (k) => (LANG[state.lang] && LANG[state.lang][k]) || LANG.en[k] || k;

function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`; el.textContent = msg;
  const box = $('#toastBox'); if (box) box.appendChild(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 4200);
}
/* v106: null-DOM error router — stale/mixed cache self-heal (purge SW+caches, reload once), else quiet notice */
let _healing = false;
function routeErr(err) {
  const m = (err && err.message) || String(err);
  if (!/properties of null|properties of undefined/.test(m)) { toast(m, 'error'); return; }
  healReload();
}
function healReload() {
  if (_healing) return;
  _healing = true;
  try {
    if (sessionStorage.getItem('ams_healed')) { toast('Kuch section load nahi hua — page reload karke dobara try karo.', 'error'); _healing = false; return; }
    sessionStorage.setItem('ams_healed', '1');
    const purge = (window.caches && caches.keys) ? caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).catch(() => {}) : Promise.resolve();
    const unreg = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) ? navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))).catch(() => {}) : Promise.resolve();
    let done = false;
    const finish = () => { if (done) return; done = true; location.reload(); };
    Promise.all([purge, unreg]).then(finish, finish);
    setTimeout(finish, 1500);
  } catch { _healing = false; }
}
window.addEventListener('error', (e) => { if (e && e.message && /properties of null|properties of undefined/.test(e.message) && state && state.user) healReload(); });
window.addEventListener('unhandledrejection', (e) => { const m = e && e.reason && (e.reason.message || String(e.reason)); if (m && /properties of null|properties of undefined/.test(m) && state && state.user) healReload(); });
function countUp(el, val, suffix = '') {
  if (!el) return;
  const dur = 900, start = performance.now();
  const step = (tm) => { const p = Math.min(1, (tm - start) / dur); el.textContent = Math.round(val * (1 - Math.pow(1 - p, 3))) + suffix; if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function confetti() {
  const c = document.createElement('canvas');
  c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:999';
  document.body.appendChild(c); c.width = innerWidth; c.height = innerHeight;
  const x = c.getContext('2d');
  const P = [...Array(130)].map(() => ({ x: Math.random()*c.width, y: -20 - Math.random()*c.height/2, r: 4+Math.random()*6, c: `hsl(${Math.random()*360},90%,60%)`, vy: 2+Math.random()*4, vx: -1+Math.random()*2, a: Math.random()*6 }));
  let tm = 0;
  (function f(){ tm++; x.clearRect(0,0,c.width,c.height);
    P.forEach(p => { p.x+=p.vx; p.y+=p.vy; p.a+=.1; x.save(); x.translate(p.x,p.y); x.rotate(p.a); x.fillStyle=p.c; x.fillRect(-p.r/2,-p.r/2,p.r,p.r*.6); x.restore(); });
    tm < 180 ? requestAnimationFrame(f) : c.remove(); })();
}
const DEVICE_ID = (() => { let d = localStorage.getItem('ams_device'); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()); localStorage.setItem('ams_device', d); } return d; })();

/* ================= logo & campus ================= */
const GL_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M32 2 58 12v22c0 15-11 25-26 28C17 59 6 49 6 34V12Z" fill="#24387f" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/><text x="32" y="39" text-anchor="middle" font-family="Arial" font-size="21" font-weight="700" fill="#fff">GL</text></svg>`;
function mountLogo(el) {
  const img = document.createElement('img');
  img.src = 'assets/logo.png'; img.alt = 'GLBIM';
  img.onload = () => { el.innerHTML = ''; el.appendChild(img); };
  img.onerror = () => { el.innerHTML = GL_SVG; };
  setTimeout(() => { if (!el.firstChild) el.innerHTML = GL_SVG; }, 1500);
}
['brandLogoBig','brandLogoSmall','brandLogoSide'].forEach((id) => { const el = document.getElementById(id); if (el) mountLogo(el); });
(() => { const cb = $('#campusBg'); if (!cb) return; const t2 = new Image(); t2.onload = () => { cb.style.backgroundImage = 'url(assets/campus.jpg)'; }; t2.src = 'assets/campus.jpg'; })();

/* ================= theme ================= */
function setTheme(dark) {
  document.body.classList.toggle('dark', dark);
  localStorage.setItem('ams_theme', dark ? 'dark' : 'light');
  document.querySelectorAll('.themeToggle').forEach((b) => { b.textContent = dark ? 'Light' : 'Dark'; });
}
document.querySelectorAll('.themeToggle').forEach((b) => b.addEventListener('click', () => setTheme(!document.body.classList.contains('dark'))));
setTheme(localStorage.getItem('ams_theme') ? localStorage.getItem('ams_theme') === 'dark' : false);

/* ================= state & api ================= */
const state = {
  token: localStorage.getItem('ams_token') || null, user: null, roster: [], marks: new Map(),
  section: null, focusIdx: 0, smSession: null, smTimer: null, smRotTimer: null,
  voiceOn: false, settings: { threshold: 75 }, sections: ['A', 'B', 'C'], branches: null,
  lang: localStorage.getItem('ams_lang') || 'en',
  smStream: null,
};
const pctClass = (p) => { const th = state.settings.threshold || 75; return p >= th ? 'good' : p >= (th - 25) ? 'warn' : 'bad'; };
const mySubjects = () => (Array.isArray(state.user && state.user.subjects) ? state.user.subjects.filter(Boolean) : []);

 $('#langBtn').addEventListener('click', () => {
  state.lang = state.lang === 'en' ? 'hi' : 'en';
  localStorage.setItem('ams_lang', state.lang);
  toast(state.lang === 'hi' ? 'भाषा: हिंदी 🌐' : 'Language: English 🌐', 'info');
  if (state.user) { buildNav(); go(state.section); }
});

function saveSession(token, user) { state.token = token; state.user = user; localStorage.setItem('ams_token', token); localStorage.setItem('ams_user', JSON.stringify(user)); }
function clearSession() { state.token = null; state.user = null; localStorage.removeItem('ams_token'); localStorage.removeItem('ams_user'); }
function showLogin() { $('#view-app').hidden = true; $('#view-login').hidden = false; }
async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(path, { ...opts, headers });
  let data = null; try { data = await res.json(); } catch {}
  if (!res.ok) {
    if (res.status === 401 && state.token) { clearSession(); showLogin(); toast('⏳ Session expire ho gaya — dobara login karo.', 'info'); }
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}
async function downloadFile(url, filename) {
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${state.token}` } });
    if (!res.ok) throw new Error('Download failed.');
    const u = URL.createObjectURL(await res.blob());
    const a = document.createElement('a'); a.href = u; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(u);
    toast('Downloaded.');
  } catch (err) { toast(err.message, 'error'); }
}

/* ================= login (2FA + setup wizard + demo-hide) ================= */
let pending2fa = null;
function bindLogin() {
  const err = $('#loginError'), btn = $('#loginBtn');
  document.querySelectorAll('.chip').forEach((ch) => ch.addEventListener('click', () => { $('#username').value = ch.dataset.u; $('#password').value = ch.dataset.p; err.hidden = true; }));
  $('#togglePw').addEventListener('click', () => { $('#password').type = $('#password').type === 'password' ? 'text' : 'password'; });
  /* v12: generic show/hide + clear-form wiring for entry forms (delegated) */
  document.addEventListener('click', (e) => {
    const pw = e.target.closest('.pw-toggle[data-target]');
    if (pw) { const inp = document.getElementById(pw.dataset.target); if (inp) { inp.type = inp.type === 'password' ? 'text' : 'password'; pw.textContent = inp.type === 'password' ? '👁' : '🙈'; } return; }
    const clr = e.target.closest('[data-reset]');
    if (clr) { const f = document.getElementById(clr.dataset.reset); if (f) { f.reset(); toast('Form cleared', 'info'); } }
  });
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true; btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      if (pending2fa) {
        const r = await fetch('/api/login/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: pending2fa, code: $('#otpInput').value }) });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || `OTP failed (${r.status}).`);
        pending2fa = null;
        saveSession(data.token, data.user); startApp();
        toast(`Welcome, ${data.user.name.split(' ')[0]}! 👋`);
      } else {
        btn.textContent = 'Signing in… (cold start? 30–50s)';
        const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: $('#username').value, password: $('#password').value }) });
        let data;
        try { data = await res.json(); }
        catch { throw new Error(`Server ne galat jawab diya (${res.status}) — Render cold start ho sakta hai, 1 min baad retry karo.`); }
        if (!res.ok) throw new Error(data.error || `Login failed (${res.status}).`);
        if (data.need2fa) {
          pending2fa = data.username;
          $('#loginStep1').hidden = true;
          const demoBox = document.querySelector('.demo-box'); if (demoBox) demoBox.hidden = true;
          $('#loginStep2').hidden = false;
          $('#otpHint').textContent = data.devCode ? `📧 Console mode — OTP: ${data.devCode}` : '📧 OTP email par bheja gaya (5 min).';
          btn.textContent = 'Verify OTP →'; btn.disabled = false;
          setTimeout(() => $('#otpInput').focus(), 50);
          return;
        }
        saveSession(data.token, data.user); startApp();
        toast(`Welcome, ${data.user.name.split(' ')[0]}! 👋`);
      }
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
    btn.disabled = false;
    if (!pending2fa) btn.textContent = 'Sign in →';
  });

  fetch('/api/setup/status').then((r) => r.json()).then((st) => {
    if (st.needsSetup) {
      const box = document.createElement('div');
      box.style.cssText = 'background:var(--green-soft);color:var(--green);text-align:left;cursor:pointer;margin-top:14px;padding:14px;border-radius:10px;font-size:.86rem;';
      box.innerHTML = '<strong>⚙️ First-time Setup:</strong> Abhi koi admin nahi hai. Click karke pehla admin account banao →';
      box.addEventListener('click', openSetupWizard);
      const demo = document.querySelector('.demo-box');
      if (demo) demo.before(box); else $('.auth-card').appendChild(box);
    }
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!st.canShowDemo && !isLocal) { const d = document.querySelector('.demo-box'); if (d) d.hidden = true; }
  }).catch(() => {});
}
function openSetupWizard() {
  if ($('#setupModal')) return;
  const host = $('.auth-card');
  host.insertAdjacentHTML('beforeend', `
    <div id="setupModal" class="modal" style="position:fixed;">
      <div class="modal-box" style="text-align:left;max-width:380px;">
        <h2>First-Time Setup</h2>
        <p class="muted small" style="margin-bottom:14px;">Pehla admin account banao. Ye sirf tab tak accessible hai jab tak koi admin na ho. Password strong rakho (min 8 chars).</p>
        <div style="display:grid;gap:12px;">
          <input class="input" id="suName" placeholder="Your full name" />
          <input class="input" id="suUser" placeholder="Admin username" />
          <input class="input" id="suPass" type="password" placeholder="Password (min 8 chars)" />
          <input class="input" id="suEmail" type="email" placeholder="Email (optional, for alerts)" />
          <button class="btn btn-primary btn-block" id="suGo">👑 Create Admin Account</button>
          <button class="btn btn-ghost btn-block" id="suCancel">Cancel</button>
        </div>
      </div>
    </div>`);
  $('#suCancel').addEventListener('click', () => $('#setupModal').remove());
  $('#suGo').addEventListener('click', safe(async () => {
    const r = await fetch('/api/setup/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: $('#suName').value, username: $('#suUser').value, password: $('#suPass').value, email: $('#suEmail').value }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Setup failed.');
    $('#setupModal').remove();
    toast(d.message);
    document.querySelectorAll('.auth-card > div[style*="green"]').forEach((el) => el.remove());
    $('#username').value = $('#suUser').value; $('#password').value = '';
    $('#username').focus();
  }));
}

/* ================= navigation ================= */
const SVG = (p, s = 17) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  overview: SVG('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  students: SVG('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M17.5 14.7c2.4.7 4 2.3 4 5.3"/>'),
  teachers: SVG('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4"/><path d="M8 20h8"/><path d="M7 8.5h6M7 11.5h4"/>'),
  timetable: SVG('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10.5h18"/>'),
  dwreports: SVG('<path d="M9 4h6v3H9z"/><path d="M15 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>'),
  progress: SVG('<path d="M3 17l6-6 4 4 8-9"/><path d="M15.5 6H21v5.5"/>'),
  reports: SVG('<path d="M6 20v-7M12 20V5M18 20v-4"/><path d="M3 20h18"/>'),
  archive: SVG('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/>'),
  requests: SVG('<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>'),
  announce: SVG('<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
  audit: SVG('<path d="M12 22s8-3.5 8-10V5.5L12 2 4 5.5V12c0 6.5 8 10 8 10z"/><path d="M9 11.5l2 2 4-4.5"/>'),
  mark: SVG('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 13.5l2 2 4-4"/>'),
  marks: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  dwr: SVG('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h6"/>'),
  sessions: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  attendance: SVG('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10.5h18"/><path d="M9 15.5l2 2 4-4"/>'),
  selfmark: SVG('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M12 18h.01"/>'),
  leave: SVG('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  child: SVG('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>'),
  childMarks: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  childAssn: SVG('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
  childTT: SVG('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10.5h18"/>'),
  childLeaves: SVG('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  assn: SVG('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
  users: SVG('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M17.5 14.7c2.4.7 4 2.3 4 5.3"/>', 19),
  clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 19),
  chart: SVG('<path d="M6 20v-7M12 20V5M18 20v-4"/><path d="M3 20h18"/>', 19),
  internal: SVG('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6"/><path d="M9.5 11.5h.01M12 11.5h.01M14.5 11.5h.01M9.5 14.5h.01M12 14.5h.01M14.5 14.5h.01"/><path d="M9.5 18h5"/>'),
  reportBuilder: SVG('<rect x="3" y="4" width="18" height="6" rx="1.5"/><path d="M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9"/><path d="M9 14.5h6M9 17h4"/>'),
};
const NAVS = {
  admin: [ ['overview',''],['students',''],['teachers',''],['timetable',''],['dwreports',''],['progress',''],['internal',''],['reports',''],['reportBuilder',''],['archive',''],['requests',''],['announce',''],['audit',''] ],
  teacher: [ ['mark',''],['marks',''],['internal',''],['reportBuilder',''],['dwr',''],['assn',''],['notes',''],['progress',''],['timetable',''],['sessions',''] ],
  student: [ ['attendance',''],['assn',''],['notes',''],['selfmark',''],['leave',''],['timetable',''] ],
  parent: [ ['pnotifs',''],['child',''],['childMarks',''],['childAssn',''],['childNotes',''],['childTT',''],['childLeaves',''] ],
};
const NAV_TITLES = { overview:'Overview', students:'Manage Students', teachers:'Manage Teachers', timetable:'Timetable', dwreports:'Daily Work Reports (Principal)', reports:'Reports', requests:'Leaves & Corrections', announce:'Announcements', audit:'Audit Log', mark:'Mark Attendance', marks:'Marks Entry', internal:'Internal Marks (25)', reportBuilder:'Custom Report Builder', dwr:'Daily Work Report', sessions:'My Sessions', attendance:'My Attendance', selfmark:'Self Mark Attendance', leave:'Apply for Leave', child:'My Child', childMarks:'Marks Report', childAssn:'Assignments', childNotes:'Class Notes', childTT:'Weekly Timetable', childLeaves:'Leave Applications', pnotifs:'Notifications', notes:'Class Notes', assn:'Assignments', progress:'Student Progress Report (SPR)', archive:'Archive & Year Rollover' };
function navLabel(id) { return LANG.en[id] ? t(id) : (NAV_TITLES[id] || id); } /* v112: naye views ka label NAV_TITLES se */

function buildNav() {
  const nav = $('#navLinks');
  nav.innerHTML = NAVS[state.user.role].map(([id], i) =>
    `<button class="nav-link" data-nav="${id}">${IC[id] ? `<span class="nav-ic c${i % 6}">${IC[id]}</span>` : ''}<span class="nav-txt">${navLabel(id)}</span></button>`).join('');
  nav.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => go(b.dataset.nav)));
}
async function startApp() {
  $('#view-login').hidden = true; $('#view-app').hidden = false;
  try {
    state.settings = await api('/api/settings');
    const secs = state.settings && state.settings.sections;
    if (Array.isArray(secs) && secs.length) state.sections = secs;
    /* v116: dynamic branches load */
    if (state.settings.branches) state.branches = state.settings.branches;
  } catch {}
  $('#avatar').textContent = state.user.name.charAt(0).toUpperCase();
  $('#userName').textContent = state.user.name;
  $('#userRole').textContent = { admin:'Administrator', teacher:'Teacher', student:'Student', parent:'Parent' }[state.user.role];
  $('#roleBadge').textContent = state.user.role === 'student'
    ? `${classLabel(state.user)} · Sem ${state.user.semester ?? '—'}${state.user.section ? ' · ' + state.user.section : ''}`
    : state.user.role === 'parent' ? 'Parent Portal · read-only'
    : state.user.role === 'admin' ? 'Admin Console · GLBIM' : 'Teacher Portal · GLBIM';
  $('#dateBadge').textContent = new Date().toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
  buildNav();
  renderAnnouncements();
  checkNotifications();
  const smParam = new URLSearchParams(location.search).get('sm');
  if (smParam && state.user.role === 'student') { go('selfmark'); setTimeout(() => { const i = $('#smSessionInput'); if (i) i.value = smParam; }, 400); return; }
  go(NAVS[state.user.role][0][0]);
}
let _charts = [];
function killCharts() { _charts.forEach((c) => { try { c.destroy(); } catch {} }); _charts = []; }
function go(id) {
  stopVoice(); stopSMTimers(); killCharts();
  state.section = id; state.focusIdx = 0;
  document.querySelectorAll('#navLinks .nav-link').forEach((b) => b.classList.toggle('active', b.dataset.nav === id));
  const def = SECTIONS[state.user.role][id];
  const pt = $('#pageTitle'); if (pt) { pt.textContent = NAV_TITLES[id] || id; pt.className = 'grad-text'; }
  const pc = $('#pageContent'); if (pc) pc.innerHTML = def.html();
  if (def.init) Promise.resolve(def.init()).catch((e) => routeErr(e));
}
const refresh = () => go(state.section);
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input,select,textarea') || !state.user || $('#view-app').hidden || e.ctrlKey || e.metaKey) return;
  const n = Number(e.key);
  if (n >= 1 && n <= NAVS[state.user.role].length) go(NAVS[state.user.role][n-1][0]);
});

/* ================= notifications & announcements ================= */
async function checkNotifications() {
  if (!('Notification' in window) || Notification.permission === 'denied') return;
  if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} if (Notification.permission !== 'granted') return; }
  try {
    if (state.user.role === 'student') {
      const st = await api('/api/me/attendance');
      const th = st.threshold || 75;
      if (st.total > 0 && st.percentage < th && localStorage.getItem('ams_lowwarn') !== String(st.percentage)) {
        localStorage.setItem('ams_lowwarn', String(st.percentage));
        new Notification('⚠️ Low Attendance — GLBIM', { body: `Attendance ${st.percentage}% (${th}% chahiye)!` });
      }
    }
    const { items } = await api('/api/announcements');
    if (items.length && items[0].id !== localStorage.getItem('ams_lastAnn')) {
      localStorage.setItem('ams_lastAnn', items[0].id);
      new Notification('📢 New Announcement — GLBIM', { body: items[0].title });
    }
  } catch {}
}
async function renderAnnouncements() {
  try {
    const { items } = await api('/api/announcements');
    const bar = $('#annBar'); if (!bar) return;
    bar.innerHTML = items.length ? `<div class="notice-board">${items.slice(0,3).map((a,i) => `<div class="sticky-note ${i%2?'tilt-r':''}"><i class="pin"></i><strong>📌 ${esc(a.title)}</strong><span class="muted small">${esc(a.body)} · ${a.ts.slice(0,10)}</span></div>`).join('')}</div>` : '';
  } catch {}
}

/* ================= pickers & utils ================= */
function wireProgramPicker(pSel, bSel, sSel, semPrefix = 'Sem ') {
  const fillBranches = () => {
    /* v116: branches ab dynamic — admin panel se set (state.branches), default PROGRAMS fallback */
    const bs = progBranches(pSel.value);
    bSel.innerHTML = bs.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
    bSel.disabled = bs.length === 1;
    fillSems();
  };
  const fillSems = () => { if (!sSel) return; const n = PROGRAMS[pSel.value].sems; sSel.innerHTML = Array.from({length:n},(_,i)=>`<option value="${i+1}">${semPrefix}${i+1}</option>`).join(''); };
  pSel.addEventListener('change', fillBranches);
  if (sSel) bSel.addEventListener('change', fillSems);
  return { set(p, b, s) { pSel.value = PROGRAMS[p] ? p : 'BCA'; fillBranches(); if (b && progBranches(pSel.value).includes(b)) bSel.value = b; fillSems(); if (sSel && s && Number(s) <= PROGRAMS[pSel.value].sems) sSel.value = String(Number(s)); } };
}
/* v116: per-program branch list — admin custom → PROGRAMS default fallback */
const progBranches = (p) => (state.branches && Array.isArray(state.branches[p]) && state.branches[p].length) ? state.branches[p] : ((PROGRAMS[p] || { branches: ['General'] }).branches);
const secOptions = (all) => (all ? '<option value="">All Sections</option>' : '<option value="">No Section</option>') +
  (Array.isArray(state.sections) && state.sections.length ? state.sections : ['A','B','C']).map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
/* v110: last-class memory — teacher/admin ka last used class (program·branch·sem·section) yaad rehta hai.
   Pehle har baar Sem 1 pe default hota tha → Load Students khali aata tha (students Sem 3/5/7 me the). */
function lastClassKey() { return `ams_class_${(state.user && state.user.id) || 'x'}`; }
function rememberClass(program, branch, semester, section) { try { localStorage.setItem(lastClassKey(), JSON.stringify({ program, branch, semester, section })); } catch {} }
function lastClass() { try { return JSON.parse(localStorage.getItem(lastClassKey()) || '{}'); } catch { return {}; } }
function wireSearch(inputSel, tbodySel) {
  const inp = $(inputSel); if (!inp) return;
  inp.addEventListener('input', () => {
    const q = inp.value.toLowerCase();
    $(tbodySel).querySelectorAll('tr').forEach((tr) => { tr.hidden = q && !tr.textContent.toLowerCase().includes(q); });
  });
}
const abbr = (s) => s === 'present' ? 'P' : s === 'late' ? 'L' : s === 'absent' ? 'A' : '·';
const cellCls = (s) => s === 'present' ? 'pill-good' : s === 'late' ? 'pill-warn' : s === 'absent' ? 'pill-bad' : '';

/* ================= v116: file attach utils (notes/assignments) — 512MB-safe =================
   Problem: teacher PURA ppt/pdf/photo share karna chahte hain, DB free tier 512MB hai.
   Solution: images canvas-se compress (90% chhoti), har file 8MB cap, 420MB quota guard,
   admin panel me live storage meter. Bada PDF ho to Drive link note me paste karne ka hint. */
const fmtSize = (b) => (Number(b) || 0) >= 1048576 ? ((Number(b) / 1048576).toFixed(1) + ' MB') : (Math.max(1, Math.round((Number(b) || 0) / 1024)) + ' KB');
const fileIcon = (mime, name) => {
  const m = String(mime || ''), n = String(name || '').toLowerCase();
  if (/pdf/.test(m) || n.endsWith('.pdf')) return '📕';
  if (/^image\//.test(m)) return '🖼️';
  if (/ppt|presentation/.test(m) || /\.pptx?$/.test(n)) return '📊';
  if (/word|document/.test(m) || /\.docx?$/.test(n)) return '📝';
  if (/video/.test(m)) return '🎬';
  return '📄';
};
const fileChipHtml = (f) => `<a class="btn btn-ghost btn-sm" style="text-decoration:none;" href="/api/files/${encodeURIComponent(f.id)}" target="_blank" rel="noopener" title="${esc(f.name || '')} — tap karke kholo/download karo">${fileIcon(f.mime, f.name)} ${esc((f.name || 'file').length > 34 ? (f.name || 'file').slice(0, 34) + '…' : (f.name || 'file'))} <span class="muted small">(${fmtSize(f.size)})</span></a>`;
async function fileToB64(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });
}
async function compressImageFile(file) {
  /* phone photos 3-8MB aate hain — max 1600px JPEG q0.72 → ~150-300KB */
  if (!/^image\//.test(file.type) || /gif|svg/.test(file.type)) return file;
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
    const max = 1600, sc = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
    const c = document.createElement('canvas'); c.width = Math.round((img.width || 1) * sc); c.height = Math.round((img.height || 1) * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.72));
    URL.revokeObjectURL(img.src);
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch { return file; }
}
async function uploadFilesToServer(fileList, statusSel) {
  const out = [];
  for (let i = 0; i < fileList.length; i++) {
    let f = fileList[i];
    f = await compressImageFile(f);
    if (f.size > 8 * 1024 * 1024) throw new Error(`${f.name} — 8MB se bada hai. Chhota version banao ya Google Drive link use karo.`);
    if (statusSel) { const el = $(statusSel); if (el) el.textContent = `⏳ Uploading ${i + 1}/${fileList.length}: ${f.name}…`; }
    const r = await api('/api/files', { method: 'POST', body: JSON.stringify({ name: f.name, mime: f.type || 'application/octet-stream', dataB64: await fileToB64(f) }) });
    out.push({ id: r.id, name: r.name, mime: r.mime, size: r.size });
  }
  if (statusSel) { const el = $(statusSel); if (el) el.textContent = ''; }
  return out;
}

/* ================= Excel helpers ================= */
/* v118: normKeys ab SAB non-alphanumeric hataata hai (apostrophe, dot, hyphen, bracket) —
   "Father's Name" → fathersname, "Admission No." → admissionno, "Roll-No" → rollno — sab match. */
const normKeys = (r) => { const o = {}; Object.keys(r || {}).forEach((k) => { o[String(k).toLowerCase().replace(/[^a-z0-9]/g, '')] = String(r[k] ?? '').trim(); }); return o; };
function parseExcelOrCSV(file) {
  return new Promise((resolve, reject) => {
    if (/\.xlsx$|\.xls$/i.test(file.name)) {
      if (!window.XLSX) return reject(new Error('Excel library load nahi hui — internet check karo (CDN).'));
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const wb = XLSX.read(new Uint8Array(reader.result), { type: 'array' });
          const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
          /* v118: ORIGINAL headers rakho ("Father's Name" jaisa) — matching mapImportRows khud normalize karke karta hai */
          resolve(rows.map((o) => { const c = {}; Object.keys(o || {}).forEach((k) => { c[String(k).trim()] = String(o[k] ?? '').trim(); }); return c; }));
        } catch (e) { reject(e); }
      };
      reader.onerror = () => reject(new Error('File read fail.'));
      reader.readAsArrayBuffer(file);
    } else {
      file.text().then((text) => {
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && l.replace(/,/g, '').trim());
        const parseLine = (line) => { const out = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') { q = !q; continue; } if (ch === ',' && !q) { out.push(cur); cur = ''; continue; } cur += ch; } out.push(cur); return out.map((s) => s.trim()); };
        /* v118: CSV me bhi original header text rakho — detection normalized pe, keys raw */
        const rawHead = lines.length ? parseLine(lines[0]) : [];
        let normHead = rawHead.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
        let start = 1;
        if (!normHead.includes('name') || !normHead.includes('username')) { rawHead.length = 0; rawHead.push('Role','Name','Roll No','Program','Branch','Semester','Section','Email','Username','Password'); normHead = rawHead.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, '')); start = 0; }
        const rows = [];
        for (let i = start; i < lines.length; i++) {
          const cells = parseLine(lines[i]); const o = {};
          rawHead.forEach((h, j) => { o[h] = cells[j] || ''; });
          rows.push(o);
        }
        resolve(rows);
      }).catch(reject);
    }
  });
}
function makeWorkbook(sheets, filename) {
  if (!window.XLSX) return toast('Excel library load nahi hui (CDN).', 'error');
  const wb = XLSX.utils.book_new();
  sheets.forEach(([name, ws, cols]) => { if (cols) ws['!cols'] = cols; XLSX.utils.book_append_sheet(wb, ws, name); });
  XLSX.writeFile(wb, filename);
}

/* ================= v113: INTERNAL MARKS + REPORT BUILDER VIEWS ================= */
const internalSheetView = {
  html: () => `
    <div class="card">
      <div class="card-head"><h2>Internal Marks (25) — Auto Sheet</h2><span class="badge-soft">Formula admin ne set kiya hai</span></div>
      <div class="entry-form">
        <div class="entry-sec">
          <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Class &amp; subject</b><small>ST-1 / ST-2 / PUT + attendance + discipline + assignment se Internal /25 auto-calc hota hai</small></div></div>
          <div class="entry-grid">
            <label class="f"><span>Program</span><select class="input" id="inProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
            <label class="f"><span>Branch</span><select class="input" id="inBranch"></select></label>
            <label class="f"><span>Semester</span><select class="input" id="inSem"></select></label>
            <label class="f"><span>Section</span><select class="input" id="inSec"><option value="">All</option>${secOptions()}</select><small class="hint">Khaali = saari sections</small></label>
            <label class="f"><span>Subject <em>*</em></span><input class="input" id="inSubject" list="inSubList" placeholder="e.g. DBMS" /><datalist id="inSubList">${mySubjects().map((s) => `<option>${esc(s)}</option>`).join('')}</datalist></label>
          </div>
        </div>
        <div class="entry-actions">
          <span class="spacer muted small" id="inSchemeNote">Formula load ho jayega Load pe</span>
          <button class="btn btn-primary" id="inLoad">${t('load')} →</button>
        </div>
      </div>
    </div>
    <div class="card" id="inCard" hidden>
      <div class="card-head"><h2 id="inTitle">Internal sheet</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" id="inCsv">⬇️ CSV</button>
          <button class="btn btn-ghost btn-sm" id="inPrint">🖨️ Print</button></div></div>
      <p class="muted small" style="margin:0 0 10px;">Test columns me marks bharo → <strong>Internal live calc</strong> hota hai → 💾 Save Components se record → 📤 Publish se student/parent/SPR me dikhta hai.</p>
      <div class="table-wrap"><table><thead id="inHead"></thead><tbody id="inList"></tbody></table></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
        <button class="btn btn-ghost" id="inSave">💾 Save Components</button>
        <button class="btn btn-primary" id="inPublish">📤 Publish Internal</button></div>
    </div>`,
  init: () => {
    const picker = wireProgramPicker($('#inProgram'), $('#inBranch'), $('#inSem'), '');
    const lc = lastClass();
    picker.set(lc.program || state.user.program || Object.keys(PROGRAMS)[0], lc.branch || state.user.branch || progBranches(lc.program || state.user.program || Object.keys(PROGRAMS)[0])[0], lc.semester || 1);
    if (lc.section) $('#inSec').value = lc.section;
    $('#inLoad').addEventListener('click', safe(loadInternalSheet));
    $('#inSave').addEventListener('click', safe(saveInternalComponents));
    $('#inPublish').addEventListener('click', safe(publishInternal));
    $('#inCsv').addEventListener('click', safe(internalCSV));
    $('#inPrint').addEventListener('click', () => window.print());
  },
};

const internalSetupView = {
  html: () => `
    <div class="card">
      <div class="card-head"><h2>Internal Marks Setup — Formula</h2><span class="badge-soft">Sab kuch admin set karega · har subject pe apply</span></div>
      <p class="muted small" style="margin:0 0 12px;">College pattern: <strong>75 university paper + 25 internal</strong>. Internal = ST-1 + ST-2 + PUT me se <strong>best-2</strong> (converted) + attendance + discipline + assignment. Weights, max marks, best-count, attendance slabs — sab dynamic hai.</p>
      <div class="settings-cols">
        <div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Internal total
              <input class="input" type="number" id="isTotal" min="1" max="100" style="max-width:100px;" /></label>
            <span id="isSum"></span>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;margin-top:12px;">
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Tests weight<input class="input" type="number" min="0" step="0.5" id="isWTest" style="max-width:90px;" /></label>
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Attendance weight<input class="input" type="number" min="0" step="0.5" id="isWAtt" style="max-width:90px;" /></label>
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Discipline weight<input class="input" type="number" min="0" step="0.5" id="isWDisc" style="max-width:90px;" /></label>
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Assignment weight<input class="input" type="number" min="0" step="0.5" id="isWAsgn" style="max-width:90px;" /></label>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;margin-top:12px;">
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Best-N of tests<input class="input" type="number" min="1" max="8" id="isBest" style="max-width:80px;" /></label>
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Rank / convert mode<select class="input" id="isRank" style="max-width:300px;"><option value="percent">percent — best-N ka avg % × weight (max alag ho to fair)</option><option value="raw">raw — best-N raw total ÷ unke max × weight</option></select></label>
          </div>
          <div style="margin-top:12px;">
            <label style="display:block;font-size:.8rem;font-weight:600;margin-bottom:6px;">📊 Exam columns (Marks Entry me isi naam se bharne hain)</label>
            <div id="isTests"></div>
            <button class="btn btn-ghost btn-sm" id="isAddTest">＋ Exam column</button>
          </div>
        </div>
        <div>
          <label style="display:block;font-size:.8rem;font-weight:600;margin-bottom:6px;">🎓 Attendance marks mode<select class="input" id="isAttMode" style="max-width:260px;"><option value="slab">slab — % range se marks</option><option value="proportional">proportional — att% × weight ÷ 100</option></select></label>
          <div id="isSlabs" style="margin-top:8px;"></div>
          <button class="btn btn-ghost btn-sm" id="isAddSlab">＋ Slab</button>
          <div style="margin-top:12px;">
            <label style="display:block;font-size:.8rem;font-weight:600;margin-bottom:6px;">📚 Assignment marks source<select class="input" id="isAsgnMode" style="max-width:260px;"><option value="manual">manual — teacher sheet me direct bhare</option><option value="auto">auto — submitted/total × weight</option></select></label>
            <p class="muted small" style="margin-top:6px;">Discipline teacher sheet me manually bharte hain.</p>
          </div>
          <div style="display:flex;gap:10px;margin-top:14px;">
            <button class="btn btn-primary" id="isSave">💾 Save Formula</button>
            <button class="btn btn-ghost" id="isReset">↩️ Default (25 = 10+5+5+5)</button>
          </div>
          <p class="muted small" style="margin-top:10px;">Example (default): ST-1 40/50, ST-2 45/50, PUT 55/75 → best-2 % = (80% + 90%) ÷ 2 = 85% → 8.5/10 · Att 92% → slab 4/5 · Discipline 5/5 · Assignment 4/5 → <strong>Internal = 21.5/25</strong></p>
        </div>
      </div>
    </div>`,
  init: () => {
    $('#isAddTest').addEventListener('click', () => { state.ischeme.tests.push({ label: `Test-${state.ischeme.tests.length + 1}`, max: 50 }); renderSchemeEditors(); });
    $('#isAddSlab').addEventListener('click', () => { state.ischeme.attendanceSlabs.push({ min: 0, marks: 0 }); renderSchemeEditors(); });
    $('#isSave').addEventListener('click', safe(saveInternalSetup));
    $('#isReset').addEventListener('click', safe(async () => { const { scheme } = await api('/api/internal/scheme?default=1'); state.ischeme = scheme; renderSchemeEditors(); toast('Default formula load ho gaya — Save dabana mat bhoolna.', 'info'); }));
    ['#isTotal', '#isWTest', '#isWAtt', '#isWDisc', '#isWAsgn'].forEach((sel) => $(sel).addEventListener('input', schemeSumHint));
    return loadInternalSetup();
  },
};

const rbView = {
  html: () => `
    <div class="card">
      <div class="card-head"><h2>Custom Report Builder</h2><span class="badge-soft">Columns tum chuno — print-ready output</span></div>
      <div class="entry-form">
        <div class="entry-sec">
          <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Class</b><small>Marks, attendance, internal — sab auto-load hoga</small></div></div>
          <div class="entry-grid">
            <label class="f"><span>Program</span><select class="input" id="rbProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
            <label class="f"><span>Branch</span><select class="input" id="rbBranch"></select></label>
            <label class="f"><span>Semester</span><select class="input" id="rbSem"></select></label>
            <label class="f"><span>Section</span><select class="input" id="rbSec"><option value="">All</option>${secOptions()}</select><small class="hint">Khaali = saari sections</small></label>
          </div>
        </div>
        <div class="entry-actions">
          <span class="spacer muted small" id="rbNote"></span>
          <button class="btn btn-primary" id="rbLoad">${t('load')} →</button>
        </div>
      </div>
    </div>
    <div class="card" id="rbBuilder" hidden>
      <div class="card-head"><h2>2 · Columns chuno</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" id="rbPresetSt">📋 ST Marks Sheet</button>
          <button class="btn btn-ghost btn-sm" id="rbPresetDeb">🚫 Debarred List</button>
          <button class="btn btn-ghost btn-sm" id="rbPresetAll">☑️ Sab columns</button></div></div>
      <div id="rbCols" style="display:flex;gap:8px;flex-wrap:wrap;"></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:14px;padding-top:12px;border-top:1px dashed var(--border-strong);">
        <label class="f" style="min-width:170px;"><span>Report title</span><input class="input" id="rbTitle" value="Student Report" /></label>
        <label class="f" style="min-width:170px;"><span>Filter</span><select class="input" id="rbFilter"><option value="all">Sab students</option><option value="th">Attendance below threshold (debarred)</option><option value="custom">Custom % se neeche</option></select></label>
        <label class="f" id="rbCustomWrap" style="min-width:110px;display:none;"><span>Below %</span><input class="input" type="number" id="rbCustom" value="75" /></label>
        <label class="f" style="min-width:160px;"><span>Sort</span><select class="input" id="rbSort"><option value="name">Name (A-Z)</option><option value="roll">Roll No</option><option value="attlow">Attendance (low first)</option><option value="inthigh">Internal (high first)</option></select></label>
        <span class="spacer"></span>
        <button class="btn btn-ghost" id="rbCsv">⬇️ CSV</button>
        <button class="btn btn-primary" id="rbPrint">🖨️ Print / PDF</button>
      </div>
    </div>
    <div class="card" id="rbPreview" hidden>
      <div style="text-align:center;margin-bottom:10px;">
        <div style="font-weight:800;font-size:1.05rem;">GLBIM · Greater Noida</div>
        <div id="rbPrevTitle" style="font-weight:700;">Student Report</div>
        <div class="muted small" id="rbPrevMeta"></div></div>
      <div class="table-wrap"><table><thead id="rbHead"></thead><tbody id="rbBody"></tbody></table></div>
      <p class="muted small" style="margin-top:8px;" id="rbFoot"></p>
    </div>`,
  init: () => {
    const picker = wireProgramPicker($('#rbProgram'), $('#rbBranch'), $('#rbSem'), '');
    const lc = lastClass();
    picker.set(lc.program || state.user.program || Object.keys(PROGRAMS)[0], lc.branch || state.user.branch || progBranches(lc.program || state.user.program || Object.keys(PROGRAMS)[0])[0], lc.semester || 1);
    if (lc.section) $('#rbSec').value = lc.section;
    $('#rbLoad').addEventListener('click', safe(loadRbData));
    $('#rbFilter').addEventListener('change', () => { $('#rbCustomWrap').style.display = $('#rbFilter').value === 'custom' ? '' : 'none'; renderRbTable(); });
    $('#rbCustom').addEventListener('input', () => renderRbTable());
    $('#rbSort').addEventListener('change', () => renderRbTable());
    $('#rbTitle').addEventListener('input', () => renderRbTable());
    $('#rbPresetSt').addEventListener('click', safe(rbPresetSt));
    $('#rbPresetDeb').addEventListener('click', safe(rbPresetDeb));
    $('#rbPresetAll').addEventListener('click', safe(rbPresetAll));
    $('#rbPrint').addEventListener('click', () => window.print());
    $('#rbCsv').addEventListener('click', safe(rbCSV));
  },
};

/* ================= SECTIONS (pages) ================= */
const SECTIONS = {

admin: {
  dwreports: {
    html: () => `
      <div class="card"><h2>${t('dwreports')} — Principal View</h2>
        <div class="filter-grid">
          <label>${t('date')}<input type="date" class="input" id="dwrpDate" /></label>
          <button class="btn btn-primary" id="dwrpLoad">${t('load')} →</button>
          <button class="btn btn-ghost" id="dwrpPrint">🖨️ ${t('print')}</button>
          <button class="btn btn-ghost" id="dwrpCsv">⬇️ CSV</button>
        </div>
        <p class="muted small" id="dwrpSummary" style="margin-top:8px;"></p>
      </div>
      <div id="dwrpBody"></div>`,
    init: () => {
      $('#dwrpDate').value = todayISO();
      $('#dwrpLoad').addEventListener('click', safe(loadDwrPrincipal));
      $('#dwrpPrint').addEventListener('click', () => window.print());
      $('#dwrpCsv').addEventListener('click', () => { const dt = $('#dwrpDate').value || todayISO(); downloadFile(`/api/dwr/principal.csv?date=${encodeURIComponent(dt)}`, `dwr-${dt}.csv`); });
      return loadDwrPrincipal();
    },
  },
  overview: {
    html: () => `
      <div class="bento">
        <div class="card bento-hero">
          <div class="hand bento-note">aaj ka overall record</div>
          <div class="bento-big" id="statOverall">0%</div>
          <div class="bento-cap">Overall attendance · college-wide</div>
          <div class="hero-minis">
            <div><b id="statStudents">0</b><span>Students</span></div>
            <div><b id="statTeachers">0</b><span>Teachers</span></div>
            <div><b id="statSessions">0</b><span>Sessions</span></div>
          </div>
        </div>
        <div class="bento-rail">
          <div class="card"><h2>🎓 Bulk Promotion</h2>
            <div class="rail-row">
              <select class="input" id="promoProg" style="flex:1;min-width:150px;"><option value="">All Programs</option>${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select>
              <button class="btn btn-primary" id="promoBtn">Promote</button></div>
            <p class="rail-hint">Saal khatam → final-year alumni, baaki semester +1.</p></div>
          <div class="card"><h2>💾 Backup &amp; Restore</h2>
            <div class="rail-row">
              <button class="btn btn-ghost" id="backupBtn">⬇️ Backup</button>
              <button class="btn btn-danger" id="restoreBtn">📤 Restore</button></div>
            <p class="rail-hint">Rollover se pehle ek backup zaroor le lo.</p></div>
          <div class="card"><h2>📦 File Storage</h2>
            <div class="rail-row"><div id="storageMeter" class="muted small">Loading…</div></div>
            <p class="rail-hint">Notes/assignments attachments — images auto-compress (~90% chhoti), 8MB/file cap.</p></div>
        </div>
      </div>
      <div class="card"><h2>System Settings</h2>
        <div class="settings-cols">
        <div>
        <div style="display:flex;gap:12px;align-items:end;flex-wrap:wrap;">
          <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">${t('threshold')} (%)
            <input class="input" type="number" id="setTh" min="40" max="95" style="max-width:130px;" /></label>
          <button class="btn btn-primary btn-sm" id="setSave">${t('save')}</button>
          <span class="muted small">Yahi % eligibility, defaulters, colors — sab jagah use hota hai.</span>
        </div>
        <div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--border-strong);">
          <label style="display:block;font-size:.8rem;font-weight:600;margin-bottom:6px;">🏫 Sections (comma-separated — koi bhi naam)</label>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <input class="input" id="setSecs" style="max-width:360px;" placeholder="e.g. A, B, C, AI-1, CSE-STAR" />
            <button class="btn btn-primary btn-sm" id="secSave">Save Sections</button>
            <span class="muted small" id="secCurrent"></span>
          </div>
          <p class="muted small" style="margin-top:6px;">Sab dropdowns me apply hoga. Uppercase auto.</p>
        </div>
        <div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--border-strong);">
          <label style="display:block;font-size:.8rem;font-weight:600;margin-bottom:6px;">🧭 Branches (per program, comma-separated — bilkul sections jaisa)</label>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
            <strong class="small" style="min-width:46px;">BCA:</strong>
            <input class="input" id="setBrBCA" style="max-width:420px;" placeholder="e.g. General, AIML, DS, Web Development" />
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <strong class="small" style="min-width:46px;">BBA:</strong>
            <input class="input" id="setBrBBA" style="max-width:420px;" placeholder="e.g. General, Finance, Marketing" />
            <button class="btn btn-primary btn-sm" id="brSave">Save Branches</button>
          </div>
          <p class="muted small" style="margin-top:6px;">CCS University pattern: BCA me 3rd sem se AIML / DS / Web Development — jo naam yahan likhoge wahi har dropdown + import me chalega. Import me unknown branch auto pehli branch pe set hoti hai.</p>
        </div>
        </div>
        <div>
        <div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--border-strong);">
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;">
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Academic Year
              <input class="input" id="setAY" placeholder="2026-27" style="max-width:120px;" /></label>
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">DWR compile time (IST)
              <input class="input" type="time" id="setDwrT" style="max-width:120px;" /></label>
            <label style="display:grid;gap:6px;font-size:.8rem;font-weight:600;">Periods/day
              <input class="input" type="number" id="setDwrP" min="1" max="12" style="max-width:90px;" /></label>
            <button class="btn btn-primary btn-sm" id="setMoreSave">Save More</button>
            <span class="muted small">DWR 4:30 PM default — Principal report isi time compile hota hai.</span>
          </div>
        </div>
        <div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--border-strong);">
          <label style="display:block;font-size:.8rem;font-weight:600;margin-bottom:6px;">📝 Internal Marks (25) — dynamic engine</label>
          <p class="muted small" style="margin-top:4px;">Formula <strong>admin</strong> set karta hai — <strong>Internal Marks (25)</strong> tab me: ST-1/ST-2/PUT best-2 + attendance + discipline + assignment, sab weights/max/slabs editable. Teacher sheet me auto-calc hota hai, aur 1-click Publish se SPR / student / parent panel me dikh jata hai.</p>
        </div>
        </div>
        </div></div>
      <div class="card def-card"><div class="card-head"><h2>Defaulters + 🔮 Risk Prediction</h2>
        <button class="btn btn-ghost btn-sm" id="mailDefBtn">📧 Email Defaulters</button></div>
        <div id="defList"><p class="muted">Loading…</p></div></div>
      <div class="card"><div class="card-head"><h2>Administrators</h2>
        <span class="muted small">Last admin protected 🛡️</span></div><div id="adminsList"><p class="muted">Loading…</p></div></div>`,
    init: async () => {
      const s = await api('/api/reports/summary');
      state.settings.threshold = s.threshold;
      countUp($('#statStudents'), s.totalStudents); countUp($('#statTeachers'), s.totalTeachers);
      countUp($('#statSessions'), s.sessionsMarked); countUp($('#statOverall'), s.overallPercentage, '%');
      $('#setTh').value = s.threshold;
      $('#setSave').addEventListener('click', safe(async () => {
        const r = await api('/api/admin/settings', { method:'PATCH', body: JSON.stringify({ threshold: Number($('#setTh').value) }) });
        state.settings.threshold = r.threshold; toast(r.message); loadDefaulters();
      }));
      $('#secCurrent').textContent = `Current: ${(state.sections || []).join(', ')}`;
      $('#setSecs').value = (state.sections || []).join(', ');
      $('#secSave').addEventListener('click', safe(async () => {
        const raw = $('#setSecs').value;
        const r = await api('/api/admin/sections', { method:'PUT', body: JSON.stringify({ sections: raw.split(',').map((x) => x.trim()).filter(Boolean) }) });
        state.sections = r.sections;
        $('#secCurrent').textContent = `Current: ${r.sections.join(', ')}`;
        toast(r.message);
      }));
      /* v116: dynamic branches — BCA/BBA per-program editable */
      const bset = (state.settings && state.settings.branches) || {};
      $('#setBrBCA').value = (bset.BCA || ['General']).join(', ');
      $('#setBrBBA').value = (bset.BBA || ['General']).join(', ');
      $('#brSave').addEventListener('click', safe(async () => {
        const parse = (v) => v.split(',').map((x) => x.trim()).filter(Boolean);
        const r = await api('/api/admin/branches', { method:'PUT', body: JSON.stringify({ BCA: parse($('#setBrBCA').value), BBA: parse($('#setBrBBA').value) }) });
        state.settings.branches = r.branches; state.branches = r.branches;
        toast(r.message);
      }));
      /* v116: file storage meter */
      api('/api/admin/storage').then((st) => {
        const pct = Math.min(100, Math.round((st.usedMB / st.capMB) * 100));
        $('#storageMeter').innerHTML = `<strong>${st.usedMB} MB</strong> / ${st.capMB} MB · ${st.files} files${pct > 70 ? ' · <strong style="color:var(--red)">70%+ — Supabase Storage upgrade socho</strong>' : ''}`;
      }).catch(() => {});
      /* v9.1: AY + DWR config + internal weights */
      const st = state.settings || {};
      $('#setAY').value = st.academicYear || '';
      $('#setDwrT').value = (st.dwr && st.dwr.compileTime) || '16:30';
      $('#setDwrP').value = (st.dwr && st.dwr.periods) || 7;
      $('#setMoreSave').addEventListener('click', safe(async () => {
        const r = await api('/api/admin/settings', { method:'PATCH', body: JSON.stringify({ threshold: Number($('#setTh').value), academicYear: $('#setAY').value, dwrCompileTime: $('#setDwrT').value, dwrPeriods: Number($('#setDwrP').value) }) });
        state.settings = await api('/api/settings');
        toast(r.message);
      }));
      loadDefaulters();
      loadAdmins();
      $('#mailDefBtn').addEventListener('click', safe(async () => toast((await api('/api/reports/email-defaulters', { method:'POST' })).message, 'info')));
      $('#promoBtn').addEventListener('click', safe(async () => {
        if (!confirm('⚠️ Semester +1. Continue?')) return;
        toast((await api('/api/admin/promote', { method:'POST', body: JSON.stringify({ program: $('#promoProg').value }) })).message);
        loadDefaulters();
      }));
      $('#backupBtn').addEventListener('click', () => downloadFile('/api/admin/backup', `glbajaj-backup-${todayISO()}.json`));
      $('#restoreBtn').addEventListener('click', restoreBackup);
    },
  },
  students: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Add Student</h2><span class="badge-soft">New enrollment</span></div>
        <form id="addStudentForm" class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Personal details</b><small>Student ki identity — name, contact aur card</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Full name <em>*</em></span><input class="input" id="stName" placeholder="e.g. Aarav Sharma" required /><small class="hint">AKTU records ke hisaab se pura naam</small></label>
              <label class="f"><span>Roll number</span><input class="input" id="stRoll" placeholder="e.g. 230101001" /><small class="hint">Blank chhoda to auto-generate hoga</small></label>
              <label class="f"><span>Email (alerts)</span><input class="input" id="stEmail" type="email" placeholder="student@glbim.ac.in" /><small class="hint">Is par attendance alerts jayenge</small></label>
              <label class="f"><span>RFID card ID</span><input class="input" id="stCard" placeholder="Optional" /><small class="hint">Gate scanning ke liye</small></label>
              <label class="f"><span>Father's name</span><input class="input" id="stFather" placeholder="e.g. Suresh Sharma" /><small class="hint">Reports me dikhega</small></label>
              <label class="f"><span>Mother's name</span><input class="input" id="stMother" placeholder="e.g. Kavita Sharma" /><small class="hint">Reports me dikhega</small></label>
            </div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">2</span><div><b>Parent contact</b><small>Phone/email dala to parent account AUTO ban jayega — alag se banana nahi padega</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Parent phone (WhatsApp)</span><input class="input" id="stParentPhone" inputmode="tel" placeholder="e.g. 9876543210" /><small class="hint">Isi number pe absent notification jayega</small></label>
              <label class="f"><span>Parent email</span><input class="input" id="stParentEmail" type="email" placeholder="parent@gmail.com" /><small class="hint">Report emails isi par jayenge</small></label>
            </div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">3</span><div><b>Academic details</b><small>Class aur batch — timetable isse link hota hai</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Program</span><select class="input" id="stProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
              <label class="f"><span>Branch</span><select class="input" id="stBranch"></select></label>
              <label class="f"><span>Semester</span><select class="input" id="stSem"></select></label>
              <label class="f"><span>Section</span><select class="input" id="stSec"><option value="">No Section</option>${secOptions()}</select></label>
              <label class="f"><span>Batch</span><input class="input" id="stBatch" placeholder="e.g. 2023-27" /></label>
            </div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">4</span><div><b>Login account</b><small>Student portal ke liye credentials</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Username <em>*</em></span><input class="input" id="stUsername" placeholder="e.g. aarav.sharma" required /><small class="hint">Login me yahi use hoga</small></label>
              <label class="f"><span>Password <em>*</em></span><div class="password-wrap"><input class="input" id="stPassword" type="password" placeholder="••••••••" required autocomplete="new-password" /><button type="button" class="pw-toggle" data-target="stPassword">👁</button></div><small class="hint">Min 6 characters recommended</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer">* required fields</span>
            <button type="button" class="btn btn-ghost btn-sm" data-reset="addStudentForm">Clear form</button>
            <button class="btn btn-primary">＋ Add student</button>
          </div>
        </form>
      </div>
      <div class="card"><h2>Bulk Import — Excel (.xlsx) ya CSV</h2>
        <p class="muted small">Best tarika: <strong>⬇️ Template</strong> download karo → Instructions sheet padho → bharo → upload. <code>role</code> column me "teacher" likhoge to wo teacher banega!</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <button class="btn btn-ghost btn-sm" id="tplBtn">⬇️ User Template</button>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <input type="file" id="bulkFile" class="input" style="max-width:300px;" accept=".xlsx,.xls,.csv" />
          <button class="btn btn-primary" id="bulkBtn">📥 Import</button></div>
        <div id="bulkResult" class="muted small" style="margin-top:10px;"></div></div>
      <div class="card" style="border:1px solid #c0121f;">
        <div class="card-head"><h2>🧹 Wipe All Data (Fresh Start)</h2><span class="badge-soft" style="background:#c0121f;color:#fff;">Danger Zone</span></div>
        <p class="muted small" style="margin-bottom:8px;">Supabase ka <strong>har table ka data</strong> delete ho jayega — students, teachers, attendance, marks, assignments, notes, notifications, sab. Sirf aapka admin account bachega. Naya session BCA/BBA ke fresh data ke liye ready.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <input class="input" id="wipeConfirm" placeholder="Type: DELETE ALL" style="max-width:220px;" />
          <button class="btn btn-danger" id="wipeBtn">🗑 Wipe Everything</button></div>
        <div id="wipeResult" class="muted small" style="margin-top:10px;"></div></div>
      <div class="card"><h2>Enrolled Students</h2>
        <input class="input search-input" id="stSearch" placeholder="🔍 Search name / roll / class…" />
        <div class="table-wrap"><table>
          <thead><tr><th>Roll</th><th>Name</th><th>Username</th><th>Class</th><th>Sem/Sec</th><th></th></tr></thead>
          <tbody id="studentsBody"></tbody></table></div></div>
      <div class="card"><div class="card-head"><h2>Parent Accounts</h2><span class="badge-soft">👨‍👩‍👧 Read-only watchers</span></div>
        <p class="muted small" style="margin-bottom:6px;">Parent apne bache ka attendance, marks, assignments, timetable aur leaves dekh sakta hai. <strong>Alag se banane ki zaroorat nahi</strong> — student entry/import me Parent Phone/Email daalo, account AUTO ban jata hai (username = password, import ke baad list milti hai). 👨‍👩‍👧 button sirf fallback hai.</p>
        <div class="table-wrap"><table>
          <thead><tr><th>Parent</th><th>Username</th><th>Ward (Student)</th><th></th></tr></thead>
          <tbody id="parentsBody"></tbody></table></div></div>`,
    init: () => {
      wireProgramPicker($('#stProgram'), $('#stBranch'), $('#stSem'));
      $('#addStudentForm').addEventListener('submit', safe(addStudent));
      $('#tplBtn').addEventListener('click', downloadStudentTemplate);
      $('#bulkBtn').addEventListener('click', safe(bulkImportStudents));
      $('#wipeBtn').addEventListener('click', safe(wipeAllData)); /* v112 danger zone */
      return loadAdminStudents().then(() => loadAdminParents());
    },
  },
  teachers: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Add Teacher</h2><span class="badge-soft">New faculty</span></div>
        <form id="addTeacherForm" class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Staff details</b><small>Faculty ki identity aur contact</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Full name <em>*</em></span><input class="input" id="tcName" placeholder="e.g. Dr. Meera Verma" required /><small class="hint">Official college records ke hisaab se</small></label>
              <label class="f"><span>Email (2FA OTP)</span><input class="input" id="tcEmail" type="email" placeholder="teacher@glbim.ac.in" /><small class="hint">Login OTP isi par aayega</small></label>
              <label class="f"><span>Subjects taught</span><input class="input" id="tcSubjects" placeholder="e.g. DSA, DBMS, OS" /><small class="hint">Comma-separated</small></label>
            </div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">2</span><div><b>Department</b><small>Program aur branch allocation</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>${t('program')}</span><select class="input" id="tcProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
              <label class="f"><span>Department</span><select class="input" id="tcBranch"></select></label>
            </div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">3</span><div><b>Login account</b><small>Teacher portal ke liye credentials</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Username <em>*</em></span><input class="input" id="tcUsername" placeholder="e.g. meera.verma" required /><small class="hint">Login me yahi use hoga</small></label>
              <label class="f"><span>Password <em>*</em></span><div class="password-wrap"><input class="input" id="tcPassword" type="password" placeholder="••••••••" required autocomplete="new-password" /><button type="button" class="pw-toggle" data-target="tcPassword">👁</button></div><small class="hint">Min 6 characters recommended</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer">* required fields</span>
            <button type="button" class="btn btn-ghost btn-sm" data-reset="addTeacherForm">Clear form</button>
            <button class="btn btn-primary">＋ Add teacher</button>
          </div>
        </form>
      </div>
      <div class="card"><h2>Bulk Import Teachers — Excel (.xlsx) ya CSV</h2>
        <p class="muted small">Columns: <code>name,username,password,program,branch,email,subjects</code></p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <button class="btn btn-ghost btn-sm" id="tTplBtn">⬇️ Teacher Template</button>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <input type="file" id="tBulkFile" class="input" style="max-width:300px;" accept=".xlsx,.xls,.csv" />
          <button class="btn btn-primary" id="tBulkBtn">📥 Import Teachers</button></div>
        <div id="tBulkResult" class="muted small" style="margin-top:10px;"></div></div>
      <div class="card"><h2>Teaching Staff</h2>
        <input class="input search-input" id="tcSearch" placeholder="🔍 Search…" />
        <div class="table-wrap"><table>
          <thead><tr><th>Name</th><th>Username</th><th>Dept</th><th>Subjects</th><th></th></tr></thead>
          <tbody id="teachersBody"></tbody></table></div></div>`,
    init: () => {
      wireProgramPicker($('#tcProgram'), $('#tcBranch'), null);
      $('#addTeacherForm').addEventListener('submit', safe(addTeacher));
      $('#tTplBtn').addEventListener('click', downloadTeacherTemplate);
      $('#tBulkBtn').addEventListener('click', safe(bulkImportTeachers));
      return loadAdminTeachers();
    },
  },
  timetable: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>⚡ Weekly Grid — Fast Entry</h2><span class="badge-soft">Poora week ek screen pe</span></div>
        <p class="muted small" style="margin-bottom:8px;">Class chuno → grid me subject + teacher bharo → <strong>Save Week</strong> (ek click, poora week replace). Same roz ka schedule? <strong>Copy Mon→All</strong> dabao. 48 form bharna khatam!</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:10px;">
          <select class="input" id="gtProgram" style="max-width:130px;">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select>
          <select class="input" id="gtBranch" style="max-width:200px;"></select>
          <select class="input" id="gtSem" style="max-width:90px;"></select>
          <select class="input" id="gtSec" style="max-width:110px;"><option value="">No Sec</option>${secOptions()}</select>
          <button class="btn btn-ghost btn-sm" id="gtLoad">🔄 Load</button>
          <button class="btn btn-ghost btn-sm" id="gtCopyMon">📋 Copy Mon→All</button>
          <button class="btn btn-ghost btn-sm" id="gtClear">🧹 Clear</button>
          <button class="btn btn-primary btn-sm" id="gtSave">💾 Save Week</button>
        </div>
        <div style="overflow-x:auto;">
          <table id="gtTable" style="border-collapse:collapse;width:100%;"></table>
        </div>
      </div>
      <div class="card"><h2>Add Class Slot</h2>
        <form id="ttForm" class="form-grid">
          <label>${t('program')}<select class="input" id="ttProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
          <label>${t('branch')}<select class="input" id="ttBranch"></select></label>
          <label>${t('semester')}<select class="input" id="ttSem"></select></label>
          <label>${t('section')}<select class="input" id="ttSec"><option value="">No Section</option>${secOptions()}</select></label>
          <label>Day<select class="input" id="ttDay">${DAYS.map((d)=>`<option>${d}</option>`).join('')}</select></label>
          <label>Period<select class="input" id="ttPeriod">${[1,2,3,4,5,6,7,8].map((n)=>`<option value="${n}">P${n}</option>`).join('')}</select></label>
          <label>Teacher<select class="input" id="ttTeacher"></select></label>
          <input class="input" id="ttSubject" placeholder="Subject" required />
          <button class="btn btn-primary">＋ Add Slot</button>
        </form></div>
      <div class="card"><h2>Holiday Calendar</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:12px;">
          <input class="input" type="date" id="holDate" style="max-width:180px;" />
          <input class="input" id="holTitle" placeholder="Holiday title" style="max-width:220px;" />
          <button class="btn btn-primary btn-sm" id="holAdd">＋ Add Holiday</button></div>
        <div id="holList" class="muted small">Loading…</div></div>
      <div class="card"><h2>Weekly Timetable (🔄 = substitution)</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:14px;">
          <select class="input" id="vtProgram" style="max-width:150px;">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select>
          <select class="input" id="vtBranch" style="max-width:220px;"></select>
          <select class="input" id="vtSem" style="max-width:100px;"></select>
          <select class="input" id="vtSec" style="max-width:120px;"><option value="">No Sec</option>${secOptions()}</select>
        </div>
        <div id="ttAdminView"><p class="muted">Loading…</p></div></div>`,
    init: async () => {
      wireProgramPicker($('#ttProgram'), $('#ttBranch'), $('#ttSem'));
      const vp = wireProgramPicker($('#vtProgram'), $('#vtBranch'), $('#vtSem'));
      vp.set('BCA', 'General', 3);
      ['vtProgram','vtBranch','vtSem','vtSec'].forEach((id) => $('#' + id).addEventListener('change', () => loadAdminTimetable()));
      const { users } = await api('/api/users?role=teacher');
      $('#ttTeacher').innerHTML = '<option value="">TBA</option>' + users.map((u) => `<option value="${u.id}">${esc(u.name)}</option>`).join('');
      /* v116: WEEKLY GRID — poora week ek table me, 1 click save */
      const gPicker = wireProgramPicker($('#gtProgram'), $('#gtBranch'), $('#gtSem'));
      gPicker.set('BCA', 'General', 3);
      const tOpts = '<option value="">TBA</option>' + users.map((u) => `<option value="${u.id}">${esc(u.name)}</option>`).join('');
      const buildGT = () => {
        $('#gtTable').innerHTML = `<tr><th class="muted small" style="padding:4px 6px;border-bottom:2px solid var(--border-strong);text-align:left;">P</th>${DAYS.map((d) => `<th class="small" style="padding:4px 6px;border-bottom:2px solid var(--border-strong);text-align:left;">${d.slice(0,3)}</th>`).join('')}</tr>` +
          [1,2,3,4,5,6,7,8].map((p) => `<tr><th class="muted small" style="padding:3px 6px;">P${p}</th>${DAYS.map((d) => `<td style="padding:3px;"><div style="display:flex;flex-direction:column;gap:3px;min-width:108px;">
            <input class="input" style="padding:4px 8px;font-size:.8rem;" data-gs="${d}|${p}" placeholder="Subject" />
            <select class="input" style="padding:3px 5px;font-size:.72rem;" data-gt="${d}|${p}">${tOpts}</select>
          </div></td>`).join('')}</tr>`).join('');
      };
      buildGT();
      const gtCell = (k) => $(`[data-gs="${k}"]`);
      const gtT = (k) => $(`[data-gt="${k}"]`);
      const loadGT = async () => {
        const { items } = await api(`/api/timetable?program=${encodeURIComponent($('#gtProgram').value)}&branch=${encodeURIComponent($('#gtBranch').value)}&semester=${$('#gtSem').value}&section=${encodeURIComponent($('#gtSec').value)}`);
        for (const i of items) { const k = `${i.day}|${i.period}`; const se = gtCell(k), te = gtT(k); if (se) se.value = i.subject || ''; if (te) te.value = i.teacher_id || ''; }
        toast(items.length ? `${items.length} slots load hue — grid me dikh rahe hain` : 'Is class ka week khaali hai — grid bhar ke Save Week dabao.', 'info');
      };
      $('#gtLoad').addEventListener('click', safe(loadGT));
      $('#gtCopyMon').addEventListener('click', () => {
        for (const p of [1,2,3,4,5,6,7,8]) {
          const k0 = `Monday|${p}`;
          for (const d of DAYS.slice(1)) { const se = gtCell(`${d}|${p}`), te = gtT(`${d}|${p}`); if (se) se.value = gtCell(k0).value; if (te) te.value = gtT(k0).value; }
        }
        toast('Monday ka schedule baaki dinon pe copy ho gaya — Save Week dabao.', 'info');
      });
      $('#gtClear').addEventListener('click', () => { $('#gtTable').querySelectorAll('[data-gs]').forEach((i) => { i.value = ''; }); $('#gtTable').querySelectorAll('[data-gt]').forEach((s) => { s.value = ''; }); });
      $('#gtSave').addEventListener('click', safe(async () => {
        const slots = [];
        $('#gtTable').querySelectorAll('[data-gs]').forEach((i) => { if (i.value.trim()) slots.push({ day: i.dataset.gs.split('|')[0], period: Number(i.dataset.gs.split('|')[1]), subject: i.value.trim(), teacherId: gtT(i.dataset.gs).value || '' }); });
        if (!slots.length) return toast('Grid khaali hai — pehle kuch subjects likho.', 'error');
        const r = await api('/api/timetable/bulk', { method:'POST', body: JSON.stringify({ program: $('#gtProgram').value, branch: $('#gtBranch').value, semester: $('#gtSem').value, section: $('#gtSec').value, slots }) });
        toast(r.message); loadAdminTimetable();
      }));
      ['gtProgram','gtBranch','gtSem','gtSec'].forEach((id) => $('#' + id).addEventListener('change', () => { $('#gtTable').querySelectorAll('[data-gs]').forEach((i) => { i.value = ''; }); $('#gtTable').querySelectorAll('[data-gt]').forEach((s) => { s.value = ''; }); }));
      $('#ttForm').addEventListener('submit', safe(async (e) => {
        e.preventDefault();
        await api('/api/timetable', { method:'POST', body: JSON.stringify({
          program: $('#ttProgram').value, branch: $('#ttBranch').value, semester: $('#ttSem').value,
          section: $('#ttSec').value, day: $('#ttDay').value, period: Number($('#ttPeriod').value),
          subject: $('#ttSubject').value.trim(), teacherId: $('#ttTeacher').value }) });
        toast('Slot added 🗓️'); loadAdminTimetable();
      }));
      $('#holAdd').addEventListener('click', safe(async () => {
        if (!$('#holDate').value) return toast('Date chuno.', 'error');
        await api('/api/holidays', { method:'POST', body: JSON.stringify({ date: $('#holDate').value, title: $('#holTitle').value || 'Holiday' }) });
        toast('Holiday added 🏛️'); $('#holDate').value = ''; $('#holTitle').value = ''; loadHolidays();
      }));
      return Promise.all([loadAdminTimetable(), loadHolidays()]);
    },
  },
  reports: {
    html: () => `
      <div class="card"><div class="card-head"><h2>Global Report</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" id="excelBtn">📊 Excel</button>
          <button class="btn btn-ghost btn-sm" id="printBtn">🖨️ Print / PDF</button></div></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:14px;">
          <label style="font-size:.78rem;font-weight:600;display:grid;gap:4px;">From<input class="input" type="date" id="repFrom" style="max-width:170px;" /></label>
          <label style="font-size:.78rem;font-weight:600;display:grid;gap:4px;">To<input class="input" type="date" id="repTo" style="max-width:170px;" /></label>
          <button class="btn btn-primary btn-sm" id="repApply">Apply Range</button>
          <button class="btn btn-ghost btn-sm" id="repClear">Clear</button>
          <span class="muted small" id="repRangeNote"></span></div>
        <input class="input search-input" id="repSearch" placeholder="🔍 Search student…" />
        <div class="table-wrap"><table>
          <thead><tr><th>Roll</th><th>Name</th><th>Class</th><th>Sessions</th><th>P/L/A</th><th>%</th></tr></thead>
          <tbody id="reportBody"></tbody></table></div></div>
      <div class="card"><h2>Program-wise Average</h2><div class="chart-box"><canvas id="branchChart"></canvas></div></div>
      <div class="card"><h2>Subject-wise Attendance (weakest first)</h2><div id="subjStats" class="muted small">Loading…</div></div>
      <div class="card"><h2>Teacher Workload</h2>
        <div class="table-wrap"><table>
          <thead><tr><th>Teacher</th><th>Sessions</th><th>Entries</th><th>Avg Class %</th></tr></thead>
          <tbody id="workBody"></tbody></table></div></div>
      <div class="card"><h2>Attendance vs Marks Correlation</h2><div class="chart-box"><canvas id="corrChart"></canvas></div>
        <p class="muted small" id="corrNote"></p></div>
      <div class="card"><h2>Monthly Register (printable)</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:14px;">
          <select class="input" id="rgProgram" style="max-width:150px;">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select>
          <select class="input" id="rgBranch" style="max-width:220px;"></select>
          <select class="input" id="rgSem" style="max-width:100px;"></select>
          <select class="input" id="rgSec" style="max-width:120px;"><option value="">No Sec</option>${secOptions()}</select>
          <input class="input" id="rgSubject" placeholder="Subject" style="max-width:200px;" />
          <input class="input" type="month" id="rgMonth" value="${thisMonth()}" style="max-width:170px;" />
          <button class="btn btn-primary btn-sm" id="rgLoad">Load Register</button></div>
        <div id="regView"></div></div>`,
    init: () => {
      wireProgramPicker($('#rgProgram'), $('#rgBranch'), $('#rgSem'));
      $('#repApply').addEventListener('click', () => loadAdminReport());
      $('#repClear').addEventListener('click', () => { $('#repFrom').value = ''; $('#repTo').value = ''; loadAdminReport(); });
      $('#excelBtn').addEventListener('click', () => { const q = rangeQ(); downloadFile(`/api/reports/export${q}`, `attendance-${todayISO()}.csv`); });
      $('#printBtn').addEventListener('click', () => window.print());
      $('#rgLoad').addEventListener('click', safe(loadRegister));
      return loadAdminReport();
    },
  },
  /* v113: dynamic internal formula setup (admin) + same report builder as teacher */
  internal: internalSetupView,
  reportBuilder: rbView,
  requests: {
    html: () => `<div class="card"><h2>Leave Applications</h2><div id="leaveAdminList"><p class="muted">Loading…</p></div></div>
      <div class="card"><h2>Correction Requests</h2><div id="fixAdminList"><p class="muted">Loading…</p></div></div>`,
    init: () => Promise.all([loadLeaveAdmin(), loadFixAdmin()]),
  },
  announce: {
    html: () => `<div class="card"><h2>Post Announcement</h2>
      <form id="annForm" style="display:grid;gap:12px;">
        <input class="input" id="annTitle" placeholder="Title" required />
        <textarea class="input" id="annBody" rows="2" placeholder="Details"></textarea>
        <button class="btn btn-primary" style="justify-self:start;">Publish →</button></form></div>
      <div class="card"><h2>Current</h2><div id="annList"><p class="muted">Loading…</p></div></div>`,
    init: () => {
      $('#annForm').addEventListener('submit', safe(async (e) => {
        e.preventDefault();
        const r = await api('/api/announcements', { method:'POST', body: JSON.stringify({ title: $('#annTitle').value, body: $('#annBody').value }) });
        toast(r.emailed ? `Published 📢 (${r.emailed} emails)` : 'Published 📢');
        $('#annTitle').value = ''; $('#annBody').value = '';
        loadAnnList(); renderAnnouncements();
      }));
      return loadAnnList();
    },
  },
  audit: {
    html: () => `<div class="card"><h2>Audit Log</h2><div class="table-wrap"><table>
      <thead><tr><th>Type</th><th>User</th><th>Detail</th><th>Time</th></tr></thead>
      <tbody id="auditBody"></tbody></table></div></div>`,
    init: () => loadAudit(),
  },
  archive: {
    html: () => `
      <div class="card"><h2>Academic Year Rollover</h2>
        <p class="muted small">Saal khatam hone par: final-year students <strong>alumni</strong> bante hain (poora record archive me safe), baaki sab <strong>semester +1</strong>, aur naya academic year set hota hai. Rollover se pehle <strong>Overview → ⬇️ Backup</strong> le lo.</p>
        <div id="roBox" class="muted small">Loading…</div></div>
      <div class="card"><h2>Alumni & Past Batches</h2>
        <p class="muted small">Purane batch search karo — e.g. 2020 ka BCA batch. Har student ka attendance, marks, results permanent milta hai.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:12px;">
          <input class="input" id="arQ" placeholder="🔍 Name ya roll no…" style="max-width:240px;" />
          <button class="btn btn-primary btn-sm" id="arSearch">Search</button>
          <span class="muted small" id="arNote"></span></div>
        <div id="arBatches" class="muted small">Loading…</div></div>
      <div id="arStudents"></div>
      <div id="arDetail"></div>`,
    init: () => {
      $('#arSearch').addEventListener('click', safe(() => loadArchiveStudents()));
      $('#arQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') safe(loadArchiveStudents)(); });
      return Promise.all([loadRolloverPreview(), loadArchiveBatches()]);
    },
  },
},

teacher: {
  mark: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Mark Attendance</h2><span class="badge-soft">Session setup</span></div>
        <div class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Class details</b><small>Kis class ka session hai — program, subject aur date chuno</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Program</span><select class="input" id="mProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
              <label class="f"><span>Branch</span><select class="input" id="mBranch"></select></label>
              <label class="f"><span>Semester</span><select class="input" id="mSem"></select></label>
              <label class="f"><span>Section</span><select class="input" id="mSec"><option value="">All</option>${secOptions()}</select><small class="hint">Khaali = saari sections</small></label>
              <label class="f"><span>Subject</span>
                <select class="input" id="tSubjectSelect" hidden></select>
                <input class="input" id="tSubject" list="subjectList" placeholder="e.g. Data Structures" />
                <datalist id="subjectList"><option>Data Structures</option><option>DBMS</option><option>Operating Systems</option><option>Digital Electronics</option></datalist>
                <small class="hint">Assigned lock ho to dropdown dikhega</small></label>
              <label class="f"><span>Date</span><input class="input" type="date" id="tDate" /><small class="hint">Aaj ka lecture — date same rakho</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer muted small" id="subjectHint"></span>
            <button class="btn btn-primary" id="loadBtn">${t('load')} →</button>
          </div>
          <div id="rosterHint"></div>
        </div></div>
      <div class="card" id="markCard" hidden>
        <div class="card-head"><h2 id="classListTitle">—</h2>
          <div class="mark-actions">
            <span class="muted small" id="classListDate"></span>
            <span id="markCounts"></span></div></div>
        <div class="entry-actions" style="border-top:none;padding-top:0;margin-bottom:14px;">
          <button class="btn btn-ghost btn-sm mic-btn" id="micBtn" title="Voice commands">🎙️ Voice</button>
          <button class="btn btn-ghost btn-sm" id="pickBtn" title="Random picker">🎯 Random</button>
          <button class="btn btn-ghost btn-sm" id="allPresentBtn">✓ ${t('allPresent')}</button>
          <span class="spacer"></span>
          <button class="btn btn-primary" id="submitBtn">💾 ${t('save')}</button></div>
        <input class="input" id="tNote" placeholder="📝 Session note (optional)" style="margin-bottom:14px;" />
        <div id="studentList" class="student-list"></div>
        <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <button class="btn btn-primary" id="openSM">📲 Open Rotating-QR Self-Marking</button>
          <span class="muted small">Code har 30 sec badalta hai — screenshot share se dhokha nahi hoga 😄</span></div>
        <div id="smPanel" hidden style="margin-top:16px;padding:18px;border:1px dashed var(--border-strong);border-radius:14px;">
          <div class="sm-panel">
            <div class="center"><div id="qrBox"></div>
              <p class="muted small" style="margin-top:8px;">Session: <strong id="smSessionId">—</strong></p></div>
            <div>
              <div class="sm-code" id="smCode">——</div>
              <p class="muted small" id="smCountdown"></p>
              <p class="muted small">Students: <strong>Self Mark</strong> section me session + code daalo (QR scan = auto session).</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                <button class="btn btn-danger btn-sm" id="smCloseBtn">⏹ Close</button>
                <span id="smLive" class="muted small"></span></div>
              <div id="smLiveList" style="margin-top:10px;max-height:180px;overflow-y:auto;"></div></div></div></div>
        <div class="kbd-hint">⌨️ <kbd>↑</kbd><kbd>↓</kbd> · <kbd>P</kbd>/<kbd>L</kbd>/<kbd>A</kbd> · <kbd>Enter</kbd> save · 🎙️ "present/late/absent/next/save"</div></div>`,
    init: () => {
      const picker = wireProgramPicker($('#mProgram'), $('#mBranch'), $('#mSem'), '');
      const lc = lastClass(); /* v110: last used class restore — Sem 1 surprise khatam */
      picker.set(lc.program || state.user.program || 'BCA', lc.branch || state.user.branch || 'General', lc.semester || 1);
      if (lc.section) $('#mSec').value = lc.section;
      $('#tDate').value = todayISO();
      const subs = mySubjects();
      if (subs.length) {
        $('#tSubject').hidden = true;
        const sel = $('#tSubjectSelect'); sel.hidden = false;
        sel.innerHTML = subs.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
        $('#subjectHint').textContent = `🔒 Only: ${subs.join(', ')}.`;
      } else $('#subjectHint').textContent = 'Any subject allowed.';
      $('#loadBtn').addEventListener('click', safe(loadRoster));
      $('#allPresentBtn').addEventListener('click', () => { state.roster.forEach((s) => state.marks.set(s.id, 'present')); renderRoster(); });
      $('#submitBtn').addEventListener('click', safe(saveAttendance));
      $('#pickBtn').addEventListener('click', pickRandom);
      $('#openSM').addEventListener('click', safe(openSelfMark));
      $('#smCloseBtn').addEventListener('click', safe(closeSelfMark));
      $('#micBtn').addEventListener('click', toggleVoice);
    },
  },
  marks: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Marks Entry</h2><span class="badge-soft">Record-only · no auto calc</span></div>
        <div class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Class &amp; exam details</b><small>Kaunsi class, kaunsa exam, kitne max marks — system sirf entries record karta hai</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Program</span><select class="input" id="mkProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
              <label class="f"><span>Branch</span><select class="input" id="mkBranch"></select></label>
              <label class="f"><span>Semester</span><select class="input" id="mkSem"></select></label>
              <label class="f"><span>Section</span><select class="input" id="mkSec"><option value="">All</option>${secOptions()}</select><small class="hint">Khaali = saari sections</small></label>
              <label class="f"><span>Subject</span><input class="input" id="mkSubject" list="mkSubList" placeholder="e.g. DBMS" /><datalist id="mkSubList"><option>DBMS</option><option>Data Structures</option><option>Operating Systems</option></datalist></label>
              <label class="f"><span>Exam</span><input class="input" id="mkExam" list="mkExamList" placeholder="e.g. Internal" /><datalist id="mkExamList"><option>MST-1</option><option>MST-2</option><option>ST-1</option><option>ST-2</option><option>PUT</option><option>Internal</option><option>Practical</option><option>Quiz</option><option>Assignment</option></datalist><small class="hint">ST-1/ST-2/PUT yahan enter karo — Internal /25 ka auto-calc "Internal Marks (25)" tab me hota hai</small></label>
              <label class="f"><span>Max marks</span><input class="input" type="number" id="mkMax" value="30" min="1" /><small class="hint">Internal ho to 25 rakho</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer muted small">💡 Pro flow: Load karo → <strong>⬇️ Template</strong> → Excel me sirf score bharo → 📥 Import → 💾 Save</span>
            <button class="btn btn-primary" id="mkLoad">${t('load')} →</button>
          </div>
        </div></div>
      <div class="card" id="mkCard" hidden>
        <div class="card-head"><h2 id="mkTitle">Scores</h2><span class="badge-soft">Jaisi entry, waisi record</span></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px;">
          <button class="btn btn-ghost btn-sm" id="mkTemplate">⬇️ Template (rollNo prefilled)</button>
          <input type="file" id="mkFile" class="input" style="max-width:260px;" accept=".xlsx,.xls,.csv" />
          <button class="btn btn-ghost btn-sm" id="mkImport">📥 Import scores from file</button></div>
        <div id="mkList" class="student-list"></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:14px;">
          <button class="btn btn-primary" id="mkSave">💾 ${t('save')} Marks</button>
          <button class="btn btn-ghost" id="mkPush" title="Is class ke sab parents ko WhatsApp + email + inbox alert">📩 Push to Parents</button></div>
        <small class="hint" id="mkWaHint" style="display:block;margin-top:8px;"></small></div>`,
    init: () => {
      const picker = wireProgramPicker($('#mkProgram'), $('#mkBranch'), $('#mkSem'), '');
      const lc = lastClass(); /* v110: last used class restore */
      picker.set(lc.program || state.user.program || 'BCA', lc.branch || state.user.branch || 'General', lc.semester || 1);
      if (lc.section) $('#mkSec').value = lc.section;
      $('#mkLoad').addEventListener('click', safe(loadMarksRoster));
      $('#mkSave').addEventListener('click', safe(saveMarks));
      $('#mkPush').addEventListener('click', safe(pushMarksParents)); /* v117 */
      api('/api/notify/status').then((s) => { const el = $('#mkWaHint'); if (el) el.textContent = s.whatsapp ? 'Parent alerts live: WhatsApp + email + inbox — Save ke baad 📩 Push dabao.' : 'Parent alerts abhi inbox + email mode me hain — WhatsApp live karne ke liye admin WHATSAPP_TOKEN/WHATSAPP_PHONE_ID env me set kare.'; }).catch(() => {});
      $('#mkTemplate').addEventListener('click', downloadMarksTemplate);
      $('#mkImport').addEventListener('click', safe(importMarksFile));
    },
  },
  /* v113: internal /25 auto sheet + same report builder as admin */
  internal: internalSheetView,
  reportBuilder: rbView,
  assn: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Assignments &amp; Projects</h2><span class="badge-soft">Create &amp; track submissions</span></div>
        <div class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Class</b><small>Kis class ke liye assignment/project hai</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Program</span><select class="input" id="asProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
              <label class="f"><span>Branch</span><select class="input" id="asBranch"></select></label>
              <label class="f"><span>Semester</span><select class="input" id="asSem"></select></label>
              <label class="f"><span>Section</span><select class="input" id="asSec"><option value="">All</option>${secOptions()}</select><small class="hint">Khaali = saari sections</small></label>
            </div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">2</span><div><b>Details</b><small>Subject + title — SPR me submission count auto dikh jayega</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Type</span><select class="input" id="asKind"><option value="assignment">📘 Assignment</option><option value="minor">🛠️ Minor Project</option><option value="major">🏗️ Major Project</option></select><small class="hint">Minor/Major project bhi yahi se — student panel me alag pill dikhegi</small></label>
              <label class="f"><span>Subject <em>*</em></span><input class="input" id="asSubject" placeholder="e.g. DBMS" /></label>
              <label class="f"><span>Title <em>*</em></span><input class="input" id="asTitle" placeholder="e.g. Unit-2 Worksheet" /></label>
              <label class="f"><span>Unit (optional)</span><input class="input" id="asUnit" placeholder="e.g. Unit 2" /></label>
              <label class="f"><span>Due date</span><input class="input" type="date" id="asDue" /><small class="hint">Students ko deadline dikhegi</small></label>
              <label class="f" style="grid-column:1/-1;"><span>📎 Pura assignment attach karo (PDF / image / worksheet — optional)</span><input class="input" type="file" id="asFiles" multiple accept="image/*,application/pdf,.ppt,.pptx,.doc,.docx" /><small class="hint">Assignment ka pura PDF/photo yahan — students panel me chip tap karke kholege. Har file max 8MB.</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer muted small">Ek subject ke saare unit-wise assignments yahi banao — SPR me count auto aata hai</span>
            <button class="btn btn-primary" id="asCreate">＋ Create</button>
          </div>
        </div></div>
      <div class="card">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="muted small" style="margin-right:6px;">Filter:</span>
          <button class="btn ${state.asnKind === '' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-akind="">Sab</button>
          <button class="btn ${state.asnKind === 'assignment' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-akind="assignment">📘 Assignments</button>
          <button class="btn ${state.asnKind === 'minor' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-akind="minor">🛠️ Minor Projects</button>
          <button class="btn ${state.asnKind === 'major' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-akind="major">🏗️ Major Projects</button></div>
        <p class="muted small" id="asSummary" style="margin:10px 2px 0;"></p></div>
      <div id="asList"></div>
      <div id="asManage"></div>`,
    init: () => {
      const picker = wireProgramPicker($('#asProgram'), $('#asBranch'), $('#asSem'), '');
      picker.set(state.user.program || Object.keys(PROGRAMS)[0], progBranches(state.user.program || Object.keys(PROGRAMS)[0])[0], 1);
      $('#asCreate').addEventListener('click', safe(createAssignment));
      document.querySelectorAll('[data-akind]').forEach((b) => b.addEventListener('click', () => { state.asnKind = b.dataset.akind; refresh(); }));
      return loadAssnList();
    },
  },
  /* v112: teacher class notes — jo padhaya wo students/parents read kar sake */
  notes: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Class Notes</h2><span class="badge-soft">Aaj class me jo padhaya — yahan likho</span></div>
        <div class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Class</b><small>Kis class ke liye notes hain — students/parents ko turant dikhega</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Program</span><select class="input" id="ntProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
              <label class="f"><span>Branch</span><select class="input" id="ntBranch"></select></label>
              <label class="f"><span>Semester</span><select class="input" id="ntSem"></select></label>
              <label class="f"><span>Section</span><select class="input" id="ntSec"><option value="">All</option>${secOptions()}</select><small class="hint">Khaali = saari sections</small></label>
              <label class="f"><span>Subject <em>*</em></span><input class="input" id="ntSubject" list="ntSubList" placeholder="e.g. DBMS" /><datalist id="ntSubList">${mySubjects().map((s) => `<option>${esc(s)}</option>`).join('')}</datalist></label>
            </div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">2</span><div><b>Notes content</b><small>Title + jo class me padhaya (topics, definitions, homework hints…)</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Title <em>*</em></span><input class="input" id="ntTitle" placeholder="e.g. Normalization — 1NF, 2NF explained" /></label>
              <label class="f" style="grid-column:1/-1;"><span>Notes <em>*</em></span><textarea class="input" id="ntContent" rows="7" placeholder="Aaj class me ye padhaya… (students absent wale bhi padh lenge)"></textarea><small class="hint">Plain text — WhatsApp jaisa. Absent students ke liye perfect.</small></label>
              <label class="f" style="grid-column:1/-1;"><span>📎 Pura material attach karo (PPT / PDF / photos — optional)</span><input class="input" type="file" id="ntFiles" multiple accept="image/*,application/pdf,.ppt,.pptx,.doc,.docx,.txt" /><small class="hint">Class me jis PPT/PDF se padhaya wo yahan attach karo — students/parents direct kholege. Images auto-compress (~90% chhoti), har file max 8MB. Bada PDF ho to Google Drive link notes text me paste karo.</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer muted small" id="ntUpStatus">Student + Parent portal ke Notes tab me live dikhega</span>
            <button class="btn btn-primary" id="ntPublish">📖 Publish Notes</button>
          </div>
        </div></div>
      <p class="muted small" id="ntSummary" style="margin:10px 2px;"></p>
      <div id="ntList"></div>`,
    init: () => {
      const picker = wireProgramPicker($('#ntProgram'), $('#ntBranch'), $('#ntSem'), '');
      const lc = lastClass();
      picker.set(lc.program || state.user.program || Object.keys(PROGRAMS)[0], lc.branch || state.user.branch || progBranches(lc.program || state.user.program || Object.keys(PROGRAMS)[0])[0], lc.semester || 1);
      if (lc.section) $('#ntSec').value = lc.section;
      $('#ntPublish').addEventListener('click', safe(createNote));
      return loadNotesList();
    },
  },
  progress: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Student Progress Report (SPR)</h2><span class="badge-soft">Entry-only · no auto calc</span></div>
        <div class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Class</b><small>Jis class ki progress report chahiye wo chuno — marks entries jaisi hain waisi hi dikhengi</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Program</span><select class="input" id="pgProgram">${Object.keys(PROGRAMS).map((p)=>`<option>${p}</option>`).join('')}</select></label>
              <label class="f"><span>Branch</span><select class="input" id="pgBranch"></select></label>
              <label class="f"><span>Semester</span><select class="input" id="pgSem"></select></label>
              <label class="f"><span>Section</span><select class="input" id="pgSec"><option value="">All</option>${secOptions()}</select><small class="hint">Khaali = saari sections</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer muted small" id="pgNote"></span>
            <button class="btn btn-ghost" id="pgCsv">⬇️ CSV</button>
            <button class="btn btn-ghost" id="pgPrint">🖨️ ${t('print')}</button>
            <button class="btn btn-primary" id="pgLoad">${t('load')} →</button>
          </div>
        </div></div>
      <div id="pgBody"></div>
      <div id="pgDetail"></div>`,
    init: () => {
      const picker = wireProgramPicker($('#pgProgram'), $('#pgBranch'), $('#pgSem'), '');
      picker.set(state.user.program || 'BCA', state.user.branch || 'General', 1);
      $('#pgLoad').addEventListener('click', safe(loadProgressClass));
      $('#pgCsv').addEventListener('click', () => downloadFile(`/api/progress/class.csv?program=${encodeURIComponent($('#pgProgram').value)}&branch=${encodeURIComponent($('#pgBranch').value)}&semester=${$('#pgSem').value}&section=${encodeURIComponent($('#pgSec').value)}`, `progress-${todayISO()}.csv`));
      $('#pgPrint').addEventListener('click', () => window.print());
      return loadProgressClass();
    },
  },
  dwr: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>${t('dwr')}</h2><span class="badge-soft">Daily Work Report</span></div>
        <div class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Pick a date</b><small>Har lecture ke baad 1 min me bhar do — Present count attendance se auto-fill hota hai</small></div></div>
            <div class="entry-grid">
              <label class="f"><span>Date</span><input type="date" class="input" id="dwrDate" /><small class="hint">Aaj ya kisi purani date ka report</small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer muted small">Compile time (4:30 PM) ke baad sab lectures ka combined report Principal ko chala jata hai</span>
            <button class="btn btn-primary" id="dwrLoad">${t('load')} →</button>
          </div>
        </div></div>
      <p class="muted small" id="dwrSummary" style="margin:10px 2px;"></p>
      <div id="dwrList"></div>`,
    init: () => {
      $('#dwrDate').value = todayISO();
      $('#dwrLoad').addEventListener('click', safe(loadDwrMine));
      return loadDwrMine();
    },
  },
  timetable: {
    html: () => `<div class="card"><h2>My Weekly Schedule</h2><div id="ttView"><p class="muted">Loading…</p></div></div>`,
    init: () => loadTimetableView(),
  },
  sessions: {
    html: () => `<div class="card"><div class="card-head"><h2>My Sessions</h2>
      <span class="badge-soft">Attendance sessions taught by me</span>
      <button class="btn btn-ghost btn-sm" id="exportBtn">📊 Excel</button></div>
      <div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Class</th><th>Subject</th><th>Note</th><th>P/L/T</th><th>%</th></tr></thead>
      <tbody id="sessionsBody"></tbody></table></div></div>`,
    init: () => {
      $('#exportBtn').addEventListener('click', () => downloadFile('/api/me/sessions/export', `my-sessions-${todayISO()}.csv`));
      return loadSessions();
    },
  },
},

student: {
  attendance: {
    html: () => `
      <div class="card student-hero">
        <div class="sh-ring">
          <div class="ring-wrap">
            <svg viewBox="0 0 120 120" class="ring">
              <circle class="ring-bg" cx="60" cy="60" r="52" pathLength="100"></circle>
              <circle class="ring-fg" id="ringFg" cx="60" cy="60" r="52" pathLength="100"></circle></svg>
            <div class="ring-center"><span id="ringPct">—</span><small>attendance</small></div></div>
          <div id="eligPill" class="center"></div></div>
        <div class="sh-main">
          <h2>${t('attendance')}</h2>
          <p class="muted small" id="ringMsg"></p>
          <p id="streakLine" style="font-weight:700;margin:0;"></p>
          <div class="ring-stats">
            <div><strong id="statPresent">0</strong><span>${t('present')}</span></div>
            <div><strong id="statLate">0</strong><span>${t('late')}</span></div>
            <div><strong id="statAbsent">0</strong><span>${t('absent')}</span></div>
            <div><strong id="statTotal">0</strong><span>Classes</span></div></div>
          <button class="btn btn-ghost btn-sm" id="certBtn" style="margin-top:4px;">🧾 Attendance Certificate</button></div>
        <div class="sh-side">
          <div><h2>Badges</h2><div id="badgeList" class="badges"></div></div>
          <div><h2>Pattern Detection</h2><div id="patternBox" class="muted small">Loading…</div></div></div>
      </div>
      <div class="duo">
        <div>
          <div class="charts">
            <div class="card" style="margin:0;"><h2>Split</h2><div class="chart-box"><canvas id="pieChart"></canvas></div></div>
            <div class="card" style="margin:0;"><h2>Trend</h2><div class="chart-box"><canvas id="trendChart"></canvas></div></div></div>
          <div class="card"><h2>Subject-wise</h2><div id="subjectList" class="subject-list"></div></div>
          <div class="card"><h2>Last 10 Weeks</h2><div id="heat" class="heat"></div></div>
        </div>
        <div>
          <div class="card"><h2>Leaderboard</h2><div id="lbList" class="muted small">Loading…</div></div>
          <div class="card"><h2>Marks hint</h2><div id="myMarks" class="muted small">SPR me dekho — Progress Report tab.</div></div>
          <div class="card"><h2>Assignments</h2><div id="attAssn" class="muted small">Loading…</div></div>
          <div class="card"><h2>Results</h2><div id="attResults" class="muted small">Loading…</div></div>
          <div class="card"><h2>What-if</h2><div id="whatifBody" class="muted small">No data yet.</div></div>
        </div></div>
      <div class="card"><div class="card-head"><h2>Recent Log</h2><span class="muted small">Absent pe "⚠️ Fix" — admin approve karega</span></div>
        <div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Subject</th><th>Status</th><th></th></tr></thead>
        <tbody id="logBody"></tbody></table></div></div>`,
    init: () => { loadStudentAll(); $('#certBtn').addEventListener('click', safe(makeCertificate)); },
  },
  assn: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>My Assignments &amp; Projects</h2><span class="badge-soft">Submission tracker</span></div>
        <p class="muted small" id="saSum" style="margin-bottom:10px;"></p>
        <div id="saPending"></div>
        <div class="table-wrap" style="margin-top:10px;"><table>
          <thead><tr><th>Subject</th><th>Submitted</th><th>Progress</th></tr></thead>
          <tbody id="saBody"></tbody></table></div></div>
      <div class="card">
        <div class="card-head"><h2>Results (SGPA / CGPA)</h2><span class="badge-soft">Manual entry</span></div>
        <p class="muted small">Ye exam cell manually enter karta hai — system auto-calculate nahi karta.</p>
        <div id="saResults" class="muted small">Loading…</div></div>`,
    init: () => loadStudentAssn(),
  },
  /* v112: student class notes — absent hua to class ka notes yahan padh lo */
  notes: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Class Notes</h2><span class="badge-soft">Teachers jo aaj class me padhate hain</span></div>
        <p class="muted small" style="margin-bottom:8px;">Har subject ka class notes yahan milega — absent wale din ka notes bhi. Exam se pehle revision ke liye bhi perfect.</p>
        <div id="snNotes" class="muted small">Loading…</div></div>`,
    init: () => loadMyNotes(),
  },
  selfmark: {
    html: () => `
      <div class="card" style="max-width:560px;margin:0 auto;">
        <div class="card-head"><h2>Self Mark Attendance</h2><span class="badge-soft">Rotating QR</span></div>
        <p class="muted small" style="margin-bottom:4px;">QR scan karne se Session auto-fill hota hai. 6-digit <strong>rotating code</strong> teacher ki screen se lo — har 30 sec badalta hai!</p>
        <div class="entry-form">
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Session</b><small>QR scan karo ya teacher ka session ID daalo</small></div></div>
            <div class="entry-grid"><label class="f" style="grid-column:1/-1;"><span>Session ID</span><input class="input" id="smSessionInput" placeholder="Session ID (QR se auto)" /></label></div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">2</span><div><b>6-digit code</b><small>Teacher ki screen par dikh raha rotating code — 30 sec me badalta hai</small></div></div>
            <div class="entry-grid"><label class="f" style="grid-column:1/-1;"><span>Rotating code</span><input class="input big-code-input" id="smCodeInput" maxlength="6" inputmode="numeric" placeholder="______" /></label></div>
          </div>
          <div class="entry-sec">
            <div class="entry-sec-head"><span class="sec-no">3</span><div><b>Face proof (optional)</b><small>Selfie on karo — face registered ho to proxy impossible</small></div></div>
            <div class="entry-grid">
              <label class="f" style="grid-column:1/-1;">
                <span style="display:inline-flex;gap:8px;align-items:center;cursor:pointer;"><input type="checkbox" id="smSelfie" /> 🤳 Selfie / Face proof</span>
                <video id="smVideo" class="selfie-video" autoplay playsinline muted hidden></video>
                <small class="hint" id="faceStatus"></small></label>
            </div>
          </div>
          <div class="entry-actions">
            <span class="spacer muted small" id="smStatus"></span>
            <button class="btn btn-primary" id="smGo">✅ Mark Me Present</button>
          </div>
        </div>
        <div style="border-top:1px dashed var(--border-strong);padding-top:12px;margin-top:6px;">
          <button class="btn btn-ghost btn-sm" id="faceRegBtn">🧠 Register My Face (one-time)</button>
          <p class="muted small" style="margin-top:6px;">Face register karne ke baad selfie match zaroori hogi — proxy impossible!</p></div></div>`,
    init: () => {
      $('#smGo').addEventListener('click', safe(doSelfMark));
      $('#faceRegBtn').addEventListener('click', safe(registerFace));
      $('#faceStatus').textContent = state.user.hasFace ? '🧠 Face registered ✓ (verification active)' : 'Face registered nahi hai — selfie-only mode.';
      $('#smSelfie').addEventListener('change', async (e) => {
        const v = $('#smVideo');
        if (e.target.checked) {
          try { v.hidden = false; state.smStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode:'user' } }); v.srcObject = state.smStream; }
          catch { toast('Camera nahi khula.', 'error'); e.target.checked = false; v.hidden = true; }
        } else { v.hidden = true; stopSMStream(); }
      });
    },
  },
  leave: {
    html: () => `<div class="card">
      <div class="card-head"><h2>New Leave Application</h2><span class="badge-soft">Admin review karega</span></div>
      <form id="leaveForm" class="entry-form">
        <div class="entry-sec">
          <div class="entry-sec-head"><span class="sec-no">1</span><div><b>Leave details</b><small>Kis date aur kis type ka leave hai</small></div></div>
          <div class="entry-grid">
            <label class="f"><span>Date <em>*</em></span><input class="input" type="date" id="lvDate" required /><small class="hint">Jis din attendance nahi lag payegi</small></label>
            <label class="f"><span>Type</span>
              <select class="input" id="lvType"><option value="casual">Casual</option><option value="medical">🩺 Medical</option><option value="duty">🎯 Duty</option></select><small class="hint">Medical/Duty leave approved ho to absent count nahi hota</small></label>
          </div>
        </div>
        <div class="entry-sec">
          <div class="entry-sec-head"><span class="sec-no">2</span><div><b>Reason</b><small>Chhota sa reason likh do — admin isi se approve karega</small></div></div>
          <div class="entry-grid">
            <label class="f" style="grid-column:1/-1;"><span>Reason</span><textarea class="input" id="lvReason" rows="3" placeholder="e.g. Doctor appointment / family function"></textarea></label>
          </div>
        </div>
        <div class="entry-actions">
          <span class="spacer">* required fields</span>
          <button type="button" class="btn btn-ghost btn-sm" data-reset="leaveForm">Clear form</button>
          <button class="btn btn-primary">Submit Application →</button>
        </div>
      </form></div>
      <div class="card"><div class="card-head"><h2>My Applications</h2><span class="badge-soft">Status track</span></div><div id="myLeaves" class="muted small">Loading…</div></div>`,
    init: () => {
      $('#leaveForm').addEventListener('submit', safe(async (e) => {
        e.preventDefault();
        const r = await api('/api/leaves', { method:'POST', body: JSON.stringify({ date: $('#lvDate').value, type: $('#lvType').value, reason: $('#lvReason').value }) });
        toast(r.message); loadMyLeaves();
      }));
      return loadMyLeaves();
    },
  },
  timetable: {
    html: () => `<div class="card"><h2>Weekly Schedule</h2><div id="ttView"><p class="muted">Loading…</p></div></div>`,
    init: () => loadTimetableView(),
  },
},

parent: {
  /* v112: parent notifications inbox — absent alerts + SPR reports (WhatsApp-style prebuilt) */
  pnotifs: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Notifications</h2><span class="badge-soft" id="pnUnread">Loading…</span></div>
        <p class="muted small" style="margin-bottom:8px;">College ki taraf se saare alerts yahan aate hain — <strong>absent hone par</strong> turant alert, aur <strong>exam ke baad</strong> Student Performance Report. Har message ko WhatsApp ya email me ek click me aage bhej sakte ho.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <button class="btn btn-ghost btn-sm" id="pnWipe">✓ Sab read mark karo</button></div>
        <div id="pnList"></div></div>`,
    init: () => {
      $('#pnWipe').addEventListener('click', safe(async () => { await api('/api/pnotifs/read', { method:'POST', body: JSON.stringify({}) }); toast('Sab read mark ho gaya.'); loadPnotifs(); }));
      return loadPnotifs();
    },
  },
  child: {
    html: () => `
      <div class="card center" style="max-width:420px;">
        <h2 id="pcName">—</h2>
        <p class="muted small" id="pcClass"></p>
        <div class="ring-wrap"><svg viewBox="0 0 120 120" class="ring">
          <circle class="ring-bg" cx="60" cy="60" r="52" pathLength="100"></circle>
          <circle class="ring-fg" id="ringFg" cx="60" cy="60" r="52" pathLength="100"></circle></svg>
          <div class="ring-center"><span id="ringPct">—</span><small>attendance</small></div></div>
        <div id="pcElig"></div>
        <p class="muted small" id="pcMsg"></p>
        <div class="ring-stats">
          <div><strong id="statPresent">0</strong><span>Present</span></div>
          <div><strong id="statLate">0</strong><span>Late</span></div>
          <div><strong id="statAbsent">0</strong><span>Absent</span></div>
          <div><strong id="statTotal">0</strong><span>Classes</span></div></div></div>
      <div class="card center" style="max-width:420px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button class="btn btn-ghost btn-sm" data-pnav="childMarks">📈 Marks Report</button>
          <button class="btn btn-ghost btn-sm" data-pnav="childAssn">📚 Assignments</button>
          <button class="btn btn-ghost btn-sm" data-pnav="childNotes">📖 Class Notes</button>
          <button class="btn btn-ghost btn-sm" data-pnav="pnotifs">📩 Notifications</button>
          <button class="btn btn-ghost btn-sm" data-pnav="childTT">🗓️ Timetable</button>
          <button class="btn btn-ghost btn-sm" data-pnav="childLeaves">📝 Leaves</button></div>
        <p class="muted small" style="margin-top:8px;">Ye sab left side nav me bhi hai — ek-ek detail me dekho.</p></div>
      <div class="card"><h2>Subject-wise</h2><div id="pcSubjects" class="subject-list"></div></div>
      <div class="card"><h2>Assignments</h2><div id="pcAssn" class="muted small">Loading…</div></div>
      <div class="card"><h2>Leaves</h2><div id="pcLeaves" class="muted small">Loading…</div></div>
      <div class="card"><h2>Recent Log</h2><div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Subject</th><th>Status</th></tr></thead>
        <tbody id="pcLog"></tbody></table></div></div>`,
    init: () => {
      loadParentChild();
      document.querySelectorAll('[data-pnav]').forEach((b) => b.addEventListener('click', () => go(b.dataset.pnav))); /* v111 */
    },
  },
  /* v111: full Parent Portal — 4 naye views (pehle sab kuch ek hi view me tha) */
  childMarks: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Marks Report</h2><span class="badge-soft">Entry-only · teacher jaise daale waise</span></div>
        <p class="muted small" id="pmSum" style="margin-bottom:10px;">Loading…</p>
        <div id="pmBody"></div>
        <p class="muted small" style="margin-top:8px;">Internal/25 college khud calculate karta hai — jo entries teacher ne daali hai wahi dikhti hai.</p></div>`,
    init: () => loadChildMarks(),
  },
  childAssn: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Assignments</h2><span class="badge-soft">Submission tracker</span></div>
        <p class="muted small" id="paSum" style="margin-bottom:10px;"></p>
        <div id="paPending"></div>
        <div class="table-wrap" style="margin-top:10px;"><table>
          <thead><tr><th>Subject</th><th>Submitted</th><th>Progress</th></tr></thead>
          <tbody id="paBody"></tbody></table></div></div>`,
    init: () => loadChildAssn(),
  },
  childTT: {
    html: () => `<div class="card"><h2>Weekly Schedule</h2><p class="muted small" style="margin-bottom:6px;">Bache ki class ka timetable — aaj ke slots <strong>TODAY</strong> mark hote hai.</p><div id="ttView"><p class="muted">Loading…</p></div></div>`,
    init: () => loadTimetableView(),
  },
  childLeaves: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Leave Applications</h2><span class="badge-soft">Read-only · admin decide karta hai</span></div>
        <p class="muted small" style="margin-bottom:8px;">Bache ki saari leave applications — <strong>approved</strong> ho to us din absent count nahi hota.</p>
        <div id="plLeaves" class="muted small">Loading…</div></div>`,
    init: () => loadChildLeaves(),
  },
  /* v112: parent ke liye class notes — teacher aaj class me kya padhaya, bache padh sakte */
  childNotes: {
    html: () => `
      <div class="card">
        <div class="card-head"><h2>Class Notes</h2><span class="badge-soft">Teachers jo class me padhate hain</span></div>
        <p class="muted small" style="margin-bottom:8px;">Bache ke teachers har class ka notes yahan post karte hain — absent wale din ka notes bhi mil jayega.</p>
        <div id="pnNotes" class="muted small">Loading…</div></div>`,
    init: () => loadChildNotes(),
  },
},
};
/* v9.1: admin bhi wahi SPR dekhe (Principal access) — teacher.progress reuse */
SECTIONS.admin.progress = SECTIONS.teacher.progress;

/* ===== v112: danger zone — wipe ALL data (fresh BCA/BBA start) ===== */
async function wipeAllData() {
  const phrase = $('#wipeConfirm').value.trim();
  if (phrase !== 'DELETE ALL') return toast('Confirm box me exactly "DELETE ALL" likho.', 'error');
  if (!confirm('pakka? Supabase ka SAB data delete hoga — attendance, students, marks, sab.\nSirf aapka admin account bachega. Ye UNDO nahi hota!')) return;
  const r = await api('/api/admin/wipe', { method: 'POST', body: JSON.stringify({ confirm: phrase }) });
  $('#wipeResult').innerHTML = `<strong>${esc(r.message)}</strong>`;
  toast(r.message);
  loadAdminStudents();
}
/* ================= v8.6 Admin Management ================= */
async function loadAdmins() {
  const { users } = await api('/api/users?role=admin');
  const host = $('#adminsList'); if (!host) return;
  host.innerHTML = users.map((u) => `
    <div class="tt-row">
      <div class="avatar sm">${esc(u.name.charAt(0).toUpperCase())}</div>
      <strong style="flex:1;">${esc(u.name)}${state.user.id === u.id ? ' <span class="pill pill-soft" style="font-size:.62rem">YOU</span>' : ''}</strong>
      <span class="muted small">@${esc(u.username)}</span>
      <button class="btn btn-danger btn-sm" data-demote="${u.id}">⬇️ Demote</button>
    </div>`).join('') || '<p class="muted small">Koi admin nahi?</p>';
  host.querySelectorAll('[data-demote]').forEach((b) => b.addEventListener('click', () => demoteAdmin(b.dataset.demote)));
}
async function promoteToAdmin(id) {
  const u = [...studentCache, ...teacherCache].find((x) => x.id === id); if (!u) return;
  if (!confirm(`👑 ${u.name} ko ADMIN banao? Ye user full console access payega.`)) return;
  try {
    await api(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify({ role: 'admin' }) });
    toast(`${u.name} ab ADMIN hai 👑`);
    if ($('#studentsBody')) loadAdminStudents();
    if ($('#parentsBody')) loadAdminParents();
    if ($('#teachersBody')) loadAdminTeachers();
    if ($('#adminsList')) loadAdmins();
  } catch (e) { toast(e.message, 'error'); }
}
async function demoteAdmin(id) {
  const { users } = await api('/api/users?role=admin');
  const u = users.find((x) => x.id === id); if (!u) return;
  if (users.length <= 1) return toast('🛡️ Last admin demote nahi ho sakta — pehle kisi aur ko admin banao.', 'error');
  const newRole = prompt(`🛡️ ${u.name} ka naya role? (teacher / student)`, 'teacher');
  if (newRole === null) return;
  if (!['teacher', 'student'].includes(newRole.trim().toLowerCase())) return toast('Sirf teacher ya student likho.', 'error');
  try {
    await api(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify({ role: newRole.trim().toLowerCase() }) });
    toast(`${u.name} ab ${newRole.trim()} hai`);
    loadAdmins();
    if ($('#studentsBody')) loadAdminStudents();
    if ($('#parentsBody')) loadAdminParents();
    if ($('#teachersBody')) loadAdminTeachers();
  } catch (e) { toast(e.message, 'error'); }
}

/* ================= admin actions ================= */
let studentCache = [], teacherCache = [];
async function addStudent(e) {
  e.preventDefault();
  /* v115: parent phone/email bhi — dalte hi parent account auto-create + bind ho jata hai */
  const r = await api('/api/users', { method:'POST', body: JSON.stringify({
    role:'student', name: $('#stName').value.trim(), rollNo: $('#stRoll').value.trim(),
    program: $('#stProgram').value, branch: $('#stBranch').value, semester: $('#stSem').value,
    section: $('#stSec').value, email: $('#stEmail').value.trim(), cardId: $('#stCard').value.trim(), batch: $('#stBatch').value.trim(),
    fatherName: $('#stFather').value.trim(), motherName: $('#stMother').value.trim(),
    guardianPhone: $('#stParentPhone').value.trim(), guardianEmail: $('#stParentEmail').value.trim(),
    username: $('#stUsername').value.trim(), password: $('#stPassword').value }) });
  if (r.parentAccount) toast(`Student added ✅ · Parent account bhi: ${r.parentAccount.username} / ${r.parentAccount.password}`);
  else toast('Student added ✅');
  e.target.reset(); refresh();
}
async function addTeacher(e) {
  e.preventDefault();
  await api('/api/users', { method:'POST', body: JSON.stringify({
    role:'teacher', name: $('#tcName').value.trim(), program: $('#tcProgram').value, branch: $('#tcBranch').value,
    email: $('#tcEmail').value.trim(), subjects: $('#tcSubjects').value.split(',').map((s)=>s.trim()).filter(Boolean),
    username: $('#tcUsername').value.trim(), password: $('#tcPassword').value }) });
  toast('Teacher added ✅'); e.target.reset(); refresh();
}
/* ===== v112: SMART IMPORT — teacher ki demand: "4 columns ho ya 5-6-10, sab data apni jagah
   sort ho, kuch reject na ho". Headers ke synonyms auto-match hote hain (Admission No / Roll No /
   Registration No sab → rollNo), unknown columns extra JSON me save ho kar kabhi nahi khote. ===== */
const IMPORT_MAP = {
  admissionno: 'rollNo', admissionnumber: 'rollNo', admissionid: 'rollNo', admission: 'rollNo', rollno: 'rollNo', rollnumber: 'rollNo', roll: 'rollNo', enrollmentno: 'rollNo', enrollmentnumber: 'rollNo', enrolmentno: 'rollNo', enrolno: 'rollNo', regno: 'rollNo', registrationno: 'rollNo', registrationnumber: 'rollNo', universityrollno: 'rollNo',
  studentname: 'name', studentsname: 'name', fullname: 'name', name: 'name',
  fathername: 'fatherName', fathersname: 'fatherName', father: 'fatherName', parentname: 'fatherName', guardianname: 'fatherName',
  mothername: 'motherName', mothersname: 'motherName', mother: 'motherName',
  parentphone: 'guardianPhone', parentmobile: 'guardianPhone', parentmobilenumber: 'guardianPhone', parentcontact: 'guardianPhone', parentcontactno: 'guardianPhone', guardianphone: 'guardianPhone', guardianmobile: 'guardianPhone', fatherphone: 'guardianPhone', fathermobile: 'guardianPhone', fathermobilenumber: 'guardianPhone', phone: 'guardianPhone', phoneno: 'guardianPhone', phonenumber: 'guardianPhone', mobile: 'guardianPhone', mobilenumber: 'guardianPhone', mobilephone: 'guardianPhone', contact: 'guardianPhone', contactno: 'guardianPhone', contactnumber: 'guardianPhone', whatsapp: 'guardianPhone', whatsappphone: 'guardianPhone',
  parentemail: 'guardianEmail', guardianemail: 'guardianEmail', fatheremail: 'guardianEmail',
  email: 'email', mail: 'email', emailid: 'email', studentemail: 'email',
  course: 'program', programme: 'program', program: 'program', department: 'program',
  branch: 'branch', stream: 'branch', specialization: 'branch',
  semester: 'semester', sem: 'semester',
  section: 'section', sec: 'section', class: 'section', classname: 'section',
  batch: 'batch',
  username: 'username', userid: 'username', loginid: 'username', user: 'username',
  password: 'password', pass: 'password', pwd: 'password',
  /* v115: parent auto-provision columns — student import me hi parent account ban jata hai */
  parentusername: 'parentUsername', parentid: 'parentUsername', parentlogin: 'parentUsername', parentuser: 'parentUsername', parentloginid: 'parentUsername',
  parentpassword: 'parentPassword', parentpass: 'parentPassword', parentpwd: 'parentPassword',
  role: 'role', usertype: 'role',
  subjects: 'subjects', subject: 'subjects', subjectstaught: 'subjects',
  /* v118: teacher ki file me header koi bhi ho — aur bhi variants auto-match */
  studentid: 'rollNo', studentcode: 'rollNo', regdno: 'rollNo', regnum: 'rollNo', regnumber: 'rollNo', universityroll: 'rollNo', universityregno: 'rollNo',
  student: 'name', nameofstudent: 'name', nameofcandidate: 'name', candidatename: 'name', wardname: 'name',
  phno: 'guardianPhone', mobileno: 'guardianPhone', whatsappno: 'guardianPhone', whatsappnumber: 'guardianPhone', parentno: 'guardianPhone', parentnumber: 'guardianPhone', parentsphone: 'guardianPhone', parentphoneno: 'guardianPhone', parentcontactnumber: 'guardianPhone', guardianno: 'guardianPhone', guardiannumber: 'guardianPhone', guardianphoneno: 'guardianPhone', guardiancontact: 'guardianPhone', guardiancontactno: 'guardianPhone', motherphone: 'guardianPhone', mothermobile: 'guardianPhone', mothersphone: 'guardianPhone', mothersmobile: 'guardianPhone', mothercontact: 'guardianPhone', fathercontact: 'guardianPhone', fathercontactno: 'guardianPhone', telephone: 'guardianPhone', telephoneno: 'guardianPhone', phone1: 'guardianPhone',
  emailaddress: 'email', mailid: 'email', mailid2: 'email', gmail: 'email', mail2: 'email',
  parentmail: 'guardianEmail', parentemailid: 'guardianEmail', guardianmail: 'guardianEmail', guardianemailid: 'guardianEmail', fathermail: 'guardianEmail', fatheremailid: 'guardianEmail',
  currentsemester: 'semester', semister: 'semester',
  sectionname: 'section', programname: 'program', coursename: 'program',
  login: 'username', loginname: 'username', userlogin: 'username',
  userpassword: 'password', loginpassword: 'password',
  subjectlist: 'subjects', subjectsassigned: 'subjects',
  parentuserid: 'parentUsername', parentaccount: 'parentUsername',
};
const IMPORT_LABELS = { rollNo: 'Admission/Roll No', name: 'Name', fatherName: "Father's Name", motherName: "Mother's Name", guardianPhone: 'Parent Phone', guardianEmail: 'Parent Email', email: 'Email', program: 'Program', branch: 'Branch', semester: 'Semester', section: 'Section', batch: 'Batch', username: 'Username', password: 'Password', role: 'Role', subjects: 'Subjects', parentUsername: 'Parent Username', parentPassword: 'Parent Password' };
function mapImportRows(raw) {
  const matched = new Map(); const extras = new Set();
  const rows = raw.map((o) => {
    const out = {}; const ex = {};
    for (const k of Object.keys(o)) {
      const v = String(o[k] ?? '').trim();
      /* v118: matching ke liye header FULLY normalize (apostrophe/dot/hyphen sab out),
         par EXTRA column original header naam ke saath save hota hai ("Father's Name" jaisa dikhe) */
      const nk = String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
      const target = IMPORT_MAP[nk];
      if (target) { matched.set(target, IMPORT_LABELS[target] || target); if (!out[target]) out[target] = v; }
      else if (v) { ex[String(k).trim()] = v; extras.add(String(k).trim()); }
    }
    if (Object.keys(ex).length) out.extra = ex;
    return out;
  });
  return { rows, matched: [...matched.values()], extras: [...extras] };
}
async function bulkImportStudents() {
  const f = $('#bulkFile').files[0];
  if (!f) return toast('Pehle file choose karo (Excel ya CSV).', 'error');
  let raw;
  try { raw = await parseExcelOrCSV(f); }
  catch (e) { return toast('File read fail: ' + e.message, 'error'); }
  const m = mapImportRows(raw);
  const students = m.rows.filter((s) => s.name || s.username || s.rollNo || (s.extra && Object.keys(s.extra).length));
  if (!students.length) return toast('File me koi data nahi mila (sirf khaali rows hain).', 'error');
  const tCount = students.filter((s) => String(s.role || '').toLowerCase() === 'teacher').length;
  const msg = `${students.length} rows import (${students.length - tCount} students${tCount ? ` + ${tCount} teachers` : ''})\n\nAuto-matched columns: ${m.matched.join(', ') || 'koi nahi'}${m.extras.length ? `\nExtra columns (ye bhi sab save hongi): ${m.extras.join(', ')}` : ''}\n\nMissing username/password/semester/branch auto-generate ho jayenge — kuch bhi reject nahi hoga.\n⚠️ v116: Same roll/username wale EXISTING students UPDATE honge (Father's Name/Phone wapas fill) — duplicate NAHI banega. Continue?`;
  if (!confirm(msg)) return;
  const res = await api('/api/users/bulk', { method:'POST', body: JSON.stringify({ students }) });
  /* v115: parent credentials table — import ke baad seedha copy/share karne ke liye */
  const creds = (res.parentCreds || []).map((c) => `<tr><td>${esc(c.ward)}</td><td><code>${esc(c.username)}</code></td><td><code>${esc(c.password)}</code></td></tr>`).join('');
  $('#bulkResult').innerHTML = `<strong>${esc(res.message)}</strong>` +
    (res.updated ? `<br/>✏️ <strong>${res.updated}</strong> existing students UPDATE hue — khaali Father's Name/Parent Phone ab bhar gaye (Custom Report Builder me dikhega)` : '') +
    (res.autoFixed ? `<br/>⚡ ${res.autoFixed} missing fields auto-fill hue` : '') +
    (res.parentsCreated ? `<br/>👨‍👩‍👧 ${res.parentsCreated} parent accounts auto-ban gaye (username = password, niche list hai):` +
      `<div class="table-wrap" style="margin-top:8px;max-height:260px;overflow-y:auto;"><table><thead><tr><th>Student</th><th>Parent Username</th><th>Password</th></tr></thead><tbody>${creds}</tbody></table></div>` : '') +
    (res.errors.length ? `<br/>Errors:<br/>${res.errors.map(esc).join('<br/>')}` : '');
  toast(res.message, res.added ? 'success' : 'error');
  loadAdminStudents();
}
async function bulkImportTeachers() {
  const f = $('#tBulkFile').files[0];
  if (!f) return toast('Pehle file choose karo (Excel ya CSV).', 'error');
  let raw;
  try { raw = await parseExcelOrCSV(f); }
  catch (e) { return toast('File read fail: ' + e.message, 'error'); }
  /* v118: teacher import ab SAME smart mapper use karta hai — column order/naam kuch bhi ho, auto-match;
     unknown columns extra me save. Role har row pe teacher force hota hai. */
  const m = mapImportRows(raw);
  const teachers = m.rows.map((o) => ({ ...o, role: 'teacher' })).filter((s) => s.name || s.username || s.password);
  if (!teachers.length) return toast('File me koi valid teacher row nahi mili (name/username/password check karo).', 'error');
  if (!confirm(`${teachers.length} teachers import karna hai.\n\nAuto-matched columns: ${m.matched.join(', ') || 'koi nahi'}${m.extras.length ? `\nExtra columns (ye bhi save hongi): ${m.extras.join(', ')}` : ''}\nMissing username/password auto-generate honge. Continue?`)) return;
  const res = await api('/api/users/bulk', { method:'POST', body: JSON.stringify({ students: teachers }) });
  $('#tBulkResult').innerHTML = `<strong>${esc(res.message)}</strong>` + (res.errors.length ? `<br/>Errors:<br/>${res.errors.map(esc).join('<br/>')}` : '');
  toast(res.message, res.added ? 'success' : 'error');
  loadAdminTeachers();
}
function downloadStudentTemplate() {
  if (!window.XLSX) return toast('Excel library load nahi hui (CDN).', 'error');
  const sample = [
    { role: 'student', name: 'Riya Sharma', rollNo: '251117002101', program: 'BCA', branch: 'General', semester: '1', section: 'A', email: 'riya@student.glbim.ac.in', fatherName: 'Suresh Sharma', motherName: 'Kavita Sharma', guardianPhone: '9876543210', guardianEmail: 'suresh.sh@gmail.com', username: 'riya', password: 'riya123' },
    { role: 'student', name: 'Aman Gupta', rollNo: '251117002102', program: 'BCA', branch: 'General', semester: '3', section: 'B', email: 'aman@student.glbim.ac.in', fatherName: 'Rajesh Gupta', motherName: 'Sunita Gupta', guardianPhone: '9812345678', guardianEmail: 'rajesh.g@gmail.com', username: 'aman', password: 'aman456' },
    { role: 'student', name: 'Priya Singh', rollNo: '251119001101', program: 'BBA', branch: 'General', semester: '1', section: 'A', email: 'priya@student.glbim.ac.in', fatherName: 'Mohan Singh', motherName: 'Rekha Singh', guardianPhone: '9765432109', guardianEmail: 'mohan.s@gmail.com', username: 'priya', password: 'priya789' },
    { role: 'teacher', name: 'Prof. Rajesh Kumar', rollNo: '', program: 'BCA', branch: 'General', semester: '', section: '', email: 'rajesh@glbim.ac.in', fatherName: '', motherName: '', guardianPhone: '', guardianEmail: '', username: 'rajesh', password: 'teach123', subjects: 'DBMS, Data Structures' },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  ws['!cols'] = [{wch:9},{wch:18},{wch:15},{wch:9},{wch:9},{wch:9},{wch:8},{wch:28},{wch:16},{wch:16},{wch:13},{wch:24},{wch:11},{wch:11},{wch:26}];
  const help = XLSX.utils.aoa_to_sheet([
    ['GLBIM (BCA + BBA) Bulk Import — INSTRUCTIONS'], [],
    ['SYSTEM SIRF BCA + BBA DEPARTMENT KE LIYE HAI — program me BCA ya BBA likho.'],
    ['Kuch bhi reject NAHI hota:'],
    ['  • Username/password missing? → auto-generate (roll no / username hi password)'],
    ['  • Program/branch/semester missing ya galat? → default (BCA / General / 1)'],
    ['  • Excel me 5, 6, 10 ya jitne bhi columns? → known columns auto-match,'],
    ['    baaki UNKNOWN columns bhi student record me save ho kar kabhi nahi khote!'],
    [],
    ['COLUMN NAMES (koi bhi naam chalega — synonyms auto-match):'],
    ['  Roll No / Admission No / Registration No / Enrollment No → Admission No'],
    ['  Name / Student Name / Full Name → Name'],
    ["  Father's Name / Parent Name → Father's Name"],
    ['  Phone / Mobile / Contact / WhatsApp / Parent Phone → Parent Phone'],
    ['  Email / Mail → Email  |  Parent Email → Parent Email'],
    ['  Course / Program / Department → Program (BCA ya BBA)'],
    ['  Branch / Stream → Branch (BCA/BBA me: General)'],
    ['  Semester / Sem → Semester (1-6)'],
    ['  Class / Section / Sec → Section (A, B, C…)'],
    ['  Username / Login ID  |  Password / Pass  |  Role (student/teacher)'],
    ['  Parent Username / Parent ID (optional)  |  Parent Password (optional)'],
    [],
    ['IMPORTANT:'],
    ['  • ★ NEW: Parent Phone/Email dala to PARENT ACCOUNT AUTO-CREATE ho jayega —'],
    ['    alag se parent banana nahi padega! Username: p_<rollno>, password = username.'],
    ['    Import ke baad parent login list screen pe aa jayegi — print karke share karo.'],
    ['  • Parent Phone 10-digit number — isi se absent alert WhatsApp jata hai!'],
    ["  • Father's Name SPR (Student Performance Report) me print hota hai."],
    ['  • Parent account banao to wahi number parent portal pe WhatsApp button deta hai.'],
    ['  • Teacher rows me: name, username, password (subjects optional, comma-separated).'],
    [],
    ['program values: BCA, BBA  |  branch: General  |  semester: 1-6'],
    ['username UNIQUE hona chahiye (duplicate ho to system khud 2, 3 laga dega).'],
  ]);
  makeWorkbook([['Data', ws, null], ['Instructions', help, [{ wch: 90 }]]], 'GLBIM-BCA-BBA-import-template.xlsx');
  toast('Template downloaded — Instructions sheet padhna!');
}
function downloadTeacherTemplate() {
  if (!window.XLSX) return toast('Excel library load nahi hui (CDN).', 'error');
  const sample = [
    { name: 'Prof. Rajesh Kumar', username: 'rajesh', password: 'teach123', program: 'BCA', branch: 'General', email: 'rajesh@glbim.ac.in', subjects: 'DBMS, Data Structures' },
    { name: 'Prof. Sunita Jain', username: 'sunita', password: 'teach123', program: 'BBA', branch: 'General', email: 'sunita@glbim.ac.in', subjects: 'Business Accounting' },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  ws['!cols'] = [{wch:24},{wch:14},{wch:12},{wch:10},{wch:42},{wch:30},{wch:32}];
  const help = XLSX.utils.aoa_to_sheet([
    ['Teacher Bulk Import — Instructions'], [],
    ['Zaroori columns: name, username, password'],
    ['Optional: program, branch, email, subjects'],
    ['subjects: comma-separated (Excel me pura value ek hi cell me rakho)'],
    ['username UNIQUE hona chahiye — duplicate skip honge'],
  ]);
  makeWorkbook([['Teachers', ws, null], ['Instructions', help, [{ wch: 70 }, { wch: 30 }]]], 'GLBIM-teacher-import-template.xlsx');
  toast('Teacher template downloaded!');
}
async function removeUser(id) {
  if (!confirm('Remove permanently?')) return;
  try {
    await api(`/api/users/${id}`, { method:'DELETE' });
    toast('Removed.');
    if ($('#studentsBody')) loadAdminStudents();
    if ($('#parentsBody')) loadAdminParents();
    if ($('#teachersBody')) loadAdminTeachers();
    if ($('#adminsList')) loadAdmins();
  } catch (e) { toast(e.message, 'error'); }
}
async function editStudent(id) {
  const u = studentCache.find((x) => x.id === id); if (!u) return;
  const name = prompt('Name:', u.name); if (name === null) return;
  const roll = prompt('Roll no:', u.rollNo); if (roll === null) return;
  const sem = prompt(`Semester (1–${(PROGRAMS[u.program]||{}).sems||8}):`, u.semester); if (sem === null) return;
  const sec = prompt(`Section (${(state.sections||[]).join('/')} ya blank):`, u.section); if (sec === null) return;
  const batch = prompt('Batch (e.g. 2023-27 · archive search ke liye):', u.batch || ''); if (batch === null) return;
  const email = prompt('Email:', u.email); if (email === null) return;
  const card = prompt('RFID Card ID:', u.cardId); if (card === null) return;
  await api(`/api/users/${id}`, { method:'PATCH', body: JSON.stringify({ name, rollNo: roll, semester: sem, section: sec, batch, email, cardId: card }) });
  toast('Updated ✏️'); loadAdminStudents();
}
async function editTeacher(id) {
  const u = teacherCache.find((x) => x.id === id); if (!u) return;
  const name = prompt('Name:', u.name); if (name === null) return;
  const subjects = prompt('Subjects (blank = any):', (u.subjects || []).join(', ')); if (subjects === null) return;
  await api(`/api/users/${id}`, { method:'PATCH', body: JSON.stringify({ name, subjects: subjects.split(',').map((s)=>s.trim()).filter(Boolean) }) });
  toast('Updated ✏️'); loadAdminTeachers();
}
async function resetPassword(id) {
  const u = [...studentCache, ...teacherCache].find((x) => x.id === id); if (!u) return;
  const pw = prompt(`New password for ${u.name}:`); if (pw === null) return;
  await api(`/api/users/${id}`, { method:'PATCH', body: JSON.stringify({ password: pw }) });
  toast('Password reset ✅');
}
async function createParent(id) {
  const u = studentCache.find((x) => x.id === id); if (!u) return;
  const un = prompt(`Parent username for ${u.name}:`); if (!un) return;
  const pw = prompt('Parent password (min 4):'); if (!pw) return;
  try {
    await api('/api/users', { method:'POST', body: JSON.stringify({ role:'parent', username: un, password: pw, parentOf: id }) });
    toast('👨‍👩‍👧 Parent account created! Login share karo.');
  } catch (e) { toast(e.message, 'error'); }
}
async function loadAdminStudents() {
  const { users } = await api('/api/users?role=student');
  studentCache = users;
  $('#studentsBody').innerHTML = users.length ? users.map((u) => `
    <tr><td>${esc(u.rollNo || '—')}</td><td>${esc(u.name)}${u.hasFace ? ' <span class="pill pill-good" style="font-size:.6rem">🧠 face</span>' : ''}</td><td>${esc(u.username)}</td>
    <td>${esc(classLabel(u))}</td><td>${u.semester ?? '—'}${u.section ? ' / ' + esc(u.section) : ''}</td>
    <td class="table-actions">
      <button class="btn btn-ghost btn-sm" data-idcard="${u.id}">🪪</button>
      <button class="btn btn-ghost btn-sm" data-parent="${u.id}" title="Create parent login">👨‍👩‍👧</button>
      <button class="btn btn-ghost btn-sm" data-edit="${u.id}">✏️</button>
      <button class="btn btn-ghost btn-sm" data-pw="${u.id}">🔑</button>
      <button class="btn btn-ghost btn-sm" data-prom="${u.id}" title="Make Admin">👑</button>
      <button class="btn btn-danger btn-sm" data-del="${u.id}">✕</button></td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">No students.</td></tr>';
  $('#studentsBody').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => removeUser(b.dataset.del)));
  $('#studentsBody').querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editStudent(b.dataset.edit)));
  $('#studentsBody').querySelectorAll('[data-pw]').forEach((b) => b.addEventListener('click', () => resetPassword(b.dataset.pw)));
  $('#studentsBody').querySelectorAll('[data-idcard]').forEach((b) => b.addEventListener('click', () => showIDCard(b.dataset.idcard)));
  $('#studentsBody').querySelectorAll('[data-parent]').forEach((b) => b.addEventListener('click', () => createParent(b.dataset.parent)));
  $('#studentsBody').querySelectorAll('[data-prom]').forEach((b) => b.addEventListener('click', () => promoteToAdmin(b.dataset.prom)));
  wireSearch('#stSearch', '#studentsBody');
}
async function loadAdminTeachers() {
  const { users } = await api('/api/users?role=teacher');
  teacherCache = users;
  $('#teachersBody').innerHTML = users.length ? users.map((u) => {
    const pills = (u.subjects || []).map((s) => `<span class="pill pill-soft">${esc(s)}</span>`).join(' ');
    return `<tr><td>${esc(u.name)}${!u.email ? ' <span class="risk-flag">no email</span>' : ''}</td><td>${esc(u.username)}</td>
      <td>${esc(u.program)}${u.branch && u.branch !== 'General' ? ' · ' + esc(u.branch) : ''}</td>
      <td>${pills ? `<div class="subject-pills">${pills}</div>` : '<span class="muted small">Any</span>'}</td>
      <td class="table-actions">
        <button class="btn btn-ghost btn-sm" data-edit="${u.id}">✏️</button>
        <button class="btn btn-ghost btn-sm" data-pw="${u.id}">🔑</button>
        <button class="btn btn-ghost btn-sm" data-prom="${u.id}" title="Make Admin">👑</button>
        <button class="btn btn-danger btn-sm" data-del="${u.id}">✕</button></td></tr>`;
  }).join('') : '<tr><td colspan="5" class="empty">No teachers.</td></tr>';
  $('#teachersBody').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => removeUser(b.dataset.del)));
  $('#teachersBody').querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editTeacher(b.dataset.edit)));
  $('#teachersBody').querySelectorAll('[data-pw]').forEach((b) => b.addEventListener('click', () => resetPassword(b.dataset.pw)));
  $('#teachersBody').querySelectorAll('[data-prom]').forEach((b) => b.addEventListener('click', () => promoteToAdmin(b.dataset.prom)));
  wireSearch('#tcSearch', '#teachersBody');
}
function recentRate(stats) {
  const recent = stats.logs.slice(0, 10);
  if (!recent.length) return null;
  return recent.filter((l) => l.status !== 'absent').length / recent.length;
}
async function loadDefaulters() {
  const { report } = await api('/api/reports/overall');
  const th = state.settings.threshold;
  const bad = report.filter((r) => r.total > 0 && r.percentage < th).sort((a, b) => a.percentage - b.percentage);
  $('#defList').innerHTML = bad.length
    ? bad.map((r) => {
        const rr = recentRate(r);
        const proj = rr !== null ? Math.round(((r.attended + rr * 10) / (r.total + 10)) * 100) : null;
        const risk = proj !== null && proj < th ? '<span class="risk-flag">📉 risk</span>' : '';
        return `<div class="def-row"><span><strong>${esc(r.name)}</strong>${risk} <span class="muted small">${esc(r.rollNo || '')} · ${esc(classLabel(r))} · Sem ${r.semester}</span></span><span class="pill pill-${pctClass(r.percentage)}">${r.percentage}%</span></div>`;
      }).join('')
    : `<p class="muted">✅ Sab safe (${th}%+).</p>`;
}
async function restoreBackup() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    if (!confirm('⚠️ Database REPLACE hoga?')) return;
    try { const r = await api('/api/admin/restore', { method:'POST', body: await f.text() }); toast(r.message); clearSession(); location.reload(); }
    catch (e) { toast(e.message, 'error'); }
  };
  inp.click();
}
async function loadHolidays() {
  const { items } = await api('/api/holidays');
  $('#holList').innerHTML = items.length ? items.map((h) => `
    <span class="pill pill-warn" style="margin:2px;">${h.date} · ${esc(h.title)}
      <button class="btn btn-danger btn-sm" data-hol="${h.date}" style="padding:1px 7px;margin-left:4px;">✕</button></span>`).join(' ')
    : 'Koi holidays nahi.';
  $('#holList').querySelectorAll('[data-hol]').forEach((b) => b.addEventListener('click', safe(async () => {
    await api(`/api/holidays/${b.dataset.hol}`, { method:'DELETE' }); toast('Removed.'); loadHolidays();
  })));
}
async function loadAdminTimetable() {
  const { items } = await api(`/api/timetable?program=${encodeURIComponent($('#vtProgram').value)}&branch=${encodeURIComponent($('#vtBranch').value)}&semester=${$('#vtSem').value}&section=${encodeURIComponent($('#vtSec').value)}`);
  $('#ttAdminView').innerHTML = renderTT(items, { admin: true });
  $('#ttAdminView').querySelectorAll('[data-ttdel]').forEach((b) => b.addEventListener('click', safe(async () => {
    await api(`/api/timetable/${b.dataset.ttdel}`, { method:'DELETE' }); loadAdminTimetable();
  })));
  $('#ttAdminView').querySelectorAll('[data-ttsub]').forEach((b) => b.addEventListener('click', safe(async () => {
    const { users } = await api('/api/users?role=teacher');
    const name = prompt('Substitute teacher (exact name):\n' + users.map((u) => u.name).join(', '));
    if (!name) return;
    const t2 = users.find((u) => u.name.toLowerCase() === name.toLowerCase());
    if (!t2) return toast('Teacher not found.', 'error');
    const r = await api(`/api/timetable/${b.dataset.ttsub}`, { method:'PATCH', body: JSON.stringify({ teacherId: t2.id }) });
    toast(r.message); loadAdminTimetable();
  })));
}
function renderTT(items, opts = {}) {
  if (!items.length) return '<p class="muted small">Koi slots nahi.</p>';
  const today = DAYS_SHORT[new Date().getDay()];
  const holidays = opts.holidays || [];
  if (holidays.includes(todayISO())) return `<div class="holiday-banner">🏛️ Aaj Holiday hai — ${esc(holidayTitle(todayISO()))}. Classes nahi.</div>` + DAYS.map((day) => {
    const di = items.filter((i) => i.day === day); if (!di.length) return '';
    return `<div class="tt-day">${day}</div>` + di.map((i) => `<div class="tt-row"><span class="tt-per">P${i.period}</span><strong style="flex:1;">${esc(i.subject)}</strong><span class="muted small">${esc(i.teacherName || 'TBA')}</span></div>`).join('');
  }).join('');
  return DAYS.map((day) => {
    const di = items.filter((i) => i.day === day); if (!di.length) return '';
    const isToday = today === day;
    return `<div class="tt-day">${day}${isToday ? ' · <span style="color:var(--primary)">TODAY</span>' : ''}</div>` +
      di.map((i) => `<div class="tt-row ${isToday ? 'today' : ''}">
        <span class="tt-per">P${i.period}</span>
        <strong style="flex:1;">${esc(i.subject)}</strong>
        <span class="muted small">${esc(i.teacherName || 'TBA')}</span>
        ${opts.admin ? `<button class="btn btn-ghost btn-sm" data-ttsub="${i.id}" title="Substitution">🔄</button>
        <button class="btn btn-danger btn-sm" data-ttdel="${i.id}">✕</button>` : ''}</div>`).join('');
  }).join('');
}
let _holidayMap = {};
function holidayTitle(d) { return (_holidayMap[d] || 'Holiday'); }
async function loadTimetableView() {
  try {
    const [{ items }, { items: hols }] = await Promise.all([api('/api/timetable'), api('/api/holidays')]);
    _holidayMap = {}; hols.forEach((h) => { _holidayMap[h.date] = h.title; });
    $('#ttView').innerHTML = renderTT(items, { holidays: hols.map((h) => h.date) });
  } catch (e) { $('#ttView').innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
}
const rangeQ = () => { const p = new URLSearchParams(); if ($('#repFrom') && $('#repFrom').value) p.set('from', $('#repFrom').value); if ($('#repTo') && $('#repTo').value) p.set('to', $('#repTo').value); const s = p.toString(); return s ? '?' + s : ''; };
async function loadAdminReport() {
  const q = rangeQ();
  const { report } = await api('/api/reports/overall' + q);
  const th = state.settings.threshold;
  $('#repRangeNote').textContent = q ? `Filtered: ${$('#repFrom').value || 'start'} → ${$('#repTo').value || 'today'}` : 'Full data';
  $('#reportBody').innerHTML = report.length ? report.map((r) => `
    <tr><td>${esc(r.rollNo || '—')}</td><td>${esc(r.name)}</td><td>${esc(classLabel(r))} · S${r.semester}${r.section ? esc(r.section) : ''}</td>
    <td>${r.total}</td><td>${r.present}/${r.late}/${r.absent}</td>
    <td><span class="pill pill-${pctClass(r.percentage)}">${r.percentage}%</span></td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">No data.</td></tr>';
  wireSearch('#repSearch', '#reportBody');
  killCharts();
  if (window.Chart) {
    const map = {};
    report.forEach((r) => { (map[r.program || '?'] = map[r.program || '?'] || []).push(r.percentage); });
    const progs = Object.keys(map);
    _charts.push(new Chart($('#branchChart'), { type:'bar',
      data: { labels: progs, datasets: [{ data: progs.map((b) => Math.round(map[b].reduce((a,v)=>a+v,0)/map[b].length)), backgroundColor: ['#4a6ac7','#5eb2e8','#38b2a3','#9b8aec','#f0b057','#ef8ed9','#24387f'], borderRadius: 6 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } } }));
    try {
      const { items } = await api('/api/reports/correlation' + q);
      if (items.length) {
        _charts.push(new Chart($('#corrChart'), { type:'scatter',
          data: { datasets: [{ label: 'Student', data: items.map((i) => ({ x: i.pct, y: i.marksPct })), backgroundColor: 'rgba(74,106,199,.65)' }] },
          options: { scales: { x: { title: { display: true, text: 'Attendance %' }, min: 0, max: 100 }, y: { title: { display: true, text: 'Avg Marks %' }, min: 0, max: 100 } } } }));
        const n = items.length;
        const mx = items.reduce((a,i)=>a+i.pct,0)/n, my = items.reduce((a,i)=>a+i.marksPct,0)/n;
        const num = items.reduce((a,i)=>a+(i.pct-mx)*(i.marksPct-my),0);
        const den = Math.sqrt(items.reduce((a,i)=>a+(i.pct-mx)**2,0) * items.reduce((a,i)=>a+(i.marksPct-my)**2,0)) || 1;
        const r2 = (num/den).toFixed(2);
        $('#corrNote').innerHTML = `Correlation coefficient: <strong>${r2}</strong> ${r2 > 0.5 ? '— attendance aur marks ka strong link! 📈' : r2 > 0.2 ? '— mild link.' : '— kam link (ya data kam hai).'}`;
      } else $('#corrNote').textContent = 'Marks data nahi — teacher se marks entry karwao.';
    } catch {}
  }
  try {
    const { items } = await api('/api/reports/subjects');
    const sorted = [...items].sort((a, b) => a.pct - b.pct);
    $('#subjStats').innerHTML = sorted.map((s) => `
      <div class="subject-item" style="margin-bottom:12px;">
        <div class="subject-head"><strong>${esc(s.subject)}</strong>
        <span class="pill pill-${pctClass(s.pct)}">${s.pct}%</span></div>
        <div class="bar"><div class="bar-fill ${pctClass(s.pct)}" style="width:${s.pct}%"></div></div>
        <span class="muted small">${s.sessions} sessions · ${s.total} entries</span></div>`).join('') || 'No data.';
  } catch {}
  try {
    const { items } = await api('/api/reports/workload');
    $('#workBody').innerHTML = items.map((w) => `
      <tr><td><strong>${esc(w.name)}</strong> <span class="muted small">@${esc(w.username)}</span></td>
      <td>${w.sessions}</td><td>${w.marked}</td>
      <td>${w.avg != null ? `<span class="pill pill-${pctClass(w.avg)}">${w.avg}%</span>` : '—'}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No teachers.</td></tr>';
  } catch {}
}
async function loadRegister() {
  const subject = $('#rgSubject').value.trim();
  if (!subject) return toast('Subject daalo.', 'error');
  const { dates, rows, month } = await api(`/api/register?program=${encodeURIComponent($('#rgProgram').value)}&branch=${encodeURIComponent($('#rgBranch').value)}&semester=${$('#rgSem').value}&section=${encodeURIComponent($('#rgSec').value)}&subject=${encodeURIComponent(subject)}&month=${$('#rgMonth').value}`);
  if (!dates.length) { $('#regView').innerHTML = '<p class="muted small">Is month me is subject ke sessions nahi.</p>'; return; }
  $('#regView').innerHTML = `
    <p class="muted small">${esc(subject)} · ${month} · ${dates.length} sessions · ${rows.length} students</p>
    <div class="table-wrap"><table class="reg-table">
      <thead><tr><th>Roll</th><th>Name</th>${dates.map((d) => `<th title="${d}">${d.slice(8)}</th>`).join('')}<th>P</th><th>L</th><th>A</th><th>%</th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td>${esc(r.rollNo || '—')}</td><td style="text-align:left;">${esc(r.name)}</td>
        ${r.cells.map((c) => `<td><span class="pill ${cellCls(c)}" style="padding:1px 7px;font-size:.62rem;">${c ? abbr(c) : '·'}</span></td>`).join('')}
        <td>${r.P}</td><td>${r.L}</td><td>${r.A}</td>
        <td>${r.pct != null ? `<span class="pill pill-${pctClass(r.pct)}">${r.pct}%</span>` : '—'}</td></tr>`).join('')}</tbody></table></div>
    <button class="btn btn-ghost btn-sm" id="regPrint" style="margin-top:12px;">🖨️ Print Register</button>`;
  $('#regPrint').addEventListener('click', () => {
    const w = window.open('', '_blank', 'width=1000,height=700');
    w.document.write(`<html><head><title>Register ${esc(subject)} ${month}</title><style>
      body{font-family:Arial;padding:20px}h2{text-align:center}
      table{border-collapse:collapse;width:100%;font-size:11px}
      th,td{border:1px solid #333;padding:4px 6px;text-align:center}
      td:nth-child(2){text-align:left}</style></head><body>
      <h2>GL Bajaj Institute of Technology & Management</h2>
      <h3>${esc(subject)} — ${month} (${dates.length} sessions)</h3>
      ${$('#regView').querySelector('table').outerHTML}</body></html>`);
    w.document.close(); setTimeout(() => w.print(), 400);
  });
}
async function loadLeaveAdmin() {
  const { items } = await api('/api/leaves');
  $('#leaveAdminList').innerHTML = items.length ? items.map((l) => `
    <div class="tt-row"><strong style="flex:1;">${esc(l.studentName || '')} <span class="muted small">${esc(l.rollNo || '')}</span></strong>
      <span class="pill pill-soft">${esc(l.type)}</span><span class="muted small">${l.date}</span>
      <span class="muted small" style="max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(l.reason || '')}</span>
      ${l.status === 'pending'
        ? `<button class="btn btn-primary btn-sm" data-lvok="${l.id}">✓</button><button class="btn btn-danger btn-sm" data-lvno="${l.id}">✕</button>`
        : `<span class="pill ${l.status === 'approved' ? 'pill-good' : 'pill-bad'}">${l.status}</span>`}</div>`).join('')
    : '<p class="muted small">Koi applications nahi.</p>';
  $('#leaveAdminList').querySelectorAll('[data-lvok]').forEach((b) => b.addEventListener('click', () => decideLeave(b.dataset.lvok, 'approved')));
  $('#leaveAdminList').querySelectorAll('[data-lvno]').forEach((b) => b.addEventListener('click', () => decideLeave(b.dataset.lvno, 'rejected')));
}
async function decideLeave(id, decision) { toast((await api(`/api/leaves/${id}/decide`, { method:'POST', body: JSON.stringify({ decision }) })).message); loadLeaveAdmin(); }
async function loadFixAdmin() {
  const { items } = await api('/api/corrections');
  $('#fixAdminList').innerHTML = items.length ? items.map((c) => `
    <div class="tt-row"><strong style="flex:1;">${esc(c.studentName || '')}</strong>
      <span class="muted small">${c.date} · ${esc(c.subject)}</span>
      <span class="pill pill-warn">${esc(c.current)} → ${esc(c.requested)}</span>
      <span class="muted small" style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.reason || '')}</span>
      ${c.status === 'pending'
        ? `<button class="btn btn-primary btn-sm" data-fxok="${c.id}">✓ Fix</button><button class="btn btn-danger btn-sm" data-fxno="${c.id}">✕</button>`
        : `<span class="pill ${c.status === 'approved' ? 'pill-good' : 'pill-bad'}">${c.status}</span>`}</div>`).join('')
    : '<p class="muted small">Koi requests nahi.</p>';
  $('#fixAdminList').querySelectorAll('[data-fxok]').forEach((b) => b.addEventListener('click', () => decideFix(b.dataset.fxok, 'approved')));
  $('#fixAdminList').querySelectorAll('[data-fxno]').forEach((b) => b.addEventListener('click', () => decideFix(b.dataset.fxno, 'rejected')));
}
async function decideFix(id, decision) { toast((await api(`/api/corrections/${id}/decide`, { method:'POST', body: JSON.stringify({ decision }) })).message); loadFixAdmin(); }
async function loadAnnList() {
  const { items } = await api('/api/announcements');
  $('#annList').innerHTML = items.length ? items.map((a) => `
    <div class="ann-item" style="display:flex;justify-content:space-between;gap:10px;align-items:center;">
      <span><strong>📢 ${esc(a.title)}</strong> <span class="muted small">— ${esc(a.body)} · ${a.ts.slice(0,10)}</span></span>
      <button class="btn btn-danger btn-sm" data-adel="${a.id}">Delete</button></div>`).join('')
    : '<p class="muted small">None yet.</p>';
  $('#annList').querySelectorAll('[data-adel]').forEach((b) => b.addEventListener('click', safe(async () => {
    await api(`/api/announcements/${b.dataset.adel}`, { method:'DELETE' }); loadAnnList(); renderAnnouncements();
  })));
}
const AUDIT_STYLE = {
  LOGIN_OK:['pill-good','🔓 Login'], LOGIN_FAIL:['pill-bad','⛔ Failed'], LOCKED:['pill-bad','🔒 Locked'],
  OTP_SENT:['pill-soft','✉️ OTP'], LOGOUT:['pill-soft','🚪 Logout'], USER_ADD:['pill-good','＋ User'],
  USER_DEL:['pill-bad','🗑 Removed'], USER_EDIT:['pill-warn','✏️ Edited'], USER_BULK:['pill-good','📥 Bulk'],
  ATT_SAVE:['pill-soft','✅ Attendance'], ATT_EDIT_LATE:['pill-warn','⏰ Late edit'], SELFMARK:['pill-good','📲 Self'],
  SM_OPEN:['pill-soft','📲 Open'], PROXY_FLAG:['pill-bad','🚨 Proxy'], FACE_OK:['pill-good','🧠 Face ok'],
  FACE_FAIL:['pill-bad','🧠 Face FAIL'], FACE_REG:['pill-good','🧠 Face reg'], FACE_DEL:['pill-warn','🧠 Face del'],
  PROMOTE:['pill-good','🎓 Promote'], TT_ADD:['pill-soft','🗓️ Slot'], TT_DEL:['pill-warn','🗑 Slot del'],
  TT_SUB:['pill-warn','🔄 Substitute'], LEAVE_NEW:['pill-soft','📝 Leave'], LEAVE_OK:['pill-good','✓ Leave'],
  LEAVE_NO:['pill-bad','✕ Leave'], FIX_REQ:['pill-soft','⚠️ Fix req'], FIX_OK:['pill-good','✓ Fixed'],
  FIX_NO:['pill-bad','✕ Fix no'], ANN_ADD:['pill-good','📢 Notice'], MARKS:['pill-soft','📝 Marks'],
  BACKUP:['pill-soft','💾 Backup'], RESTORE:['pill-warn','📤 Restore'], CHANGE_PW:['pill-warn','🔑 PW'],
  MAIL_DEFAULTERS:['pill-soft','📧 Mail'], RFID:['pill-soft','📶 RFID'], CERT:['pill-soft','🧾 Cert'],
  HOLIDAY_ADD:['pill-soft','🏛️ Holiday'], HOLIDAY_DEL:['pill-warn','🗑 Holiday'], SETTINGS:['pill-warn','⚙️ Settings'],
  SECTIONS:['pill-warn','🏫 Sections'], SETUP_ADMIN:['pill-good','👑 First admin'],
  ROLE_PROMOTE:['pill-good','👑 Admin bana'], ROLE_DEMOTE:['pill-warn','⬇️ Demote'], PROFILE_EDIT:['pill-soft','✏️ Profile'],
  ASSIGN_ADD:['pill-good','📚 Assignment'], ASSIGN_DEL:['pill-warn','🗑 Assn del'], ASSIGN_SUB:['pill-soft','📚 Subs'],
  RESULT_SET:['pill-soft','🎓 Results'], ROLLOVER:['pill-warn','🎓 Rollover'],
};
async function loadAudit() {
  const { logs } = await api('/api/admin/audit');
  $('#auditBody').innerHTML = logs.map((l) => {
    const st = AUDIT_STYLE[l.action] || ['pill-soft', l.action];
    return `<tr><td><span class="pill ${st[0]}">${st[1]}</span></td><td><strong>${esc(l.who)}</strong></td><td class="muted">${esc(l.detail)}</td><td class="muted small">${new Date(l.ts).toLocaleString()}</td></tr>`;
  }).join('');
}

/* ================= teacher: mark ================= */
function getSubject() { return mySubjects().length ? $('#tSubjectSelect').value : $('#tSubject').value.trim(); }
async function loadRoster() {
  const subject = getSubject(), date = $('#tDate').value;
  if (!subject) return toast('Subject daalo.', 'error');
  if (!date) return toast('Date chuno.', 'error');
  const program = $('#mProgram').value, branch = $('#mBranch').value, semester = $('#mSem').value, section = $('#mSec').value;
  const { students } = await api(`/api/students?program=${encodeURIComponent(program)}&branch=${encodeURIComponent(branch)}&semester=${semester}&section=${encodeURIComponent(section)}`);
  state.roster = students; state.marks = new Map(); state.focusIdx = 0;
  if (!state.roster.length) {
    $('#markCard').hidden = true; $('#rosterHint') && ($('#rosterHint').innerHTML = '');
    rememberClass(program, branch, semester, section);
    smartEmptyDiagnose(program, branch, semester, section); /* v110: khaali roster pe sahi class dhundo */
    return;
  }
  rememberClass(program, branch, semester, section); /* v110 */
  if ($('#rosterHint')) $('#rosterHint').innerHTML = '';
  const { record, locked } = await api(`/api/attendance/class?program=${encodeURIComponent(program)}&branch=${encodeURIComponent(branch)}&semester=${semester}&section=${encodeURIComponent(section)}&subject=${encodeURIComponent(subject)}&date=${date}`);
  state.roster.forEach((s) => {
    const saved = record && record.entries.find((e) => e.studentId === s.id);
    state.marks.set(s.id, saved && ['present','late','absent'].includes(saved.status) ? saved.status : 'present');
  });
  $('#tNote').value = (record && record.note) || '';
  $('#markCard').hidden = false;
  renderRoster();
  if (locked) toast('🔒 24h+ purana session — edit lock (admin hi kar sakta hai).', 'info');
  else if (record) toast('Existing session loaded.');
}
/* v110: empty roster pe smart diagnosis — poore college ke active students ek baar nikaal ke,
   kaunsi classes me kitne students hai wo dikhao (one-click load). Rollover/alumni/branch-mismatch
   sab cases ye turant samjha deta hai. */
async function smartEmptyDiagnose(program, branch, semester, section) {
  const host = $('#rosterHint'); if (!host) return;
  const label = `${program}${branch && branch !== 'General' ? ' · ' + branch : ''} · Sem ${semester}${section ? ' · Sec ' + section : ''}`;
  host.innerHTML = '<p class="muted small" style="margin-top:10px;">🔍 College roster check kar rahe hai…</p>';
  try {
    const { students } = await api('/api/students'); /* no filters — saare active students */
    if (!students.length) {
      host.innerHTML = `<div style="border:1.5px dashed var(--border-strong);border-radius:14px;padding:16px;margin-top:12px;">
        <p>❌ <strong>${esc(label)}</strong> me koi student nahi mila — aur poore college me abhi koi <strong>active student hi nahi</strong> hai.</p>
        <p class="muted small" style="margin-top:6px;">Admin login karke Students me add/import karo. Agar Rollover chala tha to students alumni ban gaye honge — wo Archive me milenge.</p></div>`;
      return;
    }
    const g = new Map();
    students.forEach((s) => { const k = `${s.program || '—'}||${s.branch || 'General'}||${s.semester ?? '?'}`; g.set(k, (g.get(k) || 0) + 1); });
    const btns = [...g.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => {
      const [p, b, s] = k.split('||');
      const lab = `${p}${b && b !== 'General' ? ' · ' + b : ''} · Sem ${s}`;
      return `<button class="btn btn-ghost btn-sm" data-pickclass="${esc(p)}|${esc(b)}|${esc(s)}">${esc(lab)} — ${n}</button>`;
    }).join(' ');
    host.innerHTML = `<div style="border:1.5px dashed var(--amber);border-radius:14px;padding:16px;margin-top:12px;">
      <p>❌ <strong>${esc(label)}</strong> me koi active student nahi mila.</p>
      <p class="muted small" style="margin:6px 0;">Ye classes me students hai — click karke wahi class load karo:</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">${btns}</div></div>`;
    host.querySelectorAll('[data-pickclass]').forEach((b) => b.addEventListener('click', () => {
      const [p, br, s] = b.dataset.pickclass.split('|');
      const prog = PROGRAMS[p] ? p : 'BCA'; /* v110: unknown program pe safe fallback */
      $('#mProgram').value = prog; $('#mProgram').dispatchEvent(new Event('change'));
      $('#mBranch').value = br; $('#mSem').value = s; $('#mSec').value = '';
      loadRoster();
    }));
  } catch { host.innerHTML = ''; }
}
function renderRoster() {
  const program = $('#mProgram').value, branch = $('#mBranch').value, section = $('#mSec').value;
  $('#classListTitle').textContent = `${program}${branch !== 'General' ? ' · ' + branch : ''} · Sem ${$('#mSem').value}${section ? ' · ' + section : ''} · ${getSubject()}`;
  $('#classListDate').textContent = $('#tDate').value;
  const L = { present: t('present'), late: t('late'), absent: t('absent') };
  $('#studentList').innerHTML = state.roster.map((s, i) => {
    const st = state.marks.get(s.id);
    return `<div class="student-row ${i === state.focusIdx ? 'focused' : ''}" style="animation-delay:${Math.min(i*0.04,0.4)}s">
      <div class="avatar sm">${esc(s.name.charAt(0).toUpperCase())}</div>
      <div class="student-info"><strong>${esc(s.name)}</strong><span>${esc(s.rollNo || s.username)} · ${esc(classLabel(s))}${s.section ? ' · ' + esc(s.section) : ''}</span></div>
      <div class="toggle-group">${['present','late','absent'].map((k) =>
        `<button class="toggle ${k} ${st === k ? 'on' : ''}" data-id="${s.id}" data-status="${k}">${L[k]}</button>`).join('')}</div></div>`;
  }).join('');
  $('#studentList').querySelectorAll('.toggle').forEach((b) => b.addEventListener('click', () => { state.marks.set(b.dataset.id, b.dataset.status); renderRoster(); }));
  const c = { present: 0, late: 0, absent: 0 };
  state.roster.forEach((s) => { c[state.marks.get(s.id)]++; });
  $('#markCounts').innerHTML = `<span class="pill pill-good">${c.present} P</span> <span class="pill pill-warn">${c.late} L</span> <span class="pill pill-bad">${c.absent} A</span>`;
  const f = document.querySelector('.student-row.focused');
  if (f) f.scrollIntoView({ block: 'nearest' });
}
async function saveAttendance() {
  const entries = state.roster.map((s) => ({ studentId: s.id, status: state.marks.get(s.id) }));
  const res = await api('/api/attendance', { method:'POST', body: JSON.stringify({
    program: $('#mProgram').value, branch: $('#mBranch').value, semester: $('#mSem').value, section: $('#mSec').value,
    subject: getSubject(), date: $('#tDate').value, note: $('#tNote').value, entries }) });
  toast(res.message || 'Saved.');
  /* v112: absent parents ko alert chala — bata do teacher ko */
  if (res.notified) setTimeout(() => toast(`📩 ${res.notified} parent${res.notified > 1 ? 's' : ''} ko absent alert chala (parent portal + email + WhatsApp ready)`, 'info'), 900);
  if (entries.every((e) => e.status !== 'absent')) { confetti(); toast('🎉 Perfect attendance!'); }
}
function pickRandom() {
  if (!state.roster.length) return toast('Pehle students load karo.', 'error');
  $('#pickModal').hidden = false;
  const names = state.roster.map((s) => s.name);
  let i = 0;
  const iv = setInterval(() => { $('#pickName').textContent = names[i++ % names.length]; }, 70);
  setTimeout(() => { clearInterval(iv); $('#pickName').textContent = names[Math.floor(Math.random()*names.length)]; confetti(); }, 1400);
}
async function openSelfMark() {
  if (!state.roster.length) return toast('Pehle students load karo.', 'error');
  const r = await api('/api/selfmark/open', { method:'POST', body: JSON.stringify({
    program: $('#mProgram').value, branch: $('#mBranch').value, semester: $('#mSem').value,
    section: $('#mSec').value, subject: getSubject(), date: $('#tDate').value, useGeo: true }) });
  state.smSession = r.session;
  $('#smPanel').hidden = false;
  $('#smSessionId').textContent = r.session;
  if (window.QRCode) {
    try {
      const canvas = $('#qrBox').querySelector('canvas') || (() => { const c = document.createElement('canvas'); $('#qrBox').appendChild(c); return c; })();
      await QRCode.toCanvas(canvas, `${location.origin}/?sm=${r.session}`, { width: 150, margin: 1 });
    } catch {}
  } else {
    /* v116: QR engine nahi mila — pehle unpkg CDN 404 tha (build/ path exist nahi karta), ab local vendor hai.
       Ye fallback sirf tab dikhega jab script load hi na hui (rare). */
    $('#qrBox').insertAdjacentHTML('beforeend', '<p class="muted small" style="color:#c0121f;">QR engine load nahi hua — page refresh karke dobara try karo. Session ID + code se self-mark abhi bhi chalega.</p>');
  }
  toast('Rotating QR ON — code har 30s badlega', 'info');
  const rotate = async () => {
    try {
      const { code } = await api(`/api/selfmark/rotate?session=${state.smSession}`);
      $('#smCode').textContent = code;
      $('#smCountdown').textContent = `⏱️ ${30 - Math.floor(Date.now()/1000) % 30}s me naya code`;
    } catch { $('#smCode').textContent = 'EXPIRED'; }
  };
  await rotate();
  state.smRotTimer = setInterval(rotate, 3000);
  startSMPoll();
}
function startSMPoll() {
  state.smTimer = setInterval(safe(async () => {
    if (!state.smSession) return;
    const r = await api(`/api/selfmark/status?session=${state.smSession}`);
    $('#smLive').textContent = r.closed ? '⏰ Expired' : `${r.items.length} self-marked`;
    $('#smLiveList').innerHTML = r.items.map((i) => `<div class="tt-row" style="padding:5px 10px;">
      <strong style="flex:1;">${esc(i.name)}</strong><span class="muted small">${esc(i.rollNo || '')}</span>
      ${i.flagged ? '<span class="pill pill-bad">flagged</span>' : '<span class="pill pill-good">✓</span>'}</div>`).join('');
  }), 4000);
}
function stopSMTimers() { if (state.smTimer) clearInterval(state.smTimer); if (state.smRotTimer) clearInterval(state.smRotTimer); state.smTimer = state.smRotTimer = null; }
async function closeSelfMark() {
  if (!state.smSession) return;
  await api('/api/selfmark/close', { method:'POST', body: JSON.stringify({ session: state.smSession }) });
  state.smSession = null; stopSMTimers(); $('#smPanel').hidden = true;
  toast('Closed. Roster reload ho raha hai…', 'info');
  await loadRoster();
}
let recog = null;
function toggleVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast('Voice supported nahi (Chrome try karo).', 'error');
  if (state.voiceOn) return stopVoice();
  recog = new SR();
  recog.continuous = true; recog.interimResults = false; recog.lang = 'en-IN';
  recog.onresult = (e) => {
    const said = e.results[e.results.length - 1][0].transcript.trim().toLowerCase();
    if (/next|down/.test(said)) { state.focusIdx = Math.min(state.roster.length - 1, state.focusIdx + 1); renderRoster(); }
    else if (/back|up/.test(said)) { state.focusIdx = Math.max(0, state.focusIdx - 1); renderRoster(); }
    else if (/present/.test(said) && state.roster[state.focusIdx]) { state.marks.set(state.roster[state.focusIdx].id, 'present'); renderRoster(); }
    else if (/late/.test(said) && state.roster[state.focusIdx]) { state.marks.set(state.roster[state.focusIdx].id, 'late'); renderRoster(); }
    else if (/absent/.test(said) && state.roster[state.focusIdx]) { state.marks.set(state.roster[state.focusIdx].id, 'absent'); renderRoster(); }
    else if (/save|submit/.test(said)) safe(saveAttendance)();
  };
  recog.onend = () => { if (state.voiceOn) { try { recog.start(); } catch {} } };
  try { recog.start(); state.voiceOn = true; $('#micBtn').classList.add('rec'); toast('🎙️ Voice ON', 'info'); } catch {}
}
function stopVoice() { if (recog) { try { recog.stop(); } catch {} recog = null; } state.voiceOn = false; const b = $('#micBtn'); if (b) b.classList.remove('rec'); }
async function loadSessions() {
  const { sessions } = await api('/api/me/sessions');
  $('#sessionsBody').innerHTML = sessions.length ? sessions.map((s) => {
    const pct = s.total ? Math.round(((s.present + s.late) / s.total) * 100) : 0;
    return `<tr><td>${s.date}</td><td>${esc(s.program)}${s.branch && s.branch !== 'General' ? ' · ' + esc(s.branch) : ''} · S${s.semester}${s.section ? ' · ' + esc(s.section) : ''}</td>
    <td>${esc(s.subject)}</td><td class="muted small">${esc(s.note || '—')}</td>
    <td>${s.present}/${s.late}/${s.total}</td><td><span class="pill pill-${pctClass(pct)}">${pct}%</span></td></tr>`;
  }).join('') : '<tr><td colspan="6" class="empty">None yet.</td></tr>';
}
/* ============ teacher: marks + Excel import ============ */
async function loadMarksRoster() {
  const subject = $('#mkSubject').value.trim(), exam = $('#mkExam').value.trim(), max = Number($('#mkMax').value);
  if (!subject || !exam || !max) return toast('Subject, exam aur max daalo.', 'error');
  const { students } = await api(`/api/students?program=${encodeURIComponent($('#mkProgram').value)}&branch=${encodeURIComponent($('#mkBranch').value)}&semester=${$('#mkSem').value}&section=${encodeURIComponent($('#mkSec').value)}`);
  if (!students.length) { $('#mkCard').hidden = true; return toast('No students.', 'error'); }
  rememberClass($('#mkProgram').value, $('#mkBranch').value, $('#mkSem').value, $('#mkSec').value); /* v110 */
  const { items } = await api(`/api/marks/class?subject=${encodeURIComponent(subject)}&exam=${encodeURIComponent(exam)}&program=${encodeURIComponent($('#mkProgram').value)}&branch=${encodeURIComponent($('#mkBranch').value)}&semester=${$('#mkSem').value}&section=${encodeURIComponent($('#mkSec').value)}`);
  const existing = new Map(items.map((i) => [i.student_id, i]));
  state.roster = students;
  $('#mkCard').hidden = false;
  $('#mkTitle').textContent = `${subject} · ${exam} · max ${max}`;
  $('#mkList').innerHTML = students.map((s) => {
    const ex = existing.get(s.id) || {};
    const mst = ex.status || 'scored';
    return `<div class="student-row"><div class="avatar sm">${esc(s.name.charAt(0).toUpperCase())}</div>
    <div class="student-info"><strong>${esc(s.name)}</strong><span>${esc(s.rollNo || s.username)}</span></div>
    <select class="input" style="max-width:132px;" data-mst="${s.id}" title="Result status">
      <option value="scored" ${mst === 'scored' ? 'selected' : ''}>Scored</option>
      <option value="absent" ${mst === 'absent' ? 'selected' : ''}>Absent</option>
      <option value="debarred" ${mst === 'debarred' ? 'selected' : ''}>Debarred</option></select>
    <input class="input" style="max-width:110px;text-align:center;font-weight:700;" type="number" min="0" max="${max}" step="0.5"
      data-mk="${s.id}" value="${ex.score ?? ''}" placeholder="—" /></div>`;
  }).join('');
}
function downloadMarksTemplate() {
  if (!state.roster.length) return toast('Pehle Load Students karo — template me rollNo prefilled milte hain.', 'error');
  if (!window.XLSX) return toast('Excel library load nahi hui (CDN).', 'error');
  const rows = state.roster.map((s) => ({ rollNo: s.rollNo || s.username, name: s.name, score: '' }));
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [{ wch: 18 }, { wch: 26 }, { wch: 10 }];
  const help = XLSX.utils.aoa_to_sheet([
    ['Marks Import Template — Instructions'], [],
    ['1. rollNo column ko EDIT MAT karo — wahi student match hota hai.'],
    ['2. Sirf "score" column me number bharo (max ' + ($('#mkMax').value || 30) + ').'],
    ['3. Khaali score = us student ka skip.'],
    ['4. Save (.xlsx) → 📥 Import scores from file → 💾 Save Marks.'],
  ]);
  makeWorkbook([['Marks', ws, null], ['Instructions', help, [{ wch: 66 }]]], `marks-${($('#mkSubject').value.trim() || 'subject')}-${($('#mkExam').value.trim() || 'exam')}.xlsx`);
  toast('Template downloaded — rollNo already bhare hain!');
}
async function importMarksFile() {
  const f = $('#mkFile').files[0];
  if (!f) return toast('Pehle file choose karo (Excel ya CSV).', 'error');
  if (!state.roster.length) return toast('Pehle Load Students karo.', 'error');
  let raw;
  try {
    if (/\.xlsx$|\.xls$/i.test(f.name)) {
      if (!window.XLSX) return toast('Excel library load nahi hui (CDN).', 'error');
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false }).map(normKeys);
    } else {
      const text = await f.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parseLine = (line) => { const out = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') { q = !q; continue; } if (ch === ',' && !q) { out.push(cur); cur = ''; continue; } cur += ch; } out.push(cur); return out.map((s) => s.trim()); };
      let header = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/[\s_]/g, ''));
      let start = 1;
      if (!header.includes('rollno') && !header.includes('username')) { header = ['rollno', 'score']; start = 0; }
      raw = [];
      for (let i = start; i < lines.length; i++) { const c = parseLine(lines[i]); const o = {}; header.forEach((h, j) => { o[h] = c[j] || ''; }); raw.push(o); }
    }
  } catch (e) { return toast('File read fail: ' + e.message, 'error'); }
  const byRoll = new Map(state.roster.map((s) => [String(s.rollNo || '').toLowerCase(), s]));
  const byUser = new Map(state.roster.map((s) => [String(s.username).toLowerCase(), s]));
  let matched = 0, noScore = 0; const missing = [];
  for (const o of raw) {
    const key = String(o.rollno || o.roll || o.username || '').toLowerCase();
    if (!key) continue;
    const stu = byRoll.get(key) || byUser.get(key);
    if (!stu) { missing.push(key); continue; }
    const score = String(o.score ?? o.marks ?? o.marksobtained ?? '').trim();
    const inp = $(`#mkList [data-mk="${stu.id}"]`);
    if (!inp) continue;
    if (score === '') { noScore++; continue; }
    inp.value = Number(score); matched++;
  }
  const missMsg = missing.length ? ` · ⚠️ ${missing.length} rollNo class me nahi mile (${missing.slice(0, 4).join(', ')}${missing.length > 4 ? '…' : ''})` : '';
  toast(`✅ ${matched} scores fill hue${noScore ? ` · ${noScore} khaali score skip` : ''}${missMsg}`, matched ? 'success' : 'error');
}
async function saveMarks() {
  const entries = [...$('#mkList').querySelectorAll('[data-mk]')]
    .map((i) => ({ studentId: i.dataset.mk, score: i.value === '' ? null : Number(i.value), status: ($(`#mkList [data-mst="${i.dataset.mk}"]`) || {}).value || 'scored' }))
    .filter((e) => e.score != null || e.status !== 'scored');
  if (!entries.length) return toast('Koi score daalo ya status set karo pehle.', 'error');
  const res = await api('/api/marks/bulk', { method:'POST', body: JSON.stringify({
    subject: $('#mkSubject').value.trim(), exam: $('#mkExam').value.trim(), max: Number($('#mkMax').value), entries }) });
  toast(res.message);
}
/* v117: saved marks ko parents ko push karo — WhatsApp (agar live) + email + parent inbox */
async function pushMarksParents() {
  const subject = $('#mkSubject').value.trim(), exam = $('#mkExam').value.trim();
  if (!subject || !exam) return toast('Subject + exam pehle bharo, phir push karo.', 'error');
  if (!confirm(`Push ${subject} · ${exam} marks to all parents of this class?\n\nHar student ke parent ko WhatsApp (agar live) + email + inbox alert jayega.`)) return;
  const btn = $('#mkPush'); btn.disabled = true;
  try {
    const res = await api('/api/marks/push', { method:'POST', body: JSON.stringify({ subject, exam, program: $('#mkProgram').value, branch: $('#mkBranch').value, semester: Number($('#mkSem').value), section: $('#mkSec').value }) });
    toast(res.message || `Pushed to ${res.notified} parents.`, 'success');
  } catch (e) { toast(e.message || 'Push fail hua.', 'error'); }
  btn.disabled = false;
}
const normExamKey = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const findMark = (arr, label) => (arr || []).find((m) => normExamKey(m.exam) === normExamKey(label));
const fmtMark = (x) => { const n = Math.round(Number(x) * 10) / 10; return Number.isFinite(n) ? String(n) : '—'; };
/* Mirror of college rule: best-N tests (converted) + attendance + discipline + assignment = Internal /total */
function computeInternal(scheme, row) {
  const s = scheme || {};
  const tests = Array.isArray(s.tests) ? s.tests : [];
  const scored = tests.map((t) => {
    const m = findMark(row.marks, t.label);
    const ok = m && m.status === 'scored' && Number.isFinite(Number(m.score));
    const max = Math.max(1, Number(t.max) || 1);
    const raw = ok ? Math.max(0, Number(m.score)) : 0;
    return { label: t.label, max, raw, pct: ok ? Math.max(0, Math.min(1, Number(m.score) / Math.max(1, Number(m.max) || max))) : 0 };
  });
  let testMarks = 0, usedTests = [];
  if (scored.length) {
    const best = [...scored].sort((a, b) => (s.rankBy === 'raw' ? b.raw - a.raw : b.pct - a.pct)).slice(0, Math.min(Math.max(1, Number(s.bestCount) || 2), scored.length));
    if (s.rankBy === 'raw') {
      const sumRaw = best.reduce((a, t) => a + t.raw, 0), sumMax = best.reduce((a, t) => a + t.max, 0);
      testMarks = sumMax ? (sumRaw / sumMax) * (Number(s.testWeight) || 0) : 0;
    } else testMarks = (best.reduce((a, t) => a + t.pct, 0) / best.length) * (Number(s.testWeight) || 0);
    usedTests = best.map((t) => t.label);
  }
  const attPct = Math.max(0, Math.min(100, Number(row.attPct) || 0));
  let attMarks = 0;
  if (s.attendanceMode === 'proportional') attMarks = (attPct / 100) * (Number(s.attendanceWeight) || 0);
  else { const slab = (s.attendanceSlabs || []).find((x) => attPct >= Number(x.min)); attMarks = slab ? Math.min(Number(s.attendanceWeight) || 0, Number(slab.marks) || 0) : 0; }
  const dm = findMark(row.marks, 'Discipline');
  const discMarks = dm && dm.status === 'scored' ? Math.max(0, Math.min(Number(s.disciplineWeight) || 0, Number(dm.score) || 0)) : 0;
  let asgnMarks = 0;
  if (s.assignmentMode === 'auto') asgnMarks = (Number(row.asgnTotal) > 0 ? (Number(row.asgnDone) || 0) / Number(row.asgnTotal) : 0) * (Number(s.assignmentWeight) || 0);
  else { const am = findMark(row.marks, 'Assignment'); asgnMarks = am && am.status === 'scored' ? Math.max(0, Math.min(Number(s.assignmentWeight) || 0, Number(am.score) || 0)) : 0; }
  const total = Math.max(0, Math.min(Number(s.total) || 25, testMarks + attMarks + discMarks + asgnMarks));
  return { testMarks, attMarks, discMarks, asgnMarks, total, usedTests, attPct };
}
function downloadCSVLocal(headers, rows, filename) {
  const esc = (v) => { const s2 = String(v == null ? '' : v); return /[",\n]/.test(s2) ? '"' + s2.replace(/"/g, '""') + '"' : s2; };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 800);
}
/* ---- teacher: internal sheet ---- */
async function loadInternalSheet() {
  const subject = $('#inSubject').value.trim();
  if (!subject) return toast('Subject daalo.', 'error');
  const qs = `program=${encodeURIComponent($('#inProgram').value)}&branch=${encodeURIComponent($('#inBranch').value)}&semester=${$('#inSem').value}&section=${encodeURIComponent($('#inSec').value)}&subject=${encodeURIComponent(subject)}`;
  const d = await api(`/api/internal/class?${qs}`);
  if (!d.students.length) { $('#inCard').hidden = true; return toast('Is class me students nahi mile.', 'error'); }
  rememberClass($('#inProgram').value, $('#inBranch').value, $('#inSem').value, $('#inSec').value);
  state.internal = { ...d, subject };
  renderInternalSheet();
}
function internalRowData(sid) {
  const d = state.internal;
  const att = d.attByStudent[sid] || { total: 0, attended: 0, subjects: {} };
  const sb = (att.subjects || {})[d.subject] || { total: 0, attended: 0 };
  const asg = d.asgnByStudent[sid] || { done: 0, total: 0 };
  return { marks: d.marksByStudent[sid] || [], attPct: sb.total ? Math.round((sb.attended / sb.total) * 100) : 0, attTotal: sb.total, attAttended: sb.attended, asgnDone: asg.done, asgnTotal: asg.total };
}
function renderInternalSheet() {
  const d = state.internal, s = d.scheme;
  $('#inCard').hidden = false;
  $('#inTitle').textContent = `${d.subject} · Internal /${s.total}`;
  $('#inSchemeNote').textContent = `Best ${s.bestCount} of ${s.tests.map((t) => `${t.label}(/${t.max})`).join(' + ')} → /${s.testWeight} · Att ${s.attendanceMode === 'slab' ? 'slab' : 'prop'} → /${s.attendanceWeight} · Discipline → /${s.disciplineWeight} · Assignment (${s.assignmentMode}) → /${s.assignmentWeight}`;
  const head = `<tr><th>S.No</th><th>Roll</th><th>Name</th><th>Father's Name</th>` +
    s.tests.map((t) => `<th>${esc(t.label)} <small style="font-weight:400;">/${t.max}</small></th>`).join('') +
    `<th>Att% <small style="font-weight:400;">(subject)</small></th>` +
    `<th>Asgn <small style="font-weight:400;">/${s.assignmentWeight}</small></th>` +
    `<th>Disc <small style="font-weight:400;">/${s.disciplineWeight}</small></th>` +
    `<th>Internal <small style="font-weight:400;">/${s.total}</small></th><th>Published</th></tr>`;
  $('#inHead').innerHTML = head;
  $('#inList').innerHTML = d.students.map((st, i) => {
    const rd = internalRowData(st.id);
    const comp = computeInternal(s, rd);
    const pub = d.publishedByStudent[st.id];
    const asgnCell = s.assignmentMode === 'auto'
      ? `<span class="pill pill-soft" title="auto: submitted/total">${rd.asgnTotal ? `${rd.asgnDone}/${rd.asgnTotal} → ${fmtMark(comp.asgnMarks)}` : '—'}</span>`
      : (() => { const m = findMark(rd.marks, 'Assignment'); return `<input class="input" style="max-width:70px;text-align:center;" type="number" min="0" max="${s.assignmentWeight}" step="0.5" data-asgn="${st.id}" value="${m && m.status === 'scored' ? m.score : ''}" placeholder="—" />`; })();
    const discM = findMark(rd.marks, 'Discipline');
    return `<tr>
      <td class="muted small">${i + 1}</td>
      <td class="muted small">${esc(st.rollNo)}</td>
      <td><strong>${esc(st.name)}</strong></td>
      <td class="muted small">${esc(st.fatherName || '—')}</td>
      ${s.tests.map((t) => { const m = findMark(rd.marks, t.label); return `<td><input class="input" style="max-width:70px;text-align:center;" type="number" min="0" max="${t.max}" step="0.5" data-test="${esc(t.label)}" data-sid="${st.id}" value="${m && m.status === 'scored' ? m.score : ''}" placeholder="—" /></td>`; }).join('')}
      <td><span class="pill ${pctClass(comp.attPct)}" title="${rd.attAttended}/${rd.attTotal} classes (subject)">${comp.attPct}%</span></td>
      <td>${asgnCell}</td>
      <td><input class="input" style="max-width:70px;text-align:center;" type="number" min="0" max="${s.disciplineWeight}" step="0.5" data-disc="${st.id}" value="${discM && discM.status === 'scored' ? discM.score : ''}" placeholder="—" /></td>
      <td><strong style="color:var(--accent, #c0121f);" data-total="${st.id}" title="tests ${fmtMark(comp.testMarks)} (${comp.usedTests.join(' + ') || '—'}) + att ${fmtMark(comp.attMarks)} + disc ${fmtMark(comp.discMarks)} + asgn ${fmtMark(comp.asgnMarks)}">${fmtMark(comp.total)}</strong></td>
      <td>${pub != null ? `<span class="pill pill-good" title="SPR me published">✓ ${fmtMark(pub)}</span>` : '<span class="muted small">—</span>'}</td>
    </tr>`;
  }).join('');
  $('#inList').querySelectorAll('input[data-test],input[data-asgn],input[data-disc]').forEach((inp) => inp.addEventListener('input', () => itestRecalc(inp.dataset.sid)));
}
function itestRecalc(sid) {
  const d = state.internal, s = d.scheme;
  if (!d) return;
  const rd = internalRowData(sid);
  const marks = (rd.marks || []).filter((m) => !s.tests.some((t) => normExamKey(t.label) === normExamKey(m.exam)) && !['discipline', 'assignment'].includes(normExamKey(m.exam)));
  for (const t of s.tests) {
    const el = $(`#inList input[data-test="${CSS.escape(t.label)}"][data-sid="${sid}"]`);
    if (!el) continue;
    const v = el.value.trim();
    if (v !== '') marks.push({ exam: t.label, score: Number(v), max: t.max, status: 'scored' });
  }
  const de = $(`#inList input[data-disc="${sid}"]`), dv = de ? de.value.trim() : '';
  if (dv !== '') marks.push({ exam: 'Discipline', score: Number(dv), max: s.disciplineWeight, status: 'scored' });
  if (s.assignmentMode === 'manual') { const ae = $(`#inList input[data-asgn="${sid}"]`), av = ae ? ae.value.trim() : ''; if (av !== '') marks.push({ exam: 'Assignment', score: Number(av), max: s.assignmentWeight, status: 'scored' }); }
  const comp = computeInternal(s, { ...rd, marks });
  const el = $(`#inList [data-total="${sid}"]`);
  if (el) { el.textContent = fmtMark(comp.total); el.title = `tests ${fmtMark(comp.testMarks)} (${comp.usedTests.join(' + ') || '—'}) + att ${fmtMark(comp.attMarks)} + disc ${fmtMark(comp.discMarks)} + asgn ${fmtMark(comp.asgnMarks)}`; }
}
async function saveInternalComponents() {
  const d = state.internal, s = d.scheme;
  if (!d || !d.students.length) return toast('Pehle sheet load karo.', 'error');
  const byTest = {}, disc = [], asgn = [];
  $('#inList').querySelectorAll('input[data-sid]').forEach((el) => {
    const v = el.value.trim(); if (v === '') return;
    const score = Number(v), sid = el.dataset.sid;
    if (el.dataset.test != null) (byTest[el.dataset.test] = byTest[el.dataset.test] || []).push({ studentId: sid, score, status: 'scored' });
    else if (el.dataset.asgn != null) asgn.push({ studentId: sid, score, status: 'scored' });
    else if (el.dataset.disc != null) disc.push({ studentId: sid, score, status: 'scored' });
  });
  const jobs = [];
  for (const t of s.tests) { const ents = byTest[t.label] || []; if (ents.length) jobs.push(api('/api/marks/bulk', { method: 'POST', body: JSON.stringify({ subject: d.subject, exam: t.label, max: t.max, entries: ents }) })); }
  if (disc.length) jobs.push(api('/api/marks/bulk', { method: 'POST', body: JSON.stringify({ subject: d.subject, exam: 'Discipline', max: s.disciplineWeight, entries: disc }) }));
  if (s.assignmentMode === 'manual' && asgn.length) jobs.push(api('/api/marks/bulk', { method: 'POST', body: JSON.stringify({ subject: d.subject, exam: 'Assignment', max: s.assignmentWeight, entries: asgn }) }));
  if (!jobs.length) return toast('Kuch bhi bhara nahi — pehle marks daalo.', 'error');
  await Promise.all(jobs);
  toast(`✅ ${jobs.length} component group save ho gaye — ab 📤 Publish Internal daba do.`);
  await loadInternalSheet();
}
async function publishInternal() {
  const d = state.internal, s = d.scheme;
  if (!d || !d.students.length) return toast('Pehle sheet load karo.', 'error');
  const entries = d.students.map((st) => {
    itestRecalc(st.id);
    const el = $(`#inList [data-total="${st.id}"]`);
    return { studentId: st.id, score: Number((el.textContent || '0').trim()) || 0 };
  });
  if (!confirm(`Publish ${d.subject} internal (/${s.total}) for ${entries.length} students?\nYe SPR, student panel aur parent panel me "Internal" exam ke roop me dikhega.`)) return;
  const r = await api('/api/internal/publish', { method: 'POST', body: JSON.stringify({ subject: d.subject, total: s.total, entries }) });
  toast(r.message);
  await loadInternalSheet();
}
function internalCSV() {
  const d = state.internal, s = d.scheme;
  if (!d) return toast('Pehle sheet load karo.', 'error');
  const heads = ['S.No', 'Roll', 'Name', "Father's Name", ...s.tests.map((t) => `${t.label} (/${t.max})`), 'Att%', `Assignment (/${s.assignmentWeight})`, `Discipline (/${s.disciplineWeight})`, `Internal (/${s.total})`];
  const tv = (rd, label) => { const m = findMark(rd.marks, label); return m && m.status === 'scored' ? m.score : ''; };
  const rows = d.students.map((st, i) => {
    const rd = internalRowData(st.id);
    const comp = computeInternal(s, rd);
    return [i + 1, st.rollNo, st.name, st.fatherName || '', ...s.tests.map((t) => tv(rd, t.label)), comp.attPct + '%', s.assignmentMode === 'auto' ? `${rd.asgnDone}/${rd.asgnTotal}` : tv(rd, 'Assignment'), tv(rd, 'Discipline'), fmtMark(comp.total)];
  });
  downloadCSVLocal(heads, rows, `internal-${d.subject.replace(/[^a-z0-9]+/gi, '-')}-${todayISO()}.csv`);
}
/* ---- admin: internal scheme setup ---- */
async function loadInternalSetup() {
  const { scheme } = await api('/api/internal/scheme');
  state.ischeme = JSON.parse(JSON.stringify(scheme));
  renderSchemeEditors();
}
function renderSchemeEditors() {
  const s = state.ischeme;
  $('#isTotal').value = s.total;
  $('#isWTest').value = s.testWeight; $('#isWAtt').value = s.attendanceWeight; $('#isWDisc').value = s.disciplineWeight; $('#isWAsgn').value = s.assignmentWeight;
  $('#isBest').value = s.bestCount; $('#isRank').value = s.rankBy;
  $('#isAttMode').value = s.attendanceMode; $('#isAsgnMode').value = s.assignmentMode;
  $('#isTests').innerHTML = s.tests.map((t, i) => `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
      <input class="input" style="flex:1;min-width:120px;max-width:220px;" value="${esc(t.label)}" data-ti="${i}" data-tf="label" placeholder="ST-1" />
      <input class="input" type="number" min="1" style="max-width:90px;" value="${t.max}" data-ti="${i}" data-tf="max" title="max marks" />
      <button class="btn btn-danger btn-sm" data-tdel="${i}" ${s.tests.length <= 1 ? 'disabled' : ''}>✕</button></div>`).join('');
  $('#isTests').querySelectorAll('[data-ti]').forEach((el) => el.addEventListener('input', () => {
    const i = Number(el.dataset.ti);
    if (el.dataset.tf === 'label') state.ischeme.tests[i].label = el.value;
    else state.ischeme.tests[i].max = Number(el.value) || 1;
  }));
  $('#isTests').querySelectorAll('[data-tdel]').forEach((b) => b.addEventListener('click', () => {
    state.ischeme.tests.splice(Number(b.dataset.tdel), 1);
    if (state.ischeme.bestCount > state.ischeme.tests.length) state.ischeme.bestCount = state.ischeme.tests.length;
    renderSchemeEditors();
  }));
  $('#isSlabs').innerHTML = s.attendanceSlabs.map((x, i) => `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;align-items:center;">
      <span class="muted small" style="min-width:96px;">att ≥ <strong>${x.min}%</strong></span>
      <input class="input" type="number" min="0" max="100" style="max-width:90px;" value="${x.min}" data-si="${i}" data-sf="min" title="min %" />
      <input class="input" type="number" min="0" step="0.5" style="max-width:90px;" value="${x.marks}" data-si="${i}" data-sf="marks" title="marks" />
      <button class="btn btn-danger btn-sm" data-sdel="${i}">✕</button></div>`).join('');
  $('#isSlabs').querySelectorAll('[data-si]').forEach((el) => el.addEventListener('input', () => {
    const i = Number(el.dataset.si);
    if (el.dataset.sf === 'min') state.ischeme.attendanceSlabs[i].min = Number(el.value) || 0;
    else state.ischeme.attendanceSlabs[i].marks = Number(el.value) || 0;
  }));
  $('#isSlabs').querySelectorAll('[data-sdel]').forEach((b) => b.addEventListener('click', () => {
    state.ischeme.attendanceSlabs.splice(Number(b.dataset.sdel), 1);
    renderSchemeEditors();
  }));
  schemeSumHint();
}
function schemeSumHint() {
  const tot = Number(($('#isTotal') || {}).value) || 0;
  const sum = ['isWTest', 'isWAtt', 'isWDisc', 'isWAsgn'].reduce((a, id) => a + (Number(($(`#${id}`) || {}).value) || 0), 0);
  const el = $('#isSum');
  if (el) el.innerHTML = sum === tot ? `<span class="pill pill-good">✓ ${sum} / ${tot}</span>` : `<span class="pill pill-bad">✗ ${sum} ≠ ${tot} — weights ka sum = total hona chahiye</span>`;
}
async function saveInternalSetup() {
  const s = state.ischeme;
  s.total = Number($('#isTotal').value) || 25;
  s.testWeight = Number($('#isWTest').value) || 0;
  s.attendanceWeight = Number($('#isWAtt').value) || 0;
  s.disciplineWeight = Number($('#isWDisc').value) || 0;
  s.assignmentWeight = Number($('#isWAsgn').value) || 0;
  s.bestCount = Number($('#isBest').value) || 2;
  s.rankBy = $('#isRank').value;
  s.attendanceMode = $('#isAttMode').value;
  s.assignmentMode = $('#isAsgnMode').value;
  s.tests = (s.tests || []).filter((t) => String(t.label || '').trim()).map((t) => ({ label: String(t.label).trim(), max: Math.max(1, Number(t.max) || 1) }));
  if (!s.tests.length) return toast('Kam se kam ek exam column chahiye.', 'error');
  s.bestCount = Math.min(Math.max(1, s.bestCount), s.tests.length);
  const r = await api('/api/admin/internal-scheme', { method: 'PUT', body: JSON.stringify(s) });
  toast(r.message);
  state.ischeme = JSON.parse(JSON.stringify(r.scheme));
  renderSchemeEditors();
}
/* ---- teacher/admin: custom report builder ---- */
async function loadRbData() {
  const qs = `program=${encodeURIComponent($('#rbProgram').value)}&branch=${encodeURIComponent($('#rbBranch').value)}&semester=${$('#rbSem').value}&section=${encodeURIComponent($('#rbSec').value)}`;
  const d = await api(`/api/reports/class-data?${qs}`);
  if (!d.students.length) { $('#rbBuilder').hidden = true; $('#rbPreview').hidden = true; return toast('Is class me students nahi mile.', 'error'); }
  rememberClass($('#rbProgram').value, $('#rbBranch').value, $('#rbSem').value, $('#rbSec').value);
  /* v118: extra import columns ka union — report builder me "Extra" group ban ke dikhega (print + CSV me aayenge) */
  const extraKeys = new Set();
  for (const st of d.students) { let ex = {}; try { ex = JSON.parse(st.extra || '{}'); } catch {} Object.keys(ex).forEach((k) => { if (String(ex[k] ?? '').trim() !== '') extraKeys.add(k); }); }
  state.rb = { data: d, cols: new Set(['rollNo', 'name', 'fatherName']), extraKeys: [...extraKeys].sort() };
  $('#rbNote').textContent = `${d.students.length} students · ${d.subjects.length} subjects with marks · threshold ${d.threshold}%`;
  renderRbCols();
  $('#rbBuilder').hidden = false;
  renderRbTable();
}
function rbColDefs() {
  const d = state.rb.data, s = d.scheme;
  const defs = [
    { key: 'rollNo', label: 'Roll No', group: 'Basic' },
    { key: 'name', label: 'Name', group: 'Basic' },
    { key: 'fatherName', label: "Father's Name", group: 'Basic' },
    { key: 'motherName', label: "Mother's Name", group: 'Basic' },
    { key: 'parentPhone', label: 'Parent Phone', group: 'Basic' },
    { key: 'section', label: 'Section', group: 'Basic' },
    { key: 'attOverall', label: 'Overall Att%', group: 'Attendance' },
  ];
  const subjects = [...new Set([...(d.subjects || []), ...Object.values(d.att).flatMap((a) => Object.keys(a.subjects || {}))])].sort();
  for (const sub of subjects) {
    defs.push({ key: `att>>${sub}`, label: `${sub} · Att%`, group: sub });
    defs.push({ key: `int>>${sub}`, label: `${sub} · Internal /${s.total}`, group: sub });
    const exams = [...new Set(d.marks.filter((m) => m.subject === sub).map((m) => m.exam))].sort();
    for (const ex of exams) defs.push({ key: `exam>>${sub}>>${ex}`, label: `${sub} · ${ex}`, group: sub });
    defs.push({ key: `asgn>>${sub}`, label: `${sub} · Asgn done`, group: sub });
  }
  /* v118: Excel import ke extra columns — unka original header naam hi label */
  for (const k of state.rb.extraKeys || []) defs.push({ key: `extra>>${k}`, label: k, group: 'Extra (Import)' });
  return defs;
}
function renderRbCols() {
  const groups = [];
  for (const df of rbColDefs()) { let g = groups.find((x) => x.name === df.group); if (!g) groups.push(g = { name: df.group, items: [] }); g.items.push(df); }
  $('#rbCols').innerHTML = groups.map((g) => `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;width:100%;">
      <strong class="muted small" style="min-width:120px;">${esc(g.name)}:</strong>
      ${g.items.map((df) => `<button class="btn btn-sm ${state.rb.cols.has(df.key) ? 'btn-primary' : 'btn-ghost'}" data-col="${esc(df.key)}">${esc(df.label)}</button>`).join('')}</div>`).join('');
  $('#rbCols').querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.col;
    if (state.rb.cols.has(k)) state.rb.cols.delete(k); else state.rb.cols.add(k);
    b.classList.toggle('btn-primary'); b.classList.toggle('btn-ghost');
    renderRbTable();
  }));
}
function rbRowData(st, sub) {
  const d = state.rb.data;
  const marks = d.marks.filter((m) => m.student_id === st.id && m.subject === sub).map((m) => ({ exam: m.exam, score: m.score, max: m.max, status: m.status }));
  const a = d.att[st.id] || { total: 0, attended: 0, subjects: {} };
  const sb = (a.subjects || {})[sub] || { total: 0, attended: 0 };
  const asg = ((d.asgn || {})[st.id] || {})[sub] || { done: 0, total: 0 };
  return { marks, attPct: sb.total ? Math.round((sb.attended / sb.total) * 100) : 0, asgnDone: asg.done, asgnTotal: asg.total };
}
function rbCell(st, key) {
  const d = state.rb.data;
  if (key === 'rollNo') return String(st.rollNo || '');
  if (key === 'name') return String(st.name || '');
  if (key === 'fatherName') return String(st.fatherName || '—');
  if (key === 'motherName') return String(st.motherName || '—');
  if (key === 'parentPhone') return String(st.parentPhone || '');
  if (key === 'section') return String(st.section || '');
  if (key === 'attOverall') { const a = d.att[st.id]; return a && a.total ? `${Math.round((a.attended / a.total) * 100)}%` : '—'; }
  if (key.startsWith('extra>>')) { let ex = {}; try { ex = JSON.parse(st.extra || '{}'); } catch {} const v = ex[key.slice(8)]; return (v === undefined || v === '' ? '—' : String(v)); }
  const parts = key.split('>>');
  if (parts[0] === 'att') { const rd = rbRowData(st, parts[1]); return rd.attPct ? `${rd.attPct}%` : '—'; }
  if (parts[0] === 'int') { const rd = rbRowData(st, parts[1]); return fmtMark(computeInternal(d.scheme, rd).total); }
  if (parts[0] === 'asgn') { const rd = rbRowData(st, parts[1]); return rd.asgnTotal ? `${rd.asgnDone}/${rd.asgnTotal}` : '—'; }
  if (parts[0] === 'exam') { const sub = parts[1], ex = parts.slice(2).join('>>'); const m = d.marks.find((x) => x.student_id === st.id && x.subject === sub && normExamKey(x.exam) === normExamKey(ex)); if (!m) return '—'; return m.status === 'scored' ? (Number.isFinite(Number(m.score)) ? fmtMark(m.score) : '—') : String(m.status || '').toUpperCase(); }
  return '';
}
function rbRows() {
  const d = state.rb.data;
  let rows = [...d.students];
  const f = $('#rbFilter') ? $('#rbFilter').value : 'all';
  const th = f === 'custom' ? Number($('#rbCustom').value) || 0 : d.threshold;
  const pctOf = (st) => { const a = d.att[st.id]; return a && a.total ? Math.round((a.attended / a.total) * 100) : 0; };
  if (f !== 'all') rows = rows.filter((st) => pctOf(st) < th);
  const sortV = $('#rbSort') ? $('#rbSort').value : 'name';
  const intSubs = [...state.rb.cols].filter((k) => k.startsWith('int>>')).map((k) => k.slice(4));
  const intSum = (st) => (intSubs.length ? intSubs : d.subjects).reduce((a, sub) => a + computeInternal(d.scheme, rbRowData(st, sub)).total, 0);
  if (sortV === 'roll') rows.sort((x, y) => String(x.rollNo || '').localeCompare(String(y.rollNo || '')));
  else if (sortV === 'attlow') rows.sort((x, y) => pctOf(x) - pctOf(y));
  else if (sortV === 'inthigh') rows.sort((x, y) => intSum(y) - intSum(x));
  else rows.sort((x, y) => String(x.name || '').localeCompare(String(y.name || '')));
  return rows;
}
function renderRbTable() {
  const rb = state.rb;
  if (!rb || !rb.data) return;
  const defs = rbColDefs().filter((df) => rb.cols.has(df.key));
  if (!defs.length) { $('#rbPreview').hidden = true; return; }
  $('#rbPreview').hidden = false;
  const rows = rbRows();
  const f = $('#rbFilter') ? $('#rbFilter').value : 'all';
  const th = f === 'custom' ? Number($('#rbCustom').value) || 0 : rb.data.threshold;
  $('#rbPrevTitle').textContent = ($('#rbTitle').value || 'Student Report').trim();
  $('#rbPrevMeta').textContent = `${$('#rbProgram').value} ${$('#rbBranch').value} · Sem ${$('#rbSem').value}${$('#rbSec').value ? ` · Sec ${$('#rbSec').value}` : ''} · AY ${state.settings.academicYear || ''} · ${rows.length} students`;
  $('#rbHead').innerHTML = `<tr><th>S.No</th>${defs.map((df) => `<th>${esc(df.label)}</th>`).join('')}</tr>`;
  $('#rbBody').innerHTML = rows.map((st, i) => `<tr><td class="muted small">${i + 1}</td>${defs.map((df) => `<td>${esc(rbCell(st, df.key))}</td>`).join('')}</tr>`).join('');
  $('#rbFoot').textContent = f === 'all' ? `Generated ${new Date().toLocaleString()} · GLBIM Attendance System` : `Filter: attendance < ${th}% · Generated ${new Date().toLocaleString()} · GLBIM Attendance System`;
}
function rbPresetSt() {
  const d = state.rb.data;
  const cols = new Set(['rollNo', 'name', 'fatherName']);
  for (const sub of d.subjects) {
    for (const t of d.scheme.tests) if (d.marks.some((m) => m.subject === sub && normExamKey(m.exam) === normExamKey(t.label))) cols.add(`exam>>${sub}>>${t.label}`);
    if (d.subjects.includes(sub)) cols.add(`int>>${sub}`);
  }
  state.rb.cols = cols;
  $('#rbTitle').value = 'Sessional Marks Sheet';
  $('#rbFilter').value = 'all'; $('#rbCustomWrap').style.display = 'none';
  $('#rbSort').value = 'name';
  renderRbCols(); renderRbTable();
}
function rbPresetDeb() {
  state.rb.cols = new Set(['rollNo', 'name', 'fatherName', 'parentPhone', 'attOverall']);
  $('#rbTitle').value = 'Attendance Shortfall (Debarred) List';
  $('#rbFilter').value = 'th'; $('#rbCustomWrap').style.display = 'none';
  $('#rbSort').value = 'attlow';
  renderRbCols(); renderRbTable();
}
function rbPresetAll() {
  state.rb.cols = new Set(rbColDefs().map((df) => df.key));
  $('#rbFilter').value = 'all'; $('#rbCustomWrap').style.display = 'none';
  $('#rbSort').value = 'name';
  renderRbCols(); renderRbTable();
}
function rbCSV() {
  const rb = state.rb;
  if (!rb || !rb.data) return toast('Pehle Load karo.', 'error');
  const defs = rbColDefs().filter((df) => rb.cols.has(df.key));
  if (!defs.length) return toast('Koi column select nahi hai.', 'error');
  const rows = rbRows().map((st, i) => [i + 1, ...defs.map((df) => rbCell(st, df.key))]);
  downloadCSVLocal(['S.No', ...defs.map((df) => df.label)], rows, `report-${todayISO()}.csv`);
}

/* ================= student: selfmark + face ================= */
function stopSMStream() { if (state.smStream) { state.smStream.getTracks().forEach((t2) => t2.stop()); state.smStream = null; } }
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
async function ensureFaceLib() {
  if (window.faceapi) return;
  if (!state.faceLibLoading) {
    state.faceLibLoading = (async () => {
      await loadScript('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js');
      const M = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
      await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(M), faceapi.nets.faceLandmark68Net.loadFromUri(M), faceapi.nets.faceRecognitionNet.loadFromUri(M)]);
    })().catch((e) => { state.faceLibLoading = null; throw e; });
  }
  await state.faceLibLoading;
}
async function captureDescriptor(statusEl) {
  if (!state.smStream) {
    const v = $('#smVideo'); v.hidden = false;
    state.smStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode:'user' } });
    v.srcObject = state.smStream;
    await new Promise((r) => setTimeout(r, 800));
  }
  statusEl.textContent = '🧠 Face scan ho raha hai… camera dekho.';
  await ensureFaceLib();
  const det = await faceapi.detectSingleFace($('#smVideo'), new faceapi.TinyFaceDetectorOptions({ inputSize: 224 })).withFaceLandmarks().withFaceDescriptor();
  if (!det) throw new Error('Face detect nahi hua — light me camera dekho.');
  return [...det.descriptor];
}
async function registerFace() {
  const st = $('#faceStatus');
  try {
    const descriptor = await captureDescriptor(st);
    const r = await api('/api/me/face', { method:'POST', body: JSON.stringify({ descriptor }) });
    state.user.hasFace = true;
    st.textContent = '🧠 Face registered ✓ — ab verification active hai.';
    toast(r.message);
  } catch (e) {
    st.textContent = e.message.includes('Failed to load') || e.message.includes('face-api') ? '⚠️ Face library load nahi hui (internet?) — selfie-only mode.' : e.message;
    toast(st.textContent, 'error');
  }
}
function captureSelfie() {
  const v = $('#smVideo'), c = document.createElement('canvas');
  c.width = 320; c.height = 240;
  c.getContext('2d').drawImage(v, 0, 0, 320, 240);
  return c.toDataURL('image/jpeg', 0.7);
}
async function doSelfMark() {
  const session = $('#smSessionInput').value.trim();
  const code = $('#smCodeInput').value.trim();
  if (!session) return toast('Session ID daalo (QR scan karo ya teacher se lo).', 'error');
  if (!/^\d{6}$/.test(code)) return toast('6-digit rotating code daalo.', 'error');
  const statusEl = $('#smStatus');
  statusEl.textContent = '📍 Location…';
  let lat, lng;
  if (navigator.geolocation) {
    try { const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 })); lat = pos.coords.latitude; lng = pos.coords.longitude; } catch {}
  }
  let selfie, face;
  try {
    if (state.user.hasFace) { face = await captureDescriptor(statusEl); selfie = captureSelfie(); }
    else if ($('#smSelfie').checked && state.smStream) { selfie = captureSelfie(); }
  } catch (e) { statusEl.textContent = e.message; return toast(e.message, 'error'); }
  statusEl.textContent = '⏳ Marking…';
  try {
    const r = await api('/api/selfmark/mark', { method:'POST', body: JSON.stringify({ session, code, lat, lng, selfie, face, device: DEVICE_ID }) });
    confetti();
    statusEl.innerHTML = `<strong style="color:var(--green)">${esc(r.message)}</strong>`;
    toast(r.message);
    stopSMStream(); $('#smVideo').hidden = true; $('#smSelfie').checked = false;
  } catch (e) { statusEl.innerHTML = `<strong style="color:var(--red)">${esc(e.message)}</strong>`; toast(e.message, 'error'); }
}

/* ================= student: dashboard ================= */
function dayMap(logs) {
  const m = new Map();
  for (const l of logs) { const d = m.get(l.date) || { a: 0, t: 0 }; d.t++; if (l.status !== 'absent') d.a++; m.set(l.date, d); }
  return m;
}
function calcStreak(logs) {
  const days = [...dayMap(logs).entries()].sort((a, b) => b[0].localeCompare(a[0]));
  let s = 0;
  for (const [, d] of days) { if (d.a === d.t) s++; else break; }
  return s;
}
function calcBadges(stats) {
  const b = [];
  if (stats.percentage === 100 && stats.total >= 5) b.push(['💯', 'Century Club']);
  const st = calcStreak(stats.logs);
  if (st >= 3) b.push(['🔥', `${st}-day Streak`]);
  const last30 = [...dayMap(stats.logs).entries()].filter(([d]) => (new Date() - new Date(d)) / 86400000 <= 30);
  if (last30.length >= 5 && last30.every(([, v]) => v.a === v.t)) b.push(['🌟', 'Perfect Month']);
  if (stats.total >= 20) b.push(['📚', 'Dedicated 20+']);
  return b;
}
function detectPatterns(stats) {
  const out = [];
  const wd = {}, sj = {};
  for (const l of stats.logs) {
    const day = DAYS_SHORT[new Date(l.date + 'T00:00:00').getDay()];
    (wd[day] = wd[day] || { a: 0, t: 0 }); wd[day].t++; if (l.status === 'absent') wd[day].a++;
    (sj[l.subject] = sj[l.subject] || { a: 0, t: 0 }); sj[l.subject].t++; if (l.status === 'absent') sj[l.subject].a++;
  }
  const worstDay = Object.entries(wd).filter(([, v]) => v.a >= 2).sort((x, y) => y[1].a / y[1].t - x[1].a / x[1].t)[0];
  if (worstDay) out.push(`📅 <strong>${worstDay[0]}s</strong> me sabse zyada absent (${worstDay[1].a}/${worstDay[1].t}).`);
  const worstSub = Object.entries(sj).filter(([, v]) => v.a >= 2).sort((x, y) => y[1].a / y[1].t - x[1].a / x[1].t)[0];
  if (worstSub) out.push(`📚 <strong>${esc(worstSub[0])}</strong> me attendance gir rahi hai.`);
  const rr = recentRate(stats);
  const th = stats.threshold || state.settings.threshold;
  if (rr !== null && rr < th / 100 && stats.total >= 5)
    out.push(`🔮 <strong style="color:var(--red)">Risk:</strong> 10 class baad ~${Math.round(((stats.attended + rr * 10) / (stats.total + 10)) * 100)}% ho jayegi (${th}% se neeche!).`);
  else if (rr !== null && rr >= 0.9) out.push('🔮 Recent trend excellent! 🚀');
  return out.length ? out.map((o) => `<p style="margin-bottom:8px;">${o}</p>`).join('') : '<p>Koi pattern nahi — regular ho. 👍</p>';
}
async function loadStudentAll() {
  const stats = await api('/api/me/attendance');
  const th = stats.threshold || state.settings.threshold;
  state.settings.threshold = th;
  requestAnimationFrame(() => { $('#ringFg').style.strokeDashoffset = 100 - stats.percentage; $('#ringFg').classList.add(pctClass(stats.percentage)); });
  $('#ringPct').textContent = stats.percentage + '%';
  $('#statPresent').textContent = stats.present; $('#statLate').textContent = stats.late;
  $('#statAbsent').textContent = stats.absent; $('#statTotal').textContent = stats.total;
  $('#eligPill').innerHTML = stats.total === 0 ? '' :
    `<span class="pill ${stats.percentage >= th ? 'pill-good' : 'pill-bad'}" style="margin-bottom:8px;">${stats.percentage >= th ? '🎓 Exam Eligible ✓' : `⛔ NOT Eligible (${th}% chahiye)`}</span>`;
  const msg = $('#ringMsg');
  if (!stats.total) msg.textContent = 'No data yet.';
  else if (stats.percentage >= th) msg.textContent = `Above ${th}%! 🎉`;
  else { const need = Math.max(0, Math.ceil((th * stats.total - 100 * stats.attended) / (100 - th))); msg.textContent = `Next ${need} classes attend karo — recover hoge.`; }
  const st = calcStreak(stats.logs);
  $('#streakLine').textContent = st > 0 ? `🔥 ${st}-day streak!` : '';
  if (window.Chart) {
    _charts.push(new Chart($('#pieChart'), { type:'doughnut',
      data: { labels: ['Present','Late','Absent'], datasets: [{ data: [stats.present, stats.late, stats.absent], backgroundColor: ['#1f9d6d','#e9a23b','#e64c4c'], borderWidth: 0 }] },
      options: { plugins: { legend: { position:'bottom', labels: { color:'#8e97b3', font: { size: 11 } } } }, cutout: '65%' } }));
    const days = [...dayMap(stats.logs).entries()].sort((a, b) => a[0].localeCompare(b[0]));
    let a = 0, t2 = 0;
    const pts = days.map(([d, v]) => { a += v.a; t2 += v.t; return { d, p: Math.round((a / t2) * 100) }; });
    _charts.push(new Chart($('#trendChart'), { type:'line',
      data: { labels: pts.map((p) => p.d.slice(5)), datasets: [{ data: pts.map((p) => p.p), borderColor: '#24387f', backgroundColor: 'rgba(36,56,127,.12)', fill: true, tension: .35, pointRadius: 3 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } } }));
  }
  const badges = calcBadges(stats);
  $('#badgeList').innerHTML = badges.length ? badges.map((b) => `<span class="badge-chip">${b[0]} ${esc(b[1])}</span>`).join('') : '<span class="muted small">None yet 💯🔥🌟</span>';
  $('#patternBox').innerHTML = detectPatterns(stats);
  $('#subjectList').innerHTML = stats.subjects.length ? stats.subjects.map((s) => {
    const attended = s.present + s.late;
    return `<div class="subject-item">
      <div class="subject-head"><strong>${esc(s.subject)}</strong><span class="pill pill-${pctClass(s.percentage)}">${s.percentage}%</span></div>
      <div class="bar"><div class="bar-fill ${pctClass(s.percentage)}" style="width:${s.percentage}%"></div></div>
      <span class="muted small">${attended}/${s.total} attended${s.late ? ` (${s.late} late)` : ''}</span></div>`;
  }).join('') : '<p class="empty">No subjects yet.</p>';
  const dm = dayMap(stats.logs);
  let cells = '';
  for (let i = 69; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const v = dm.get(key);
    cells += `<i class="${!v ? '' : v.a === 0 ? 'a' : v.a < v.t ? 'b' : 'c'}" title="${key}"></i>`;
  }
  $('#heat').innerHTML = cells;
  try {
    const lb = await api('/api/leaderboard');
    const medal = (i) => ['🥇','🥈','🥉'][i] || `<span class="lb-rank">${i+1}</span>`;
    $('#lbList').innerHTML = lb.top.length ? lb.top.map((r, i) => `
      <div class="lb-row ${state.user.name === r.name ? 'me' : ''}">${medal(i)}
      <strong style="flex:1;">${esc(r.name)}</strong><span class="muted small">${esc(r.label)}</span>
      <span class="pill pill-${pctClass(r.pct)}">${r.pct}%</span></div>`).join('')
      + (lb.myRank > 5 ? `<p class="muted small center" style="margin-top:8px;">#${lb.myRank}/${lb.classSize} 💪</p>` : '')
      : '<p class="muted small">Empty.</p>';
  } catch {}
  try {
    /* v9.1 privacy: student ko scores nahi dikhte — sirf assignment counts + manually-entered results */
    const p = await api('/api/progress/mine');
    $('#attAssn').innerHTML = p.subjects.length ? p.subjects.map((s) => `
      <div class="tt-row" style="padding:6px 10px;"><strong style="flex:1;">${esc(s.subject)}</strong>
      <span class="pill ${s.total && s.done >= s.total ? 'pill-good' : 'pill-warn'}">${s.done}/${s.total} submitted</span></div>`).join('')
      : '<p class="muted small">Koi assignment nahi.</p>';
    $('#attResults').innerHTML = renderResults(p.results);
    $('#myMarks').innerHTML = '📋 Test/PUT scores teacher ki <strong>Progress Report</strong> me hote hain — student panel pe privacy ke liye nahi dikhte.';
  } catch {}
  const wi = $('#whatifBody');
  if (stats.total > 0) {
    wi.innerHTML = `<p class="muted small">Agle <strong id="wiN">5</strong> class aau to:</p>
      <div class="whatif-out" id="wiOut">—</div><input type="range" id="wiSlider" min="1" max="30" value="5" />`;
    const upd = () => {
      const n = Number($('#wiSlider').value);
      const np = Math.round(((stats.attended + n) / (stats.total + n)) * 100);
      $('#wiN').textContent = n;
      $('#wiOut').innerHTML = `<span class="pill pill-${pctClass(np)}" style="font-size:1rem;">${np}%</span> <span class="muted small">(abhi ${stats.percentage}%)</span>`;
    };
    $('#wiSlider').addEventListener('input', upd); upd();
  }
  const label = (s) => (s === 'present' ? 'Present' : s === 'late' ? 'Late' : 'Absent');
  const pill = (s) => (s === 'present' ? 'pill-good' : s === 'late' ? 'pill-warn' : 'pill-bad');
  $('#logBody').innerHTML = stats.logs.length ? stats.logs.slice(0, 25).map((l) => `
    <tr><td>${l.date}</td><td>${esc(l.subject)}</td>
    <td><span class="pill ${pill(l.status)}">${label(l.status)}</span></td>
    <td>${l.status === 'absent' ? `<button class="btn btn-ghost btn-sm" data-fix="${l.entryId}">⚠️ Fix</button>` : ''}</td></tr>`).join('')
    : '<tr><td colspan="4" class="empty">No records.</td></tr>';
  $('#logBody').querySelectorAll('[data-fix]').forEach((b) => b.addEventListener('click', safe(async () => {
    const reason = prompt('Reason (teacher se baat ki etc.):') || '';
    const r = await api('/api/corrections', { method:'POST', body: JSON.stringify({ entryId: Number(b.dataset.fix), requested: 'present', reason }) });
    toast(r.message);
  })));
}
async function loadMyLeaves() {
  const { items } = await api('/api/leaves');
  $('#myLeaves').innerHTML = items.length ? items.map((l) => `
    <div class="tt-row"><strong style="flex:1;">${esc(l.type)}</strong>
      <span class="muted small">${l.date}</span>
      <span class="pill ${l.status === 'approved' ? 'pill-good' : l.status === 'rejected' ? 'pill-bad' : 'pill-warn'}">${l.status}</span></div>`).join('')
    : '<p class="muted small">Koi applications nahi.</p>';
}
async function makeCertificate() {
  const st = await api('/api/me/attendance');
  const r = await api('/api/certificate', { method:'POST' });
  const logoHTML = $('#brandLogoSide').innerHTML || GL_SVG;
  $('#certHost').innerHTML = `
    <div class="cert-card" id="theCert">
      ${logoHTML}
      <h2>GL Bajaj Institute of Technology & Management</h2>
      <p class="muted small">Approved by AICTE · Affiliated to AKTU Lucknow</p><hr style="border:none;border-top:1px solid #ddd;margin:14px 0"/>
      <h3 style="font-family:Georgia;">Attendance Certificate</h3>
      <p>This certifies that <strong>${esc(state.user.name)}</strong> (${esc(state.user.rollNo || '—')}),<br/>
      ${esc(classLabel(state.user))} · Semester ${state.user.semester ?? '—'}</p>
      <p style="font-size:2rem;font-weight:800;color:#24387f;margin:8px 0;">${st.percentage}%</p>
      <p class="muted small">Certificate ID: <strong>${esc(r.id)}</strong> · Issued ${todayISO()}</p>
      <canvas id="certQR" style="margin-top:10px;"></canvas></div>`;
  $('#certVerifyLink').href = r.url;
  $('#certModal').hidden = false;
  if (window.QRCode) { try { await QRCode.toCanvas($('#certQR'), location.origin + r.url, { width: 80, margin: 0 }); } catch {} }
}

/* ================= parent ================= */
async function loadParentChild() {
  const { user: child, stats } = await api('/api/parent/child');
  const th = stats.threshold || state.settings.threshold;
  $('#pcName').textContent = child.name;
  $('#pcClass').textContent = `${classLabel(child)} · Sem ${child.semester ?? '—'}${child.section ? ' · ' + child.section : ''} · ${child.rollNo || ''}`;
  requestAnimationFrame(() => { $('#ringFg').style.strokeDashoffset = 100 - stats.percentage; $('#ringFg').classList.add(pctClass(stats.percentage)); });
  $('#ringPct').textContent = stats.percentage + '%';
  $('#statPresent').textContent = stats.present; $('#statLate').textContent = stats.late;
  $('#statAbsent').textContent = stats.absent; $('#statTotal').textContent = stats.total;
  $('#pcElig').innerHTML = `<span class="pill ${stats.percentage >= th ? 'pill-good' : 'pill-bad'}">${stats.percentage >= th ? '🎓 Exam Eligible ✓' : '⛔ NOT Eligible'}</span>`;
  $('#pcMsg').textContent = stats.total === 0 ? 'No data yet.' : stats.percentage >= th ? `Above ${th}% — badhiya! 🎉` : `${th}% se neeche hai — teacher se milein.`;
  $('#pcSubjects').innerHTML = stats.subjects.length ? stats.subjects.map((s) => `
    <div class="subject-item"><div class="subject-head"><strong>${esc(s.subject)}</strong>
    <span class="pill pill-${pctClass(s.percentage)}">${s.percentage}%</span></div>
    <div class="bar"><div class="bar-fill ${pctClass(s.percentage)}" style="width:${s.percentage}%"></div></div></div>`).join('') : '<p class="muted">No data.</p>';
  try {
    const a = await api('/api/assignments/child');
    $('#pcAssn').innerHTML = a.subjects.length ? a.subjects.map((s) => `
      <div class="tt-row" style="padding:6px 10px;"><strong style="flex:1;">${esc(s.subject)}</strong>
      <span class="pill ${s.total && s.done >= s.total ? 'pill-good' : 'pill-warn'}">${s.done}/${s.total} submitted</span></div>`).join('')
      : '<p class="muted small">No assignments yet.</p>';
  } catch {}
  const pill = (s) => (s === 'present' ? 'pill-good' : s === 'late' ? 'pill-warn' : 'pill-bad');
  const label = (s) => (s === 'present' ? 'Present' : s === 'late' ? 'Late' : 'Absent');
  $('#pcLog').innerHTML = stats.logs.length ? stats.logs.slice(0, 20).map((l) => `
    <tr><td>${l.date}</td><td>${esc(l.subject)}</td><td><span class="pill ${pill(l.status)}">${label(l.status)}</span></td></tr>`).join('')
    : '<tr><td colspan="3" class="empty">No records.</td></tr>';
  try {
    const { items } = await api('/api/leaves');
    $('#pcLeaves').innerHTML = items.length ? items.map((l) => `
      <div class="tt-row"><strong style="flex:1;">${esc(l.type)}</strong><span class="muted small">${l.date}</span>
      <span class="pill ${l.status === 'approved' ? 'pill-good' : l.status === 'rejected' ? 'pill-bad' : 'pill-warn'}">${l.status}</span></div>`).join('')
      : '<p class="muted small">No leaves applied.</p>';
  } catch {}
}

/* v111: parent portal loaders — har view ka apna clean loader */
async function loadChildMarks() {
  const host = $('#pmBody'); if (!host) return;
  const { items } = await api('/api/marks/child');
  if (!items.length) { $('#pmSum').textContent = 'Abhi koi marks entry nahi hui — teacher Marks Entry me daalega, wahi yahan live dikhega.'; host.innerHTML = ''; return; }
  const by = new Map();
  items.forEach((m) => { if (!by.has(m.subject)) by.set(m.subject, []); by.get(m.subject).push(m); });
  $('#pmSum').textContent = `${items.length} entries · ${by.size} subjects`;
  host.innerHTML = [...by.entries()].map(([sub, rows]) => `
    <div style="margin-bottom:16px;"><div class="card-head" style="padding:0 0 6px 0;"><h2>${esc(sub)}</h2><span class="badge-soft">${rows.length} ${rows.length === 1 ? 'exam' : 'exams'}</span></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Exam</th><th>Score</th><th>Max</th><th>%</th><th>Status</th></tr></thead>
      <tbody>${rows.map((m) => {
        const st = m.status || 'scored';
        const pct = m.max ? Math.round((m.score / m.max) * 100) : 0;
        return `<tr><td>${esc(m.exam)}</td><td><strong>${m.score}</strong></td><td>${m.max}</td>
        <td><span class="pill pill-${st === 'scored' ? pctClass(pct) : 'bad'}">${st === 'scored' ? pct + '%' : '—'}</span></td>
        <td><span class="pill ${st === 'scored' ? 'pill-good' : 'pill-bad'}">${st === 'absent' ? 'ABSENT' : st === 'debarred' ? 'DEBARRED' : 'Scored'}</span></td></tr>`;
      }).join('')}</tbody></table></div></div>`).join('');
}
async function loadChildAssn() {
  const host = $('#paBody'); if (!host) return;
  const d = await api('/api/assignments/child');
  const done = d.subjects.reduce((a, s) => a + s.done, 0), tot = d.subjects.reduce((a, s) => a + s.total, 0);
  $('#paSum').textContent = (d.items.length || d.subjects.length) ? `AY ${d.academicYear} · total ${done}/${tot} submitted` : 'Abhi koi assignment nahi aayi.';
  $('#paPending').innerHTML = d.pending.length ? `<strong class="small">⏳ Pending (${d.pending.length}):</strong>` +
    d.pending.slice(0, 8).map((p) => `<div class="tt-row" style="padding:6px 10px;flex-wrap:wrap;"><strong style="flex:1;">${esc(p.title)}</strong>
      ${p.kind === 'minor' ? '<span class="pill pill-warn">Minor</span>' : p.kind === 'major' ? '<span class="pill pill-bad">Major</span>' : ''}
      <span class="muted small">${esc(p.subject)}${p.dueDate ? ' · due ' + esc(p.dueDate) : ''}</span>
      ${(p.files || []).length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%;margin-top:4px;">${p.files.map(fileChipHtml).join('')}</div>` : ''}</div>`).join('') : '';
  host.innerHTML = d.subjects.length ? d.subjects.map((s) => `<tr><td>${esc(s.subject)}</td>
    <td><span class="pill ${s.total && s.done >= s.total ? 'pill-good' : 'pill-warn'}">${s.done}/${s.total}</span></td>
    <td style="min-width:120px;"><div class="bar"><div class="bar-fill ${s.total && s.done >= s.total ? 'good' : ''}" style="width:${s.total ? Math.round((s.done / s.total) * 100) : 0}%"></div></div></td></tr>`).join('')
    : '<tr><td colspan="3" class="empty">No assignments.</td></tr>';
}
async function loadChildLeaves() {
  const host = $('#plLeaves'); if (!host) return;
  const { items } = await api('/api/leaves');
  host.innerHTML = items.length ? items.map((l) => `
    <div class="tt-row"><strong style="flex:1;">${esc(l.type)}${l.reason ? ` <span class="muted small">· ${esc(l.reason)}</span>` : ''}</strong>
      <span class="muted small">${l.date}</span>
      <span class="pill ${l.status === 'approved' ? 'pill-good' : l.status === 'rejected' ? 'pill-bad' : 'pill-warn'}">${l.status}</span></div>`).join('')
    : '<p class="muted small">Koi leave application nahi.</p>';
}

/* ===== v112: class notes (student/parent/teacher) ===== */
function renderNotesHTML(items) {
  if (!items.length) return '<p class="muted">Abhi koi class note post nahi hua.</p>';
  return items.map((n) => `
    <div class="card dwr-card" style="margin-bottom:10px;"><div class="card-head">
      <h2>${esc(n.title)}</h2>
      <span class="muted small">${esc(n.subject)}${n.section ? ' · Sec ' + esc(n.section) : ''} · ${esc(n.teacherName || '')} · ${(n.createdAt || '').slice(0, 10)}</span></div>
      ${n.content ? `<div style="white-space:pre-wrap;line-height:1.6;">${esc(n.content)}</div>` : ''}
      ${(n.files || []).length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">${n.files.map(fileChipHtml).join('')}</div>` : ''}
      ${!(n.files || []).length && !n.content ? '<div class="muted small">(koi content nahi)</div>' : ''}
      ${n.canDelete ? '<div style="margin-top:8px;"><button class="btn btn-danger btn-sm" data-ndel="' + n.id + '">🗑 Delete</button></div>' : ''}</div>`).join('');
}
async function loadMyNotes() {
  const host = $('#snNotes'); if (!host) return;
  const { items } = await api('/api/notes');
  host.innerHTML = renderNotesHTML(items);
}
async function loadChildNotes() {
  const host = $('#pnNotes'); if (!host) return;
  const { items } = await api('/api/notes');
  host.innerHTML = renderNotesHTML(items);
}
async function loadNotesList() {
  const host = $('#ntList'); if (!host) return;
  const { items } = await api(`/api/notes?program=${encodeURIComponent($('#ntProgram').value)}&branch=${encodeURIComponent($('#ntBranch').value)}&semester=${$('#ntSem').value}&section=${encodeURIComponent($('#ntSec').value)}`);
  $('#ntSummary').textContent = items.length ? `${items.length} notes published (current AY)` : '';
  const mine = items.map((n) => ({ ...n, canDelete: state.user.role === 'admin' || n.teacherId === state.user.id }));
  host.innerHTML = renderNotesHTML(mine);
  host.querySelectorAll('[data-ndel]').forEach((b) => b.addEventListener('click', safe(async () => {
    if (!confirm('Delete note?')) return;
    const r = await api(`/api/notes/${b.dataset.ndel}`, { method: 'DELETE' }); toast(r.message); loadNotesList();
  })));
}
async function createNote() {
  const subject = $('#ntSubject').value.trim(), title = $('#ntTitle').value.trim(), content = $('#ntContent').value.trim();
  const fl = $('#ntFiles').files;
  if (!subject || !title) return toast('Subject + title daalo.', 'error');
  if (!content && !fl.length) return toast('Notes text likho YA kam se kam ek file attach karo — dono khaali nahi chalega.', 'error');
  let meta = [];
  if (fl.length) {
    $('#ntPublish').disabled = true;
    try { meta = await uploadFilesToServer(fl, '#ntUpStatus'); }
    catch (e) { $('#ntPublish').disabled = false; return toast(e.message || 'File upload fail.', 'error'); }
    $('#ntPublish').disabled = false;
  }
  const r = await api('/api/notes', { method: 'POST', body: JSON.stringify({
    program: $('#ntProgram').value, branch: $('#ntBranch').value, semester: $('#ntSem').value, section: $('#ntSec').value,
    subject, title, content, files: meta }) });
  toast(r.message); $('#ntTitle').value = ''; $('#ntContent').value = ''; $('#ntFiles').value = '';
  loadNotesList();
}

/* ===== v112: parent notifications inbox — absent alerts + SPR ===== */
function waLink(phone, text) {
  let p = String(phone || '').replace(/\D/g, '');
  if (p.length === 10) p = '91' + p;
  return p.length >= 11 ? `https://wa.me/${p}?text=${encodeURIComponent(text)}` : '';
}
async function loadPnotifs() {
  const host = $('#pnList'); if (!host) return;
  const { items, unread } = await api('/api/pnotifs');
  const badge = $('#pnUnread'); if (badge) badge.textContent = items.length ? `${unread} unread · ${items.length} total` : 'Koi notification nahi';
  host.innerHTML = items.length ? items.map((n) => `
    <div class="card dwr-card" style="margin-bottom:10px;${n.seen ? '' : 'border-left:4px solid #c0121f;'}">
      <div class="card-head"><h2>${n.kind === 'spr' ? '🎓' : n.kind === 'marks' ? '📝' : '📩'} ${esc(n.title)}</h2>
        <span class="muted small">${n.studentName ? esc(n.studentName) + ' · ' : ''}${(n.created_at || '').slice(0, 10)}${n.seen ? '' : ' · <strong>NEW</strong>'}</span></div>
      <div style="white-space:pre-wrap;line-height:1.55;background:var(--bg);padding:12px;border-radius:10px;">${esc(n.body)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
        ${waLink(n.guardianPhone, n.body) ? `<a class="btn btn-primary btn-sm" style="text-decoration:none;" href="${waLink(n.guardianPhone, n.body)}" target="_blank" rel="noopener">💬 WhatsApp pe bhejo</a>` : ''}
        <button class="btn btn-ghost btn-sm" data-pcopy="${n.id}">📋 Copy</button></div></div>`).join('')
    : '<p class="muted">Abhi koi notification nahi aayi. Jab bache absent honge ya exam result aayega, college ka message yahan dikhega.</p>';
  host.querySelectorAll('[data-pcopy]').forEach((b) => b.addEventListener('click', () => {
    const n = items.find((x) => String(x.id) === b.dataset.pcopy);
    navigator.clipboard.writeText(n.body).then(() => toast('Message copy ho gaya — WhatsApp me paste karo.'), () => toast('Copy fail — manually select karke copy karo.', 'error'));
  }));
}
async function loadAdminParents() {
  const host = $('#parentsBody'); if (!host) return;
  try {
    const { users } = await api('/api/users?role=parent');
    host.innerHTML = users.length ? users.map((u) => `
      <tr><td>${esc(u.name)}</td><td>${esc(u.username)}</td><td>${esc(u.wardName || '—')}${u.wardRoll ? ` <span class="muted small">(${esc(u.wardRoll)})</span>` : ''}</td>
      <td class="table-actions"><button class="btn btn-danger btn-sm" data-pdel="${u.id}">✕</button></td></tr>`).join('')
      : '<tr><td colspan="4" class="empty">Abhi koi parent nahi. Student import/entry me Parent Phone daalo — account auto ban jayega.</td></tr>';
    host.querySelectorAll('[data-pdel]').forEach((b) => b.addEventListener('click', () => removeUser(b.dataset.pdel)));
  } catch (e) { host.innerHTML = `<tr><td colspan="4" class="empty">${esc(e.message)}</td></tr>`; }
}

/* ================= command palette ================= */
let cmdSel = 0;
function cmdItems() {
  const nav = NAVS[state.user.role].map(([id, icon]) => ({ icon, label: `Go to ${navLabel(id)}`, run: () => go(id) }));
  const extra = [
    { icon: '🌐', label: 'Toggle Hindi / English', run: () => $('#langBtn').click() },
    { icon: '🌙', label: 'Toggle theme', run: () => setTheme(!document.body.classList.contains('dark')) },
    { icon: '🚪', label: 'Log out', run: () => $('#logoutBtn').click() },
  ];
  if (state.user.role === 'admin') extra.unshift(
    { icon: '📊', label: 'Export Excel (current range)', run: () => downloadFile('/api/reports/export' + rangeQ(), `attendance-${todayISO()}.csv`) },
    { icon: '💾', label: 'Download backup', run: () => downloadFile('/api/admin/backup', `glbajaj-backup-${todayISO()}.json`) },
    { icon: '🖨️', label: 'Print report', run: () => { go('reports'); setTimeout(() => window.print(), 400); } },
    { icon: '🎓', label: 'Year rollover wizard', run: () => go('archive') },
    { icon: '🗃️', label: 'Alumni archive search', run: () => go('archive') },
  );
  if (state.user.role === 'teacher') extra.unshift(
    { icon: '✏️', label: 'Mark today attendance', run: () => { go('mark'); setTimeout(() => safe(loadRoster)(), 250); } },
    { icon: '📝', label: 'Enter marks', run: () => go('marks') },
    { icon: '🎓', label: 'Open progress report (SPR)', run: () => go('progress') },
    { icon: '📚', label: 'Manage assignments', run: () => go('assn') },
  );
  if (state.user.role === 'student') extra.unshift(
    { icon: '📲', label: 'Self-mark attendance', run: () => go('selfmark') },
    { icon: '🧾', label: 'Get attendance certificate', run: () => safe(makeCertificate)() },
  );
  if (state.user.role === 'parent') extra.unshift(
    { icon: '📈', label: "Open child's marks report", run: () => go('childMarks') },
    { icon: '🗓️', label: "Open child's timetable", run: () => go('childTT') },
    { icon: '📚', label: "Open child's assignments", run: () => go('childAssn') },
  );
  return [...nav, ...extra];
}
function openCmd() { $('#cmdk').hidden = false; $('#cmdInput').value = ''; renderCmd(''); setTimeout(() => $('#cmdInput').focus(), 30); }
function renderCmd(q) {
  const items = cmdItems().filter((it) => it.label.toLowerCase().includes(q.toLowerCase()));
  cmdSel = 0;
  $('#cmdList').innerHTML = items.length ? items.map((it, i) => `<button class="cmd-item ${i === 0 ? 'sel' : ''}" data-i="${i}">${it.icon} ${esc(it.label)}</button>`).join('') : '<p class="muted small" style="padding:16px;">No match.</p>';
  $('#cmdList').querySelectorAll('.cmd-item').forEach((b) => b.addEventListener('click', () => { $('#cmdk').hidden = true; items[Number(b.dataset.i)].run(); }));
  return items;
}
 $('#cmdBtn').addEventListener('click', openCmd);
 $('#cmdInput').addEventListener('input', (e) => renderCmd(e.target.value));
 $('#cmdInput').addEventListener('keydown', (e) => {
  const items = cmdItems().filter((it) => it.label.toLowerCase().includes($('#cmdInput').value.toLowerCase()));
  const rows = $('#cmdList').querySelectorAll('.cmd-item');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    cmdSel = Math.max(0, Math.min(rows.length - 1, cmdSel + (e.key === 'ArrowDown' ? 1 : -1)));
    rows.forEach((r, i) => r.classList.toggle('sel', i === cmdSel));
  } else if (e.key === 'Enter' && rows[cmdSel]) { $('#cmdk').hidden = true; items[cmdSel].run(); }
  else if (e.key === 'Escape') $('#cmdk').hidden = true;
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); }
  if (e.key === 'Escape') { $('#cmdk').hidden = true; $('#pickModal').hidden = true; $('#idModal').hidden = true; $('#certModal').hidden = true; }
});
 $('#cmdk').addEventListener('click', (e) => { if (e.target.id === 'cmdk') $('#cmdk').hidden = true; });

/* ================= ID card ================= */
async function showIDCard(id) {
  const u = studentCache.find((x) => x.id === id); if (!u) return;
  const logoHTML = $('#brandLogoSide').innerHTML || GL_SVG;
  $('#idCardHost').innerHTML = `
    <div class="id-card" id="theIdCard">
      <div class="id-top">${logoHTML}<div><b>${esc(u.name)}</b><small>Student · ${esc(u.program)}</small></div></div>
      <div class="id-body"><dl>
        <dt>Roll No</dt><dd>${esc(u.rollNo || '—')}</dd>
        <dt>Branch</dt><dd style="font-size:.74rem;">${esc(u.branch)}</dd>
        <dt>Sem/Sec</dt><dd>${u.semester ?? '—'}${u.section ? ' / ' + esc(u.section) : ''}</dd>
        <dt>Portal</dt><dd style="font-size:.74rem;">@${esc(u.username)}</dd></dl>
        <canvas id="idQR"></canvas></div>
      <div class="id-foot">GLBIM · ${new Date().getFullYear()}</div></div>`;
  $('#idModal').hidden = false;
  if (window.QRCode) { try { await QRCode.toCanvas($('#idQR'), `GLBIM|${u.rollNo || u.id}|${u.name}`, { width: 92, margin: 0 }); } catch {} }
}
function printHTML(html) {
  const w = window.open('', '_blank', 'width=700,height=800');
  w.document.write(`<html><head><title>Print</title><style>body{display:grid;place-items:center;margin:0;padding:20px;font-family:Inter,Arial,sans-serif}</style></head><body>${html}</body></html>`);
  w.document.close(); setTimeout(() => w.print(), 400);
}
 $('#idPrint').addEventListener('click', () => printHTML($('#theIdCard').outerHTML));
 $('#idClose').addEventListener('click', () => { $('#idModal').hidden = true; });
 $('#idModal').addEventListener('click', (e) => { if (e.target.id === 'idModal') $('#idModal').hidden = true; });
 $('#certPrint').addEventListener('click', () => printHTML($('#theCert').outerHTML));
 $('#certClose').addEventListener('click', () => { $('#certModal').hidden = true; });
 $('#certModal').addEventListener('click', (e) => { if (e.target.id === 'certModal') $('#certModal').hidden = true; });

/* ================= PWA ================= */
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; $('#installBtn').hidden = false; });
 $('#installBtn').addEventListener('click', async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#installBtn').hidden = true; });

/* ================= bootstrap ================= */
 $('#logoutBtn').addEventListener('click', async () => {
  try { await api('/api/logout', { method:'POST' }); } catch {}
  stopSMStream(); clearSession(); location.href = '/';
});
 $('#keyBtn').addEventListener('click', safe(async () => {
  const opt = prompt('1️⃣ Password change\n2️⃣ 2FA ON/OFF\n3️⃣ Edit my name/email\n\nType 1, 2 or 3:');
  if (opt === '1') {
    const oldPw = prompt('Current password:'); if (oldPw === null) return;
    const newPw = prompt('New password (min 4):'); if (newPw === null) return;
    toast((await api('/api/me/password', { method:'POST', body: JSON.stringify({ oldPassword: oldPw, newPassword: newPw }) })).message);
  } else if (opt === '2') {
    const r = await api('/api/me/twofa', { method:'POST', body: JSON.stringify({ on: !state.user.twofa }) });
    state.user.twofa = r.twofa; toast(r.message, 'info');
  } else if (opt === '3') {
    const name = prompt('Your name:', state.user.name); if (name === null) return;
    const email = prompt('Your email:', state.user.email || ''); if (email === null) return;
    const r = await api('/api/me/profile', { method:'PATCH', body: JSON.stringify({ name, email }) });
    state.user = r.user; saveSession(state.token, state.user);
    $('#userName').textContent = r.user.name;
    $('#avatar').textContent = r.user.name.charAt(0).toUpperCase();
    toast(r.message);
  }
}));
 $('#pickClose').addEventListener('click', () => { $('#pickModal').hidden = true; });
bindLogin();

/* ================= v9.0: DWR functions ================= */
async function loadDwrMine() {
  const date = $('#dwrDate') ? ($('#dwrDate').value || todayISO()) : todayISO();
  const d = await api(`/api/dwr/mine?date=${encodeURIComponent(date)}`);
  const items = d.items || [];
  const filled = items.filter((x) => x.entry).length;
  $('#dwrSummary').textContent = items.length
    ? `${d.day} · AY ${d.academicYear} · ${filled}/${items.length} lectures filled`
    : `${d.day} — timetable me aaj tumhara koi lecture nahi hai.`;
  $('#dwrList').innerHTML = items.map((it, i) => {
    const e = it.entry || {};
    const present = e.present_count ?? it.autoPresent ?? '';
    const total = e.total_count ?? it.autoTotal ?? '';
    const cls = `${esc(it.program)}${it.branch && it.branch !== 'General' ? ' · ' + esc(it.branch) : ''} · Sem ${it.semester}${it.section ? ' · Sec ' + esc(it.section) : ''}`;
    return `<div class="card dwr-card">
      <div class="card-head"><h2>Period ${it.period} · ${esc(it.subject)}</h2>
        <span class="muted small">${cls}${it.autoPresent != null ? ' · ✅ attendance auto' : ''}${e.updated_at ? ' · saved' : ''}</span></div>
      <div class="filter-grid">
        <label>Present<input class="input" type="number" min="0" id="dwrP${i}" value="${esc(present)}" placeholder="present" /></label>
        <label>Total<input class="input" type="number" min="0" id="dwrT${i}" value="${esc(total)}" placeholder="total" /></label>
        <label style="grid-column:1/-1;">Kya padhaya<input class="input" id="dwrTaught${i}" value="${esc(e.taught || '')}" placeholder="Topics covered in this lecture…" /></label>
        <label>Assignment (optional)<input class="input" id="dwrAsn${i}" value="${esc(e.assignment_title || '')}" placeholder="Assignment title" /></label>
        <label>Submit by<input class="input" type="date" id="dwrDue${i}" value="${esc(e.assignment_due || '')}" /></label>
        <label style="grid-column:1/-1;">Remarks<input class="input" id="dwrRem${i}" value="${esc(e.remarks || '')}" placeholder="Note for principal (optional)" /></label>
      </div>
      <button class="btn btn-primary btn-sm" style="margin-top:10px;" id="dwrSave${i}">💾 Save Period ${it.period}</button>
    </div>`;
  }).join('');
  items.forEach((it, i) => {
    $('#dwrSave' + i).addEventListener('click', safe(async () => {
      await api('/api/dwr', { method: 'POST', body: JSON.stringify({
        date, period: it.period, program: it.program, branch: it.branch, semester: it.semester, section: it.section, subject: it.subject,
        taught: $('#dwrTaught' + i).value, presentCount: $('#dwrP' + i).value, totalCount: $('#dwrT' + i).value,
        assignmentTitle: $('#dwrAsn' + i).value, assignmentDue: $('#dwrDue' + i).value, remarks: $('#dwrRem' + i).value,
      }) });
      toast(`Period ${it.period} report saved ✅`);
      loadDwrMine();
    }));
  });
}
async function loadDwrPrincipal() {
  const date = $('#dwrpDate').value || todayISO();
  const d = await api(`/api/dwr/principal?date=${encodeURIComponent(date)}`);
  const rows = d.rows || [], classes = d.classes || [];
  const byClass = new Map();
  rows.forEach((r) => {
    const key = `${r.program}|${r.branch}|${r.semester}|${r.section}`;
    if (!byClass.has(key)) byClass.set(key, { label: `${r.program}${r.branch && r.branch !== 'General' ? ' · ' + r.branch : ''} · Sem ${r.semester}${r.section ? ' · Sec ' + r.section : ''}`, items: [] });
    byClass.get(key).items.push(r);
  });
  const dayMap = new Map(classes.map((c) => [`${c.program}|${c.branch}|${c.semester}|${c.section}`, c]));
  const sent = classes.filter((c) => c.status === 'sent').length;
  $('#dwrpSummary').textContent = `${date} · ${byClass.size} classes reported · ${sent} compiled${d.compileTime ? ` · auto-send after ${d.compileTime}` : ''}`;
  $('#dwrpBody').innerHTML = byClass.size ? [...byClass.entries()].map(([key, cls]) => {
    const day = dayMap.get(key);
    const pill = day ? (day.status === 'sent'
      ? '<span class="pill pill-soft">✅ Compiled</span>'
      : `<span class="pill pill-soft">⏳ ${day.filled}/${day.expected || '?'} filled</span>`) : '';
    return `<div class="card dwr-report"><div class="card-head"><h2>${esc(cls.label)} ${pill}</h2></div>
      <div class="table-wrap"><table>
        <thead><tr><th>P#</th><th>Subject</th><th>Teacher</th><th>Present/Total</th><th>Topics Taught</th><th>Assignment</th><th>Due</th><th>Remarks</th></tr></thead>
        <tbody>${cls.items.map((r) => `<tr><td><strong>${r.period}</strong></td><td>${esc(r.subject)}</td><td>${esc(r.teacherName || '—')}</td><td>${r.present_count ?? '—'} / ${r.total_count ?? '—'}</td><td>${esc(r.taught || '—')}</td><td>${esc(r.assignment_title || '—')}</td><td>${esc(r.assignment_due || '—')}</td><td>${esc(r.remarks || '')}</td></tr>`).join('')}</tbody>
      </table></div></div>`;
  }).join('') : '<div class="card"><p class="muted">Is date ke liye koi Daily Work Report nahi mila.</p></div>';
}

/* ================= SPR (entry-only) + Assignments + Archive ================= */
/* v16: marks entries jaisi enter hui waisi dikhti hain — koi calculation nahi */
function mkPill(m) {
  const cls = m.status === 'scored' ? 'pill-soft' : m.status === 'absent' ? 'pill-warn' : 'pill-bad';
  const val = m.status === 'scored' ? `${m.score}/${m.max}` : m.status.toUpperCase();
  return `<span class="pill ${cls}" title="${esc(m.exam)}">${esc(m.exam)}: ${val}</span>`;
}
function sprCell(x) {
  if (!x) return '—';
  const mk = (x.marks || []).length ? (x.marks || []).map(mkPill).join(' ') : '<span class="muted small">no entry</span>';
  return `${mk} <span class="muted small" title="assignments submitted">📚${x.asgnDone}/${x.asgnTotal}</span> ${x.attPct != null ? `<span class="pill pill-${pctClass(x.attPct)}" title="subject attendance">${x.attPct}%</span>` : ''}`;
}
function renderResults(results) {
  if (!results || !results.length) return '<p class="muted small">Abhi koi result enter nahi hua.</p>';
  return results.map((r) => `<div class="tt-row" style="padding:6px 10px;"><strong style="flex:1;">Semester ${r.semester}</strong>
    <span class="muted small">${r.remark ? esc(r.remark) : ''}</span>
    ${r.sgpa != null ? `<span class="pill pill-soft">SGPA ${r.sgpa}</span>` : ''}
    ${r.cgpa != null ? `<span class="pill pill-good">CGPA ${r.cgpa}</span>` : ''}</div>`).join('');
}
/* ---- teacher: assignments ---- */
async function loadAssnList() {
  const kindQ = state.asnKind ? `&kind=${state.asnKind}` : '';
  const { items } = await api(`/api/assignments?program=${encodeURIComponent($('#asProgram').value)}&branch=${encodeURIComponent($('#asBranch').value)}&semester=${$('#asSem').value}&section=${encodeURIComponent($('#asSec').value)}${kindQ}`);
  $('#asSummary').textContent = items.length ? `${items.length} ${state.asnKind === 'minor' ? 'minor projects' : state.asnKind === 'major' ? 'major projects' : 'items'} (current academic year)` : '';
  const kindPill = (k) => k === 'minor' ? ' <span class="pill pill-warn">Minor Project</span>' : k === 'major' ? ' <span class="pill pill-bad">Major Project</span>' : '';
  $('#asList').innerHTML = items.length ? items.map((a) => `
    <div class="card dwr-card"><div class="card-head">
      <h2>${esc(a.subject)} — ${esc(a.title)}${kindPill(a.kind)}</h2>
      <span class="muted small">${a.unit ? esc(a.unit) + ' · ' : ''}${a.dueDate ? 'due ' + esc(a.dueDate) + ' · ' : ''}${esc(a.teacherName || '')}</span></div>
      ${(a.files || []).length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">${a.files.map(fileChipHtml).join('')}</div>` : ''}
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
        <span class="pill ${a.strength && a.done >= a.strength ? 'pill-good' : 'pill-soft'}">📚 ${a.done}/${a.strength} submitted</span>
        <button class="btn btn-primary btn-sm" data-asub="${a.id}">✅ Mark submissions</button>
        <button class="btn btn-danger btn-sm" data-adel="${a.id}">🗑 Delete</button></div></div>`).join('')
    : '<div class="card"><p class="muted">Is class ke liye kuch nahi — upar se create karo (Assignment / Minor Project / Major Project).</p></div>';
  $('#asList').querySelectorAll('[data-adel]').forEach((b) => b.addEventListener('click', safe(async () => {
    if (!confirm('Delete assignment + uski submissions?')) return;
    await api(`/api/assignments/${b.dataset.adel}`, { method: 'DELETE' }); toast('Deleted.'); loadAssnList();
  })));
  $('#asList').querySelectorAll('[data-asub]').forEach((b) => b.addEventListener('click', safe(() => manageAssnSubs(b.dataset.asub))));
}
async function createAssignment() {
  const subject = $('#asSubject').value.trim(), title = $('#asTitle').value.trim();
  if (!subject || !title) return toast('Subject + title daalo.', 'error');
  const fl = $('#asFiles').files;
  let meta = [];
  if (fl.length) {
    $('#asCreate').disabled = true;
    try { meta = await uploadFilesToServer(fl, '#ntUpStatus'); }
    catch (e) { $('#asCreate').disabled = false; return toast(e.message || 'File upload fail.', 'error'); }
    $('#asCreate').disabled = false;
  }
  await api('/api/assignments', { method: 'POST', body: JSON.stringify({
    program: $('#asProgram').value, branch: $('#asBranch').value, semester: $('#asSem').value, section: $('#asSec').value,
    subject, title, unit: $('#asUnit').value, dueDate: $('#asDue').value, kind: $('#asKind').value, files: meta }) });
  toast(($('#asKind').value === 'minor' ? 'Minor Project created 🛠️' : $('#asKind').value === 'major' ? 'Major Project created 🏗️' : 'Assignment created 📚') + (meta.length ? ` · ${meta.length} file attached` : ''));
  $('#asTitle').value = ''; $('#asUnit').value = ''; $('#asDue').value = ''; $('#asFiles').value = '';
  loadAssnList();
}
async function manageAssnSubs(id) {
  const d = await api(`/api/assignments/${id}/submissions`);
  const host = $('#asManage');
  host.innerHTML = `<div class="card"><div class="card-head"><h2>Submissions — ${esc(d.assignment.title)}</h2>
    <div><button class="btn btn-primary btn-sm" id="asSaveSubs">💾 Save</button>
    <button class="btn btn-ghost btn-sm" id="asCloseSubs">Close</button></div></div>
    <p class="muted small">${esc(d.assignment.subject)}${d.assignment.dueDate ? ' · due ' + esc(d.assignment.dueDate) : ''} — jisne notebook/file submit ki, tick karo.</p>
    <div class="student-list">${d.students.map((s) => `
      <div class="student-row"><div class="avatar sm">${esc(s.name.charAt(0).toUpperCase())}</div>
      <div class="student-info"><strong>${esc(s.name)}</strong><span>${esc(s.rollNo || '')}</span></div>
      <label style="display:inline-flex;gap:8px;align-items:center;font-size:.85rem;font-weight:600;cursor:pointer;">
        <input type="checkbox" data-subid="${s.id}" ${s.submitted ? 'checked' : ''} /> Submitted</label></div>`).join('') || '<p class="muted">No students.</p>'}</div></div>`;
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#asCloseSubs').addEventListener('click', () => { host.innerHTML = ''; });
  $('#asSaveSubs').addEventListener('click', safe(async () => {
    const items = [...host.querySelectorAll('[data-subid]')].map((c) => ({ studentId: c.dataset.subid, submitted: c.checked }));
    const r = await api(`/api/assignments/${id}/submissions`, { method: 'POST', body: JSON.stringify({ items }) });
    toast(r.message); host.innerHTML = ''; loadAssnList();
  }));
}
/* ---- student: assignments ---- */
async function loadStudentAssn() {
  const d = await api('/api/assignments/mine');
  const done = d.subjects.reduce((a, s) => a + s.done, 0), tot = d.subjects.reduce((a, s) => a + s.total, 0);
  $('#saSum').textContent = d.items.length ? `AY ${d.academicYear} · total ${done}/${tot} submitted` : 'Abhi koi assignment nahi aayi.';
  $('#saPending').innerHTML = d.pending.length ? `<strong class="small">⏳ Pending (${d.pending.length}):</strong>` +
    d.pending.slice(0, 8).map((p) => `<div class="tt-row" style="padding:6px 10px;flex-wrap:wrap;"><strong style="flex:1;">${esc(p.title)}</strong>
      ${p.kind === 'minor' ? '<span class="pill pill-warn">Minor</span>' : p.kind === 'major' ? '<span class="pill pill-bad">Major</span>' : ''}
      <span class="muted small">${esc(p.subject)}${p.dueDate ? ' · due ' + esc(p.dueDate) : ''}</span>
      ${(p.files || []).length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%;margin-top:4px;">${p.files.map(fileChipHtml).join('')}</div>` : ''}</div>`).join('') : '';
  $('#saBody').innerHTML = d.subjects.length ? d.subjects.map((s) => `<tr><td>${esc(s.subject)}</td>
    <td><span class="pill ${s.total && s.done >= s.total ? 'pill-good' : 'pill-warn'}">${s.done}/${s.total}</span></td>
    <td style="min-width:120px;"><div class="bar"><div class="bar-fill ${s.total && s.done >= s.total ? 'good' : ''}" style="width:${s.total ? Math.round((s.done / s.total) * 100) : 0}%"></div></div></td></tr>`).join('')
    : '<tr><td colspan="3" class="empty">No assignments.</td></tr>';
  $('#saResults').innerHTML = renderResults(d.results);
}
/* ---- teacher/admin: SPR ---- */
async function loadProgressClass() {
  const program = $('#pgProgram').value, branch = $('#pgBranch').value, semester = $('#pgSem').value, section = $('#pgSec').value;
  const d = await api(`/api/progress/class?program=${encodeURIComponent(program)}&branch=${encodeURIComponent(branch)}&semester=${semester}&section=${encodeURIComponent(section)}`);
  $('#pgNote').innerHTML = `AY ${esc(d.academicYear)} · <strong>Entry-only</strong> — system calculate nahi karta. Jo exam entries Marks Entry me hain (ST-1, MST-1, Internal…) wahi yahan dikhti hain. College apna internal khud calculate karke "Internal" exam entry daalti hai.`;
  if (!d.rows.length) { $('#pgBody').innerHTML = '<div class="card"><p class="muted">Is class me koi active student nahi mila.</p></div>'; return; }
  $('#pgBody').innerHTML = `<div class="card"><div class="card-head no-print" style="gap:10px;flex-wrap:wrap;">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
      <button class="btn btn-primary btn-sm" id="sprSendAll">📩 SPR → Saare Parents (1-click)</button>
      <span class="muted small">Exam ke baad ek click — har parent ko attendance + marks + warning letter</span></div></div>
    <div class="table-wrap"><table>
    <thead><tr><th>Roll</th><th>Name</th>${d.subjects.map((s) => `<th>${esc(s)}</th>`).join('')}<th>Att%</th><th>Result</th><th class="no-print"></th></tr></thead>
    <tbody>${d.rows.map((r) => `<tr>
      <td>${esc(r.rollNo || '—')}</td><td style="text-align:left;">${esc(r.name)}</td>
      ${d.subjects.map((s) => `<td>${sprCell(r.subjects[s])}</td>`).join('')}
      <td><span class="pill pill-${pctClass(r.att.pct)}">${r.att.pct}%</span></td>
      <td>${r.results.length ? `<span class="pill pill-good" title="latest semester result">S${r.results[r.results.length-1].semester}: ${r.results[r.results.length-1].sgpa ?? '—'}</span>` : '<span class="muted small">—</span>'}</td>
      <td class="table-actions no-print"><button class="btn btn-ghost btn-sm" data-pgd="${r.id}">📋 Detail</button></td></tr>`).join('')}</tbody></table></div>
    <p class="muted small" style="margin-top:8px;">Har cell me: marks entries (exam: score/max) · 📚 assignments submitted · attendance %.</p></div>`;
  $('#pgBody').querySelectorAll('[data-pgd]').forEach((b) => b.addEventListener('click', safe(() => showProgressStudent(b.dataset.pgd))));
  /* v112: SPR one-click → poore class ke parents */
  const sprBtn = $('#sprSendAll');
  if (sprBtn) sprBtn.addEventListener('click', safe(async () => {
    if (!confirm('Poore class ke sabhi parents ko SPR bhej dein? (attendance + marks + low-attendance warning letter)\n\nJinke parent linked nahi hain unki list response me milegi.')) return;
    sprBtn.disabled = true; sprBtn.textContent = '⏳ Bhej rahe hain…';
    try {
      const r = await api('/api/spr/send', { method: 'POST', body: JSON.stringify({ program, branch, semester, section }) });
      toast(r.message);
      sprBtn.textContent = '✅ Bhej diya'; setTimeout(() => { sprBtn.disabled = false; sprBtn.textContent = '📩 SPR → Saare Parents (1-click)'; }, 2500);
    } catch (e) { sprBtn.disabled = false; sprBtn.textContent = '📩 SPR → Saare Parents (1-click)'; throw e; }
  }));
}
async function showProgressStudent(id) {
  const d = await api(`/api/progress/student?studentId=${encodeURIComponent(id)}`);
  const st = d.student, row = d.row;
  const host = $('#pgDetail');
  if (!row) { host.innerHTML = '<div class="card"><p class="muted">Data nahi mila.</p></div>'; return; }
  host.innerHTML = `<div class="card"><div class="card-head"><h2>${esc(st.name)} <span class="muted small">${esc(st.rollNo || '')} · ${esc(st.program)}${st.branch && st.branch !== 'General' ? ' · ' + esc(st.branch) : ''} · Sem ${st.semester}${st.section ? ' · ' + esc(st.section) : ''}${st.batch ? ' · Batch ' + esc(st.batch) : ''}</span></h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap;" class="no-print">
      <button class="btn btn-primary btn-sm" id="pgrSet">🎓 Set SGPA/CGPA</button>
      <button class="btn btn-ghost btn-sm" id="pgrSpr">📩 SPR → Parent</button>
      <button class="btn btn-ghost btn-sm" id="pgrClose">Close</button></div></div>
    <p class="muted small">AY ${esc(d.academicYear)} · Overall attendance: <strong>${row.att.pct}%</strong> (${row.att.attended}/${row.att.total})</p>
    ${d.subjects.map((s) => {
      const x = row.subjects[s]; if (!x) return '';
      const entries = (x.marks || []).map(mkPill).join(' ') || '<span class="muted small">Koi marks entry nahi</span>';
      return `<div style="border-top:1px dashed var(--border-strong);padding:10px 0;">
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;">
          <strong>${esc(s)}</strong>
          <span class="muted small">entry-only — as recorded</span></div>
        <div style="margin-top:6px;">${entries}</div>
        <div style="margin-top:6px;" class="muted small">📚 Assignments: ${x.asgnDone}/${x.asgnTotal} · 🎯 Attendance: ${x.attPct != null ? x.attPct + '%' : '—'} (${x.attAttended}/${x.attTotal})</div></div>`;
    }).join('')}
    <div style="border-top:1px dashed var(--border-strong);padding:10px 0;"><strong>🎓 Results (manual entry)</strong>
      <div style="margin-top:6px;">${row.results.length ? row.results.map((r) => `<span class="pill pill-soft">Sem ${r.semester}: SGPA ${r.sgpa ?? '—'} · CGPA ${r.cgpa ?? '—'}${r.remark ? ' · ' + esc(r.remark) : ''}</span>`).join(' ') : '<span class="muted small">Not entered yet.</span>'}</div></div></div>`;
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#pgrClose').addEventListener('click', () => { host.innerHTML = ''; });
  $('#pgrSpr').addEventListener('click', safe(async () => {
    if (!confirm(`${st.name} ke parent ko SPR bhejein?`)) return;
    const r = await api('/api/spr/send', { method: 'POST', body: JSON.stringify({ studentId: st.id }) });
    toast(r.message);
  }));
  $('#pgrSet').addEventListener('click', safe(async () => {
    const sem = prompt(`Semester (1-${(PROGRAMS[st.program] || {}).sems || 8}):`, st.semester || 1); if (sem === null) return;
    const sgpa = prompt('SGPA (0-10, khaali = skip):', ''); if (sgpa === null) return;
    const cgpa = prompt('CGPA (0-10, khaali = skip):', ''); if (cgpa === null) return;
    const remark = prompt('Remark (optional):', ''); if (remark === null) return;
    const r = await api('/api/results', { method: 'POST', body: JSON.stringify({ studentId: st.id, semester: Number(sem), sgpa, cgpa, remark }) });
    toast(r.message); showProgressStudent(st.id);
  }));
}
/* ---- admin: rollover + archive ---- */
async function loadRolloverPreview() {
  const d = await api('/api/admin/rollover/preview');
  $('#roBox').innerHTML = `<p>Current AY: <strong>${esc(d.academicYear)}</strong> → next: <strong>${esc(d.nextAY)}</strong></p>
    <p>🎓 Will graduate (final year, alumni banenge): <strong>${d.willGraduate}</strong> · ⬆️ Will promote (semester +1): <strong>${d.willPromote}</strong></p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:10px;">
      <label style="display:grid;gap:4px;font-size:.8rem;font-weight:600;">New Academic Year
        <input class="input" id="roNewAY" value="${esc(d.nextAY)}" style="max-width:120px;" /></label>
      <button class="btn btn-danger" id="roGo">🎓 Run Rollover</button></div>`;
  $('#roGo').addEventListener('click', safe(async () => {
    if (!confirm(`⚠️ ROLLOVER: ${d.willGraduate} graduate + ${d.willPromote} promote + AY → ${$('#roNewAY').value}. Backup le liya?`)) return;
    if (!confirm('Last confirm — rollover abhi execute karna hai?')) return;
    const r = await api('/api/admin/rollover', { method: 'POST', body: JSON.stringify({ confirm: true, newAcademicYear: $('#roNewAY').value }) });
    toast(r.message); loadRolloverPreview(); loadArchiveBatches();
  }));
}
async function loadArchiveBatches() {
  const { items } = await api('/api/archive/batches');
  $('#arBatches').innerHTML = items.length ? `<div class="table-wrap"><table><thead><tr><th>Program</th><th>Branch</th><th>Batch</th><th>Students</th><th></th></tr></thead>
    <tbody>${items.map((b) => `<tr><td>${esc(b.program)}</td><td>${esc(b.branch || '—')}</td><td>${esc(b.batch || '—')}</td><td>${b.students}</td>
    <td><button class="btn btn-ghost btn-sm" data-arb="${esc(b.program)}|${esc(b.branch)}|${esc(b.batch)}">Open →</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted small">Abhi koi alumni nahi — rollover ke baad batches yahan automatically aayenge.</p>';
  $('#arNote').textContent = items.length ? `${items.length} batch(es) archived` : '';
  $('#arBatches').querySelectorAll('[data-arb]').forEach((b) => b.addEventListener('click', () => {
    const [p, br, ba] = b.dataset.arb.split('|');
    loadArchiveStudents(p, br, ba);
  }));
}
async function loadArchiveStudents(program, branch, batch) {
  const q = new URLSearchParams();
  if (program) q.set('program', program); else if ($('#arQ').value.trim()) q.set('q', $('#arQ').value.trim());
  if (branch) q.set('branch', branch);
  if (batch) q.set('batch', batch);
  const { items } = await api('/api/archive/students' + (q.toString() ? '?' + q.toString() : ''));
  $('#arStudents').innerHTML = items.length ? `<div class="card"><h2>${items.length} alumni${program ? ' · ' + esc(program) : ''}${batch ? ' · batch ' + esc(batch) : ''}</h2>
    <div class="table-wrap"><table><thead><tr><th>Roll</th><th>Name</th><th>Class</th><th>Batch</th><th>Graduated</th><th></th></tr></thead>
    <tbody>${items.map((s) => `<tr><td>${esc(s.rollNo || '—')}</td><td style="text-align:left;">${esc(s.name)}</td>
    <td>${esc(s.program)}${s.branch && s.branch !== 'General' ? ' · ' + esc(s.branch) : ''} · S${s.semester ?? '—'}</td>
    <td>${esc(s.batch || '—')}</td><td>${esc(s.graduatedOn || '—')}</td>
    <td><button class="btn btn-ghost btn-sm" data-ars="${s.id}">📋 Full record</button></td></tr>`).join('')}</tbody></table></div></div>`
    : '<div class="card"><p class="muted small">Koi alumni nahi mila.</p></div>';
  $('#arStudents').querySelectorAll('[data-ars]').forEach((b) => b.addEventListener('click', safe(() => showArchiveStudent(b.dataset.ars))));
}
async function showArchiveStudent(id) {
  const d = await api(`/api/archive/student/${encodeURIComponent(id)}`);
  const s = d.student, a = d.attendance;
  $('#arDetail').innerHTML = `<div class="card"><div class="card-head"><h2>${esc(s.name)} <span class="muted small">${esc(s.rollNo || '')} · ${esc(s.program)}${s.branch && s.branch !== 'General' ? ' · ' + esc(s.branch) : ''} · Batch ${esc(s.batch || '—')} · ${s.status === 'alumni' ? '🎓 graduated ' + esc(s.graduatedOn || '') : 'active'}</span></h2>
    <button class="btn btn-ghost btn-sm no-print" id="arClose">Close</button></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
      <span class="pill pill-${pctClass(a.pct)}">Attendance ${a.pct}%</span>
      <span class="pill pill-soft">${a.present} present</span><span class="pill pill-warn">${a.late} late</span>
      <span class="pill pill-bad">${a.absent} absent</span><span class="pill pill-soft">${a.total} total</span></div>
    <div class="table-wrap"><table><thead><tr><th>Subject</th><th>Exam</th><th>Score</th><th>Status</th><th>AY</th></tr></thead>
    <tbody>${d.marks.length ? d.marks.map((m) => `<tr><td>${esc(m.subject)}</td><td>${esc(m.exam)}</td><td>${m.score}/${m.max}</td><td>${m.status === 'scored' ? '✓' : esc(m.status)}</td><td>${esc(m.ay || '—')}</td></tr>`).join('') : '<tr><td colspan="5" class="empty">No marks recorded.</td></tr>'}</tbody></table></div>
    <div style="margin-top:12px;"><strong>🎓 Results:</strong> ${d.results.length ? d.results.map((r) => `<span class="pill pill-soft">Sem ${r.semester}: SGPA ${r.sgpa ?? '—'} · CGPA ${r.cgpa ?? '—'}</span>`).join(' ') : '<span class="muted small">Not entered.</span>'}</div></div>`;
  $('#arDetail').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#arClose').addEventListener('click', () => { $('#arDetail').innerHTML = ''; });
}
/* v110: boot me /api/me retry — Render cold-start pe pehli request 502/slow ho sakti hai.
   Pehle koi bhi fail = turant login page (forced relogin). Ab: real 401 pe hi login,
   transient error pe 3 baar retry (1.2s, 2.1s, 3s backoff) — session bachta hai. */
(async () => {
  if (state.token) {
    for (let a = 0; a < 3; a++) {
      try { const { user } = await api('/api/me'); state.user = user; startApp(); return; }
      catch (e) {
        const msg = (e && e.message) || '';
        if (/Session expired|log in again|Request failed \(40/.test(msg)) break; /* genuine 401 → login */
        await new Promise((r) => setTimeout(r, 1200 + a * 900)); /* cold-start hiccup → retry */
      }
    }
  }
  showLogin();
})();
})();