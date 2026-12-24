/* Mock API + static server — sirf UI preview/testing ke liye (production me use nahi hota).
   Role-aware: /api/me returns admin/teacher/student based on the page Referer,
   so admin.html / teacher.html / student.html sab preview ho sakte hain. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'public');
const PORT = process.env.MOCK_PORT || 8901;

const USERS = {
  admin: { id: 'u1', name: 'Naitik Gupta', username: 'admin', role: 'admin', email: 'admin@glbim.ac.in' },
  teacher: { id: 't1', name: 'Dr. Meera Kapoor', username: 'm.kapoor', role: 'teacher', branch: 'General', email: 'm.kapoor@glbim.ac.in' },
  student: { id: 's1', name: 'Aarav Sharma', username: 'aarav.sh', role: 'student', program: 'BCA', branch: 'General', semester: 3, section: 'A', rollNo: '2214401' },
  /* v111: parent portal preview user */
  parent: { id: 'p1', name: 'Parent of Aarav Sharma', username: 'parent.aarav', role: 'parent', email: 'rajesh.sharma@gmail.com' },
};
let curRole = null; /* v111: SPA (index.html) me referer se role nahi milta — login pe set hota hai */

const STUDENTS = [
  { id: 's1', name: 'Aarav Sharma', username: 'aarav.sh', rollNo: '2214401', program: 'BCA', branch: 'General', semester: 3 },
  { id: 's2', name: 'Diya Patel', username: 'diya.p', rollNo: '2214402', program: 'BCA', branch: 'General', semester: 3 },
  { id: 's3', name: 'Rohan Verma', username: 'rohan.v', rollNo: '2214403', program: 'BCA', branch: 'General', semester: 3 },
  { id: 's4', name: 'Sneha Yadav', username: 'sneha.y', rollNo: '2214404', program: 'BCA', branch: 'General', semester: 3 },
  { id: 's5', name: 'Kabir Singh', username: 'kabir.s', rollNo: '2214405', program: 'BBA', branch: 'General', semester: 3 },
  { id: 's6', name: 'Ishita Rao', username: 'ishita.r', rollNo: '2214406', program: 'BBA', branch: 'General', semester: 3 },
];

const TEACHERS = [
  { id: 't1', name: 'Dr. Meera Kapoor', username: 'm.kapoor', branch: 'General' },
  { id: 't2', name: 'Prof. Arun Malhotra', username: 'a.malhotra', branch: 'General' },
  { id: 't3', name: 'Prof. Nisha Agarwal', username: 'n.agarwal', branch: 'ECE' },
  { id: 't4', name: 'Dr. Vivek Chandra', username: 'v.chandra', branch: 'MECH' },
];

const REPORT = [
  { rollNo: '2214401', name: 'Aarav Sharma', branch: 'General', semester: 3, total: 120, present: 114, absent: 6, percentage: 95 },
  { rollNo: '2214402', name: 'Diya Patel', branch: 'General', semester: 3, total: 118, present: 109, absent: 9, percentage: 92.4 },
  { rollNo: '2214403', name: 'Rohan Verma', branch: 'General', semester: 3, total: 120, present: 101, absent: 19, percentage: 84.2 },
  { rollNo: '2214404', name: 'Sneha Yadav', branch: 'IT', semester: 3, total: 115, present: 82, absent: 33, percentage: 71.3 },
  { rollNo: '2214405', name: 'Karan Singh', branch: 'IT', semester: 5, total: 110, present: 52, absent: 58, percentage: 47.3 },
  { rollNo: '2214406', name: 'Priya Gupta', branch: 'BCA', semester: 3, total: 105, present: 68, absent: 37, percentage: 64.8 },
];

const SESSIONS = [
  { date: '2026-11-04', branch: 'General', semester: 3, subject: 'Data Structures', present: 58, total: 62 },
  { date: '2026-11-04', branch: 'General', semester: 3, subject: 'DBMS', present: 55, total: 62 },
  { date: '2026-11-03', branch: 'General', semester: 3, subject: 'Operating Systems', present: 60, total: 61 },
  { date: '2026-11-03', branch: 'General', semester: 3, subject: 'Computer Networks', present: 49, total: 62 },
  { date: '2026-11-02', branch: 'General', semester: 3, subject: 'Engineering Mathematics', present: 57, total: 60 },
];

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };

function roleOf(req) {
  const ref = req.headers.referer || '';
  if (ref.includes('teacher.html')) return 'teacher';
  if (ref.includes('student.html')) return 'student';
  return 'admin';
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;

  if (p.startsWith('/api/') || p.startsWith('/verify/')) {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      let data = {};
      try { data = body ? JSON.parse(body) : {}; } catch {}
      const send = (obj) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
      const role = roleOf(req);

      if (p === '/api/login') {
        let r = 'admin';
        const un = String(data.username || '');
        if (/parent|papa|guardian/i.test(un)) r = 'parent';
        else if (/riya|stud/i.test(un)) r = 'student';
        else if (/arjun|m\.kapoor|teach/i.test(un)) r = 'teacher';
        curRole = r;
        return send({ token: 'mock-token-123', user: USERS[r] });
      }
      if (p === '/api/me') return send({ user: USERS[curRole] || USERS[role] });
      if (p === '/api/logout') { curRole = null; return send({ ok: true }); }
      if (p === '/api/settings') return send({ sections: ['A', 'B', 'C'], threshold: 75, academicYear: '2026-27' });
      if (p === '/api/reports/summary') return send({ threshold: 75, totalStudents: 1247, totalTeachers: 86, sessionsMarked: 3184, overallPercentage: 87.3 });
      if (p === '/api/reports/overall') return send({ report: REPORT.map((r) => ({ ...r, logs: [] })) });
      if (p === '/api/users' && u.searchParams.get('role') === 'student') return send({ users: STUDENTS });
      if (p === '/api/users' && u.searchParams.get('role') === 'teacher') return send({ users: TEACHERS });
      if (p === '/api/users' && u.searchParams.get('role') === 'parent') return send({ users: [
        { id: 'p1', name: 'Parent of Aarav Sharma', username: 'parent.aarav', role: 'parent', parentOf: 's1', wardName: 'Aarav Sharma', wardRoll: '2214401' },
        { id: 'p2', name: 'Parent of Diya Patel', username: 'parent.diya', role: 'parent', parentOf: 's2', wardName: 'Diya Patel', wardRoll: '2214402' },
      ] });
      if (p === '/api/users' && req.method === 'POST') return send({ ok: true, message: 'User created.' });
      if (p.startsWith('/api/users/') && req.method === 'DELETE') return send({ ok: true });
      if (p === '/api/students') {
        /* v110: filter-aware (real server jaisa) — UI testing ke liye */
        const q = u.searchParams;
        let list = STUDENTS;
        if (q.get('program')) list = list.filter((s) => (s.program || 'BCA') === q.get('program'));
        if (q.get('branch')) list = list.filter((s) => s.branch === q.get('branch'));
        if (q.get('semester')) list = list.filter((s) => String(s.semester) === String(q.get('semester')));
        if (q.get('section')) list = list.filter((s) => !s.section || s.section === q.get('section'));
        return send({ students: list });
      }
      if (p === '/api/attendance/class') return send({ record: null });
      if (p === '/api/attendance') return send({ ok: true, message: `Attendance saved for ${STUDENTS.length} students. · 📩 2 parents ko absent alert chala`, notified: 2, absents: 2 });
      /* v112: notes + pnotifs + spr/wipe stubs */
      if (p === '/api/notes') return send({ items: [
        { id: 1, subject: 'DBMS', title: 'Normalization — 1NF/2NF', content: 'Aaj class me 1NF aur 2NF padhaya with examples. Homework: ex-3.2 solve karo.', teacherName: 'Dr. Meera Kapoor', teacherId: 't1', section: 'A', createdAt: '2026-12-24T05:00:00Z' },
        { id: 2, subject: 'Data Structures', title: 'Binary Trees', content: 'Traversal (inorder/preorder/postorder) + BST insert. Notes PDF class group me bhi hai.', teacherName: 'Prof. Arun Malhotra', teacherId: 't2', section: 'A', createdAt: '2026-12-23T05:00:00Z' },
      ] });
      if (p === '/api/pnotifs') return send({ unread: 1, items: [
        { id: 10, kind: 'absent', title: 'Absent Alert · DBMS · 24-Dec-2026', studentName: 'Aarav Sharma', rollNo: '2214401', guardianPhone: '9876543210', seen: 0, created_at: '2026-12-24T06:00:00Z',
          body: 'Dear Parent,\n\nThis is to inform you that your ward Admission No: 2214401 was absent on 24-Dec-2026 for the BCA III SEM ( A )/DBMS class.\n\nThe scheduled lecture was BCA III SEM ( A )/DBMS, Lecture No. 12.\n\nWe kindly request you to ensure that your ward attends classes regularly to maintain academic progress and attendance requirements.\n\nRegards,\nAcademic Affairs,\nGL Bajaj Institute of Technology & Management, Greater Noida' },
        { id: 9, kind: 'spr', title: 'Student Performance Report · Aarav Sharma · 24-Dec-2026', studentName: 'Aarav Sharma', rollNo: '2214401', guardianPhone: '9876543210', seen: 1, created_at: '2026-12-23T10:00:00Z',
          body: 'GL Bajaj Institute of Technology & Management, Greater Noida\nSTUDENT PERFORMANCE REPORT\nDate: 24-Dec-2026\n\nStudent Name: Aarav Sharma\nAdmission No: 2214401\nClass: BCA III SEM ( A )\n\nAttendance: 87% (attended 167/192 classes) (required 75% ✓)\n\nExamination Performance:\n• DBMS — MST-1: 24/30 · Internal: 21/25\n• Data Structures — ST-1: 41/50 · PUT: AB\n\nRegards,\nAcademic Affairs' },
      ] });
      if (p === '/api/spr/send') return send({ ok: true, sent: 4, emailed: 4, noParent: 0, message: 'SPR bhej diya ✅ — 4 parents ko report mili' });
      if (p === '/api/admin/wipe') return send({ ok: true, wiped: 1284, message: 'Poora data delete ho gaya — 1284 rows. Sirf aapka admin account bacha.' });
      if (p === '/api/me/sessions') return send({ sessions: SESSIONS });
      if (p === '/api/me/attendance') {
        return send({
          percentage: 87, threshold: 75, attended: 167, present: 145, late: 22, absent: 25, total: 192,
          subjects: [
            { subject: 'Data Structures', percentage: 95, present: 38, total: 40 },
            { subject: 'DBMS', percentage: 91, present: 32, total: 35 },
            { subject: 'Operating Systems', percentage: 88, present: 29, total: 33 },
            { subject: 'Computer Networks', percentage: 79, present: 35, total: 44 },
            { subject: 'Engineering Mathematics', percentage: 62, present: 21, total: 34 },
          ],
          logs: SESSIONS.flatMap((s) => [
            { date: s.date, subject: s.subject, status: 'present' },
            { date: s.date, subject: s.subject, status: 'absent' },
          ]),
        });
      }
      /* ---- v16 SPA preview stubs ---- */
      if (p === '/api/progress/class') {
        return send({
          academicYear: '2026-27',
          subjects: ['DBMS', 'Data Structures'],
          rows: STUDENTS.slice(0, 4).map((s, i) => ({
            id: s.id, rollNo: s.rollNo, name: s.name, section: 'A', batch: '',
            att: { total: 40, attended: 36 - i, pct: 90 - i * 2 },
            results: i === 0 ? [{ semester: 2, sgpa: 8.4, cgpa: 8.1, remark: '' }] : [],
            subjects: {
              'DBMS': { marks: [{ exam: 'MST-1', score: 24 - i, max: 30, status: 'scored' }, { exam: 'Internal', score: 21 - i, max: 25, status: 'scored' }], asgnDone: 3, asgnTotal: 4, attPct: 92 - i },
              'Data Structures': { marks: [{ exam: 'ST-1', score: 41 - i, max: 50, status: 'scored' }, { exam: 'Internal', score: 20, max: 25, status: 'scored' }, { exam: 'PUT', score: 0, max: 75, status: i % 2 ? 'absent' : 'scored' }], asgnDone: 2, asgnTotal: 4, attPct: 85 - i },
            },
          })),
        });
      }
      if (p === '/api/progress/student') {
        return send({
          academicYear: '2026-27',
          subjects: ['DBMS', 'Data Structures'],
          student: { id: 's1', name: 'Aarav Sharma', rollNo: '2214401', program: 'BCA', branch: 'General', semester: 3, section: 'A', batch: '', status: 'active' },
          row: {
            att: { total: 40, attended: 36, pct: 90 }, results: [{ semester: 2, sgpa: 8.4, cgpa: 8.1, remark: '' }],
            subjects: {
              'DBMS': { marks: [{ exam: 'MST-1', score: 24, max: 30, status: 'scored' }, { exam: 'Internal', score: 21, max: 25, status: 'scored' }], asgnDone: 3, asgnTotal: 4, attPct: 92, attAttended: 30, attTotal: 33 },
              'Data Structures': { marks: [{ exam: 'ST-1', score: 41, max: 50, status: 'scored' }, { exam: 'Internal', score: 20, max: 25, status: 'scored' }], asgnDone: 2, asgnTotal: 4, attPct: 85, attAttended: 28, attTotal: 33 },
            },
          },
        });
      }
      if (p === '/api/marks/class') return send({ items: STUDENTS.slice(0, 4).map((s, i) => ({ student_id: s.id, score: 22 - i, max: 25, status: 'scored' })) });
      if (p === '/api/marks/bulk' || p === '/api/marks/save') return send({ ok: true, message: 'Marks saved.' });
      /* ---- v113: internal marks + report builder stubs ---- */
      if (p === '/api/internal/scheme') return send({ scheme: (u.searchParams.get('default') === '1'
        ? { total: 25, tests: [{ label: 'ST-1', max: 50 }, { label: 'ST-2', max: 50 }, { label: 'PUT', max: 75 }], bestCount: 2, rankBy: 'percent', testWeight: 10, attendanceWeight: 5, attendanceMode: 'slab', attendanceSlabs: [{ min: 95, marks: 5 }, { min: 90, marks: 4 }, { min: 85, marks: 3 }, { min: 80, marks: 2 }, { min: 75, marks: 1 }, { min: 0, marks: 0 }], disciplineWeight: 5, assignmentMode: 'manual', assignmentWeight: 5 }
        : { total: 25, tests: [{ label: 'ST-1', max: 50 }, { label: 'ST-2', max: 50 }, { label: 'PUT', max: 75 }], bestCount: 2, rankBy: 'percent', testWeight: 10, attendanceWeight: 5, attendanceMode: 'slab', attendanceSlabs: [{ min: 95, marks: 5 }, { min: 90, marks: 4 }, { min: 85, marks: 3 }, { min: 80, marks: 2 }, { min: 75, marks: 1 }, { min: 0, marks: 0 }], disciplineWeight: 5, assignmentMode: 'manual', assignmentWeight: 5 }) });
      if (p === '/api/admin/internal-scheme') return send({ ok: true, scheme: { total: 25, tests: [{ label: 'ST-1', max: 50 }, { label: 'ST-2', max: 50 }, { label: 'PUT', max: 75 }], bestCount: 2, rankBy: 'percent', testWeight: 10, attendanceWeight: 5, attendanceMode: 'slab', attendanceSlabs: [{ min: 95, marks: 5 }, { min: 90, marks: 4 }, { min: 85, marks: 3 }, { min: 80, marks: 2 }, { min: 75, marks: 1 }, { min: 0, marks: 0 }], disciplineWeight: 5, assignmentMode: 'manual', assignmentWeight: 5 }, message: 'Internal scheme saved: total 25 (tests 10 + att 5 + disc 5 + asgn 5)' });
      if (p === '/api/internal/publish') return send({ ok: true, message: '4 students ka Internal (/25) publish ho gaya — ab SPR, student aur parent panel me dikhega.' });
      if (p === '/api/users/bulk') return send({ ok: true, added: (data.students || []).length, skipped: 0, skippedEmpty: 0, autoFixed: 2, errors: [], message: `${(data.students || []).length} import ho gaye · 2 missing fields auto-fill hue — koi row reject nahi hua ✅ (batch speed ⚡)` });
      if (p === '/api/internal/class' || p === '/api/reports/class-data') {
        const isSheet = p === '/api/internal/class';
        const sc = { total: 25, tests: [{ label: 'ST-1', max: 50 }, { label: 'ST-2', max: 50 }, { label: 'PUT', max: 75 }], bestCount: 2, rankBy: 'percent', testWeight: 10, attendanceWeight: 5, attendanceMode: 'slab', attendanceSlabs: [{ min: 95, marks: 5 }, { min: 90, marks: 4 }, { min: 85, marks: 3 }, { min: 80, marks: 2 }, { min: 75, marks: 1 }, { min: 0, marks: 0 }], disciplineWeight: 5, assignmentMode: 'manual', assignmentWeight: 5 };
        const base = STUDENTS.filter((s) => s.program === 'BCA');
        const marksDB = {
          s1: [{ exam: 'ST-1', score: 41, max: 50, status: 'scored' }, { exam: 'ST-2', score: 45, max: 50, status: 'scored' }, { exam: 'PUT', score: 58, max: 75, status: 'scored' }, { exam: 'Discipline', score: 4, max: 5, status: 'scored' }],
          s2: [{ exam: 'ST-1', score: 33, max: 50, status: 'scored' }, { exam: 'ST-2', score: 38, max: 50, status: 'scored' }, { exam: 'PUT', score: 0, max: 75, status: 'absent' }],
          s3: [{ exam: 'ST-1', score: 28, max: 50, status: 'scored' }, { exam: 'ST-2', score: 24, max: 50, status: 'scored' }, { exam: 'PUT', score: 41, max: 75, status: 'scored' }, { exam: 'Assignment', score: 3, max: 5, status: 'scored' }],
          s4: [{ exam: 'ST-1', score: 47, max: 50, status: 'scored' }, { exam: 'ST-2', score: 44, max: 50, status: 'scored' }, { exam: 'PUT', score: 66, max: 75, status: 'scored' }, { exam: 'Internal', score: 23, max: 25, status: 'scored' }],
        };
        const attDB = { s1: { total: 20, attended: 19 }, s2: { total: 20, attended: 17 }, s3: { total: 20, attended: 14 }, s4: { total: 20, attended: 20 } };
        const mkByStudent = {}; const published = {};
        for (const s of base) { mkByStudent[s.id] = marksDB[s.id] || []; const ip = (marksDB[s.id] || []).find((m) => m.exam === 'Internal'); if (ip) published[s.id] = ip.score; }
        const attByStudent = {}; for (const s of base) attByStudent[s.id] = { total: attDB[s.id].total, attended: attDB[s.id].attended, subjects: { DBMS: { total: attDB[s.id].total, attended: attDB[s.id].attended } } };
        if (isSheet) return send({ scheme: sc, students: base.map((s) => ({ id: s.id, name: s.name, rollNo: s.rollNo, fatherName: 'Sh. ' + s.name.split(' ')[0] + ' Kumar', section: 'A' })), marksByStudent: mkByStudent, attByStudent, asgnByStudent: { s1: { done: 4, total: 4 }, s2: { done: 2, total: 4 }, s3: { done: 3, total: 4 }, s4: { done: 4, total: 4 } }, publishedByStudent: published });
        return send({
          students: base.map((s) => ({ id: s.id, name: s.name, rollNo: s.rollNo, fatherName: 'Sh. ' + s.name.split(' ')[0] + ' Kumar', motherName: 'Smt. ' + s.name.split(' ')[0] + ' Devi', parentPhone: '98765' + (43210 + Number(s.rollNo.slice(-1))), section: 'A', username: s.username })),
          marks: base.flatMap((s) => (marksDB[s.id] || []).map((m) => ({ student_id: s.id, subject: 'DBMS', exam: m.exam, score: m.score, max: m.max, status: m.status }))),
          att: Object.fromEntries(base.map((s) => [s.id, { total: attDB[s.id].total, attended: attDB[s.id].attended, subjects: { DBMS: { total: attDB[s.id].total, attended: attDB[s.id].attended }, 'Data Structures': { total: 18, attended: attDB[s.id].attended - 1 } } }])),
          asgn: Object.fromEntries(base.map((s) => [s.id, { DBMS: { done: 3, total: 4 }, 'Data Structures': { done: 2, total: 3 } }])),
          threshold: 75, scheme: sc, subjects: ['DBMS'],
        });
      }
      if (p === '/api/assignments') return send({ items: [
        { id: 'a1', subject: 'DBMS', title: 'Unit-2 Worksheet', unit: 'Unit 2', dueDate: '2026-11-15', teacherName: 'Dr. Meera Kapoor', done: 4, strength: 6, kind: 'assignment' },
        { id: 'a2', subject: 'Data Structures', title: 'Linked List Lab', unit: 'Unit 3', dueDate: '2026-11-20', teacherName: 'Dr. Meera Kapoor', done: 6, strength: 6, kind: 'assignment' },
        { id: 'a3', subject: 'DBMS', title: 'Library Management System', unit: '', dueDate: '2026-12-30', teacherName: 'Dr. Meera Kapoor', done: 1, strength: 6, kind: 'minor' },
      ] });
      if (p === '/api/assignments/mine') return send({
        academicYear: '2026-27',
        subjects: [ { subject: 'DBMS', done: 3, total: 4 }, { subject: 'Data Structures', done: 2, total: 2 } ],
        pending: [ { title: 'Unit-2 Worksheet', subject: 'DBMS', dueDate: '2026-11-15', kind: 'assignment' }, { title: 'Library Management System', subject: 'DBMS', dueDate: '2026-12-30', kind: 'minor' } ],
        items: [], results: [{ semester: 2, sgpa: 8.4, cgpa: 8.1, remark: '' }],
      });
      if (p === '/api/leaves') return send({ items: [ { id: 'l1', date: '2026-11-05', type: 'medical', reason: 'Fever', status: 'pending' } ] });
      if (p === '/api/dwr/mine') return send({ day: new Date().toLocaleDateString('en-IN', { weekday: 'long' }), academicYear: '2026-27', items: [
        { period: 1, subject: 'DBMS', program: 'BCA', branch: 'General', semester: 3, section: 'A', autoPresent: 55, autoTotal: 62, entry: null },
        { period: 3, subject: 'Data Structures', program: 'BCA', branch: 'General', semester: 3, section: 'A', autoPresent: 58, autoTotal: 62, entry: { present_count: 58, total_count: 62, taught: 'Trees', updated_at: 'x' } },
      ] });
      if (p === '/api/leaderboard') return send({ items: [ { name: 'Aarav Sharma', pct: 95 }, { name: 'Diya Patel', pct: 93 } ] });
      /* ---- v111 parent portal stubs ---- */
      if (p === '/api/parent/child') return send({
        user: STUDENTS[0],
        stats: {
          percentage: 87, threshold: 75, attended: 167, present: 145, late: 22, absent: 25, total: 192,
          subjects: [
            { subject: 'Data Structures', percentage: 95, present: 38, total: 40 },
            { subject: 'DBMS', percentage: 91, present: 32, total: 35 },
            { subject: 'Operating Systems', percentage: 88, present: 29, total: 33 },
            { subject: 'Computer Networks', percentage: 79, present: 35, total: 44 },
            { subject: 'Engineering Mathematics', percentage: 62, present: 21, total: 34 },
          ],
          logs: SESSIONS.flatMap((s) => [
            { date: s.date, subject: s.subject, status: 'present' },
            { date: s.date, subject: s.subject, status: 'absent' },
          ]),
        },
      });
      if (p === '/api/marks/child') return send({ items: [
        { subject: 'DBMS', exam: 'MST-1', score: 24, max: 30, status: 'scored', ts: 'x' },
        { subject: 'DBMS', exam: 'Internal', score: 21, max: 25, status: 'scored', ts: 'x' },
        { subject: 'Data Structures', exam: 'ST-1', score: 41, max: 50, status: 'scored', ts: 'x' },
        { subject: 'Data Structures', exam: 'Internal', score: 20, max: 25, status: 'scored', ts: 'x' },
        { subject: 'Computer Networks', exam: 'MST-1', score: 0, max: 30, status: 'absent', ts: 'x' },
      ] });
      if (p === '/api/assignments/child') return send({
        academicYear: '2026-27',
        subjects: [ { subject: 'DBMS', done: 3, total: 4 }, { subject: 'Data Structures', done: 2, total: 2 } ],
        pending: [ { title: 'Unit-2 Worksheet', subject: 'DBMS', dueDate: '2026-11-15' } ],
        items: [],
      });
      if (p === '/api/timetable') return send({
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        items: [
          { id: 1, day: 'Monday', period: 1, subject: 'DBMS', teacherName: 'Dr. Meera Kapoor' },
          { id: 2, day: 'Monday', period: 3, subject: 'Data Structures', teacherName: 'Prof. Arun Malhotra' },
          { id: 3, day: 'Tuesday', period: 2, subject: 'Operating Systems', teacherName: 'Dr. Vivek Chandra' },
          { id: 4, day: 'Wednesday', period: 1, subject: 'Computer Networks', teacherName: 'Dr. Meera Kapoor' },
          { id: 5, day: 'Thursday', period: 4, subject: 'Engineering Mathematics', teacherName: 'Prof. Nisha Agarwal' },
          { id: 6, day: 'Friday', period: 2, subject: 'DBMS', teacherName: 'Dr. Meera Kapoor' },
        ],
      });
      console.log('[mock] unmatched:', req.method, p, '(role:', role + ')');
      return send({ items: [], report: [], users: [], sessions: [], students: [], teachers: [], user: USERS[role], threshold: 75 });
    });
    return;
  }

  let f = path.join(ROOT, p === '/' ? 'index.html' : decodeURIComponent(p));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(buf);
  });
});

server.listen(PORT, () => console.log(`mock server on http://localhost:${PORT}`));
