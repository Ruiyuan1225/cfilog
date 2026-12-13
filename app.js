(function () {
'use strict';
var L = window.Lib, CAT = window.CATALOG.endorsements, CATBY = {}, CATS = [];
CAT.forEach(function (e) { CATBY[e.id] = e; if (CATS.indexOf(e.category) < 0) CATS.push(e.category); });
var RATINGS = ['PPL', 'Instrument', 'CPL'];
var app = document.getElementById('app');
var db, S = { students: [], lessons: [], records: [], topics: [], meta: { id: 'meta' } };
var drafts = {}, openCats = {}, ui = { other: {} }, lastHash = null;

/* ---------- utils ---------- */
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var uid = function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10); };
var today = function () { return L.todayStr(); };
var byId = function (arr, id) { return arr.find(function (x) { return x.id === id; }); };
var farTag = function (f) { return (Array.isArray(f) ? f : [f]).filter(Boolean).join('; '); };
function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
function overlay(inner) { var d = document.createElement('div'); d.className = 'overlay'; d.innerHTML = '<div class="dialog" role="dialog" aria-modal="true">' + inner + '</div>'; document.body.appendChild(d); return d; }
function ask(msg, ok, danger) {
  return new Promise(function (res) {
    var d = overlay('<p>' + esc(msg) + '</p><div class="row"><button class="ghost" data-v="0">Cancel</button><button class="' + (danger ? 'btn danger' : 'btn') + '" data-v="1">' + esc(ok || 'Confirm') + '</button></div>');
    d.addEventListener('click', function (e) { var v = e.target.closest('[data-v]'); if (v) { d.remove(); res(v.dataset.v === '1'); } });
  });
}
function note(msg) { return new Promise(function (res) { var d = overlay('<p>' + esc(msg) + '</p><div class="row"><button class="btn" data-v="1">OK</button></div>'); d.addEventListener('click', function (e) { if (e.target.closest('[data-v]')) { d.remove(); res(); } }); }); }
function formDialog(title, fields) {
  return new Promise(function (res) {
    var h = '<h2>' + esc(title) + '</h2><form>' + fields.map(function (f) { return '<label>' + esc(f.label) + '<input type="text" name="' + f.name + '" value="' + esc(f.value || '') + '" placeholder="' + esc(f.placeholder || '') + '"' + (f.required ? ' required' : '') + '></label>'; }).join('') + '<div class="row" style="justify-content:flex-end;margin-top:10px"><button type="button" class="ghost" data-v="0">Cancel</button><button type="submit" class="btn">Save</button></div></form>';
    var d = overlay(h), f = d.querySelector('form');
    d.addEventListener('click', function (e) { if (e.target.closest('[data-v="0"]')) { d.remove(); res(null); } });
    f.addEventListener('submit', function (e) { e.preventDefault(); var o = {}; fields.forEach(function (x) { o[x.name] = f.elements[x.name].value.trim(); }); d.remove(); res(o); });
    var first = f.querySelector('input'); if (first) first.focus();
  });
}
function saveFile(name, blob) {
  return (async function () {
    if (S.meta.exportMode === 'share') {
      try {
        var file = new File([blob], name, { type: blob.type });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], title: name }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
        }
      } catch (e) { /* fall back to a plain download */ }
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); return 'downloaded';
  })();
}
function dataURL(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; r.readAsDataURL(blob); }); }
function blobFromDataURL(u) { var p = u.split(','), m = /data:([^;]+)/.exec(p[0]), bin = atob(p[1]), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: m ? m[1] : 'application/octet-stream' }); }
async function compress(file) {
  try {
    var url = URL.createObjectURL(file), img = new Image(); img.src = url; await img.decode();
    var sc = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    var b = await new Promise(function (r) { c.toBlob(r, 'image/jpeg', 0.82); }); return b || file;
  } catch (e) { return file; }
}

/* ---------- storage ---------- */
function openDB() {
  return new Promise(function (res, rej) {
    var r = indexedDB.open('cfi-log', 1);
    r.onupgradeneeded = function () { var d = r.result; ['students', 'lessons', 'records', 'photos', 'topics', 'meta'].forEach(function (n) { var s = d.createObjectStore(n, { keyPath: 'id' }); if (n === 'photos') s.createIndex('recordId', 'recordId'); }); };
    r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
  });
}
function batch(ops) {
  return new Promise(function (res, rej) {
    var names = ops.map(function (o) { return o.s; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var t = db.transaction(names, 'readwrite');
    ops.forEach(function (o) { var st = t.objectStore(o.s); if (o.clear) st.clear(); else if (o.del !== undefined) st.delete(o.del); else st.put(o.v); });
    t.oncomplete = function () { res(); }; t.onerror = function () { rej(t.error); }; t.onabort = function () { rej(t.error || new Error('Write aborted')); };
  });
}
function getAll(s) { return new Promise(function (res, rej) { var r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
function photosFor(rid) { return new Promise(function (res, rej) { var r = db.transaction('photos').objectStore('photos').index('recordId').getAll(rid); r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
async function load() {
  var a = await Promise.all(['students', 'lessons', 'records', 'topics'].map(getAll));
  S.students = a[0]; S.lessons = a[1]; S.records = a[2]; S.topics = a[3];
  var m = await getAll('meta'); S.meta = m.find(function (x) { return x.id === 'meta'; }) || { id: 'meta' };
}
async function seed() {
  if (S.topics.length) return; var ops = [];
  RATINGS.forEach(function (r) { window.AREAS[r].items.forEach(function (it, i) { ops.push({ s: 'topics', v: { id: 'b-' + r + '-' + i, rating: r, name: it.name, far: it.far, builtin: true, hidden: false, order: i } }); }); });
  await batch(ops); await load();
}
async function migrate() {
  if ((S.meta.schema || 0) >= 2) return;
  var ops = [];
  S.lessons.forEach(function (l) {
    if (l.type === 'Endorsement' && !(l.areas && l.areas.length)) ops.push({ s: 'lessons', del: l.id });
    else if ('endorsements' in l) { var n = Object.assign({}, l); delete n.endorsements; ops.push({ s: 'lessons', v: n }); }
  });
  ops.push({ s: 'meta', v: Object.assign({}, S.meta, { schema: 2 }) });
  await batch(ops); await load();
}
async function commit(ops) { try { await batch(ops); await load(); return true; } catch (e) { await note('Could not save: ' + (e && e.message ? e.message : e) + '\nNothing was changed. If this keeps happening, export a backup and reopen the app.'); return false; } }

/* ---------- domain helpers ---------- */
var topicsFor = function (r, all) { return S.topics.filter(function (t) { return t.rating === r && (all || !t.hidden); }).sort(function (a, b) { return a.order - b.order; }); };
var recordsOf = function (sid) { return S.records.filter(function (r) { return r.studentId === sid; }); };
var defOf = function (r) { return CATBY[r.endorsementId] || r.def; };
var alertsOf = function (sid) { var s = byId(S.students, sid); return s ? L.alertsFor(activeRecs(s), defOf, today()) : []; };
var progress = function (s) { var t = topicsFor(s.rating); return { total: t.length, done: t.filter(function (x) { return s.areaDone && s.areaDone[x.id]; }).length, tops: t }; };
var byDateDesc = function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0); };
function fmtHr(l) { var h = l.durationHr != null ? l.durationHr : (l.durationMin || 0) / 60; return h ? h.toFixed(1) + ' h' : ''; }
function ordered(tops, done) { var d = done || {}; return tops.filter(function (t) { return !d[t.id]; }).concat(tops.filter(function (t) { return d[t.id]; })); }
function activeRecs(s) { return recordsOf(s.id).filter(function (r) { var d = defOf(r); return !d || !d.ratings || d.ratings.indexOf(s.rating) >= 0; }); }
function mkRecord(sid, def, date, lessonId) {
  return { id: uid(), studentId: sid, endorsementId: def.id, name: def.name, far: def.far, def: def, givenDate: date, trainingDate: date, lessonId: lessonId, result: null, dismissed: false, retentionYears: def.retentionYears || 3, keepUntil: L.addYears(date, def.retentionYears || 3), createdAt: Date.now() };
}
var draft = function (id, kind) { var k = (kind || 'l') + id; return drafts[k] || (drafts[k] = { date: today(), type: 'Ground', hours: '1.0', areas: [], ends: [], notes: '' }); };

/* ---------- view pieces ---------- */
var bar = function (pct, kind) { return '<div class="bar"><i class="' + (kind || '') + '" style="width:' + pct + '%"></i></div>'; };
var topBar = function (back, title, sub) { return '<div class="top"><a class="back" href="' + back + '">\u2039 Back</a><a class="homebtn" href="#/" aria-label="Home" title="Home"><svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a><span></span></div>' + (title ? '<div><h1>' + esc(title) + '</h1>' + (sub ? '<div class="sub13">' + sub + '</div>' : '') + '</div>' : ''); };
function alertBox(list, withNames) {
  if (!list.length) return '';
  return '<div class="alert"><b>' + list.length + (list.length === 1 ? ' item needs' : ' items need') + ' attention</b>' + list.slice(0, 8).map(function (x) { return '<a href="#/r/' + x.a.rec.id + '">' + (withNames ? esc(x.s.name) + ' \u00b7 ' : '') + esc(x.a.text) + '</a>'; }).join('') + (list.length > 8 ? '<span>\u2026and ' + (list.length - 8) + ' more</span>' : '') + '</div>';
}
function countdownRow(r) {
  var def = defOf(r), st = L.status(def.validity, r, today()), k = st.kind === 'expired' ? 'bad' : st.kind === 'soon' ? 'warn' : 'ok';
  return '<a class="item" href="#/r/' + r.id + '" style="flex-direction:column;align-items:stretch;gap:6px"><div class="row between"><div class="grow"><div class="name">' + esc(def.name) + '</div><div class="sub">' + esc(farTag(def.far)) + ' \u00b7 given ' + L.show(r.givenDate) + '</div></div><div class="cd-' + k + '" style="font-weight:700;white-space:nowrap">' + esc(L.label(st)) + '</div></div>' + bar(st.pct, k === 'ok' ? '' : k) + '<div class="sub">Valid through ' + L.show(st.exp) + '</div></a>';
}
function recBadges(r) {
  var def = defOf(r), b = '';
  if (def && def.result) b += r.result && r.result.outcome ? '<span class="badge ' + (r.result.outcome === 'passed' ? 'ok' : 'bad') + '">' + (r.result.outcome === 'passed' ? 'Passed' : 'Failed') + (r.result.score ? ' ' + esc(r.result.score) : '') + '</span>' : '<span class="badge warn">Result missing</span>';
  if (r.dismissed) b += '<span class="badge">Not needed</span>';
  return b;
}

/* ---------- views ---------- */
function backupDue() { if (!S.students.length) return false; var lb = S.meta.lastBackup; return !lb || L.daysBetween(lb, today()) > 30; }
function vHome() {
  var items = []; S.students.forEach(function (s) { alertsOf(s.id).forEach(function (a) { items.push({ s: s, a: a }); }); });
  var due = backupDue(), lb = S.meta.lastBackup, dd = lb ? L.daysBetween(lb, today()) : null, bk = !lb ? 'Never' : dd <= 0 ? 'Today' : dd + ' d ago';
  var h = '<div class="row between"><div><h1>Student log</h1><div class="sub13">Stored on this device only</div></div><button class="btn" data-act="focusAdd">+ Student</button></div>';
  h += '<div class="stats"><div class="stat"><b>' + S.students.length + '</b><span>Students</span></div><div class="stat' + (items.length ? ' warn' : '') + '"><b>' + items.length + '</b><span>Need attention</span></div><a class="stat' + (due ? ' warn' : '') + '" href="#/backup"><b>' + bk + '</b><span>' + (due ? 'Back up now' : 'Last backup') + '</span></a></div>';
  h += alertBox(items, true);
  h += '<div class="card"><h2>Students</h2>' + (S.students.length ? '<div class="list">' + S.students.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (s) {
    var p = progress(s), n = alertsOf(s.id).length;
    return '<div class="item" style="flex-direction:column;align-items:stretch;gap:8px"><div class="row between"><a class="grow" href="#/s/' + s.id + '" style="text-decoration:none;color:inherit"><div class="name">' + esc(s.name) + '</div><div class="sub">' + esc(s.rating) + ' \u00b7 Areas ' + p.done + '/' + p.total + '</div></a>' + (n ? '<span class="badge warn">' + n + '</span>' : '') + '</div><div class="row"><a class="act mini" style="flex:.8" href="#/s/' + s.id + '">View</a><a class="act mini" style="flex:1.1" href="#/s/' + s.id + '/log">Log lesson</a><a class="act mini" style="flex:1.6" href="#/s/' + s.id + '/endorse">Give endorsement</a></div></div>';
  }).join('') + '</div>' : '<div class="sub13">No students yet. Add one below.</div>') + '</div>';
  h += '<form class="card" data-form="addStudent"><h2>Add student</h2><label>Name<input type="text" name="name" required autocomplete="off"></label><label>Rating sought<select name="rating">' + RATINGS.map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select></label><button class="btn block" type="submit">Add student</button></form>';
  h += '<div class="row"><a class="ghost grow" href="#/import">Import records</a><a class="ghost grow" href="#/backup">Backup and data</a></div>';
  return h;
}
function vStudent(id) {
  var s = byId(S.students, id); if (!s) return notFound();
  var p = progress(s), recs = recordsOf(id), al = alertsOf(id), les = S.lessons.filter(function (l) { return l.studentId === id; }).sort(byDateDesc);
  var src = window.AREAS[s.rating].source;
  var h = topBar('#/', s.name, esc(s.rating) + ' \u00b7 Areas ' + p.done + '/' + p.total + (s.contact ? ' \u00b7 ' + esc(s.contact) : ''));
  h += '<div class="row"><a class="act grow" href="#/s/' + id + '/log">Log lesson</a><a class="act grow" href="#/s/' + id + '/endorse">Give endorsement</a></div>';
  h += alertBox(al.map(function (a) { return { a: a }; }), false);
  if (p.total && p.done === p.total) h += '<div class="alert info"><b>All ' + p.total + ' areas of operation are logged</b><span>Review the remaining endorsements below before the practical test.</span></div>';
  h += '<div class="card"><div class="row between"><h2>Areas of operation</h2><span class="sub13">' + p.done + ' / ' + p.total + '</span></div>' + bar(p.total ? Math.round(p.done / p.total * 100) : 0) + '<div class="sub">' + esc(src.split(',')[0]) + '</div><div class="list">' + ordered(p.tops, s.areaDone).map(function (t) {
    var d = s.areaDone && s.areaDone[t.id];
    return '<div class="item"><div class="grow"><div class="name">' + esc(t.name) + '</div><div class="sub">' + esc(t.far || '') + '</div></div>' + (d ? '<span class="badge ok">' + L.show(d.date) + '</span>' : '<span class="sub">Not yet</span>') + '</div>';
  }).join('') + '</div><a class="link" href="#/topics/' + encodeURIComponent(s.rating) + '">Edit topics</a></div>';
  var timed = L.latestBySeries(activeRecs(s)).filter(function (r) { var d = defOf(r); return d && d.validity && (d.validity.type === 'days' || d.validity.type === 'calendarMonths'); }).sort(function (a, b) { return L.status(defOf(a).validity, a, today()).left - L.status(defOf(b).validity, b, today()).left; });
  h += '<div class="card"><h2>Countdowns</h2>' + (timed.length ? '<div class="list">' + timed.map(countdownRow).join('') + '</div>' : '<div class="sub13">No time-limited endorsements yet.</div>') + '</div>';
  var rel = activeRecs(s), hiddenN = recs.length - rel.length, showAll = !!ui.other[id];
  var all = (showAll ? recs : rel).slice().sort(function (a, b) { return a.givenDate < b.givenDate ? 1 : -1; });
  h += '<div class="card"><h2>Endorsements given</h2>' + (all.length ? '<div class="list">' + all.map(function (r) {
    return '<a class="item" href="#/r/' + r.id + '"><div class="grow"><div class="name">' + esc(defOf(r).name) + '</div><div class="sub">' + esc(farTag(defOf(r).far)) + ' \u00b7 ' + L.show(r.givenDate) + '</div></div><div class="row wrap" style="justify-content:flex-end">' + recBadges(r) + '</div></a>';
  }).join('') + '</div>' : '<div class="sub13">None yet.</div>') + (hiddenN ? '<button class="link" data-act="toggleOther" data-id="' + id + '">' + (showAll ? 'Hide records from other ratings' : 'Show ' + hiddenN + ' from other ratings') + '</button>' : '') + (recs.length ? '<button class="ghost" data-act="csvEnd" data-id="' + id + '">Export endorsements CSV</button>' : '') + '</div>';
  h += '<div class="card"><h2>Lesson log</h2>' + (les.length ? '<div class="list">' + les.map(function (l) {
    return '<div class="item" style="align-items:flex-start"><div class="grow"><div class="name">' + L.show(l.date) + ' \u00b7 ' + esc(l.type) + (fmtHr(l) ? ' \u00b7 ' + fmtHr(l) : '') + '</div><div class="sub13">' + esc(L.lessonContent(l)) + '</div>' + (l.notes ? '<div class="sub pre">' + esc(l.notes) + '</div>' : '') + '</div><button class="link red" data-act="delLesson" data-id="' + l.id + '">Delete</button></div>';
  }).join('') + '</div>' : '<div class="sub13">No lessons logged.</div>') + '<button class="btn block" data-act="csv" data-id="' + id + '">Export lesson log CSV</button></div>';
  h += '<div class="card"><h2>Student details</h2><div class="sub13">' + (s.contact ? esc(s.contact) : 'No contact info') + '</div>' + (s.notes ? '<div class="sub13 pre">' + esc(s.notes) + '</div>' : '') + '<button class="ghost" data-act="editStudent" data-id="' + id + '">Edit student</button><label>Rating sought<select data-change="rating" data-id="' + id + '">' + RATINGS.map(function (r) { return '<option' + (r === s.rating ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></label><button class="link red" data-act="delStudent" data-id="' + id + '">Delete student</button></div>';
  return h;
}
function picker(s, selected, recs) {
  var h = '';
  CATS.forEach(function (cat) {
    var defs = CAT.filter(function (e) { return e.category === cat && e.ratings.indexOf(s.rating) >= 0; }); if (!defs.length) return;
    var n = defs.filter(function (e) { return selected.indexOf(e.id) >= 0; }).length;
    h += '<details data-cat="' + esc(cat) + '"' + (openCats[cat] ? ' open' : '') + '><summary>' + esc(cat) + (n ? ' \u00b7 ' + n + ' selected' : '') + '</summary><div class="list">';
    defs.forEach(function (e) {
      var last = recs.filter(function (r) { return r.endorsementId === e.id; }).sort(function (a, b) { return a.givenDate < b.givenDate ? 1 : -1; })[0], on = selected.indexOf(e.id) >= 0, v = e.validity.type, right, sub2 = '';
      if (last && v === 'none') right = '<a class="badge ok" href="#/r/' + last.id + '" style="text-decoration:none">Given ' + L.show(last.givenDate) + '</a>';
      else {
        if (last && (v === 'days' || v === 'calendarMonths')) { var st = L.status(e.validity, last, today()); sub2 = ' \u00b7 ' + L.label(st); }
        right = '<button class="chip' + (on ? ' on' : '') + '" style="flex:none;min-width:96px" data-act="tEnd" data-id="' + e.id + '">' + (on ? 'Added' : (last ? 'Renew' : 'Add today')) + '</button>';
      }
      var vl = v === 'none' ? 'One-time' : v === 'perFlight' ? 'Per flight' : v === 'perRetake' ? 'Per retake' : v === 'days' ? e.validity.value + ' days' : e.validity.value + ' cal. months';
      h += '<div class="item"><div class="grow"><div class="name">' + esc(e.name) + '</div><div class="sub">' + esc(farTag(e.far)) + '</div><div class="row wrap" style="gap:4px;margin-top:4px"><span class="badge">' + esc(vl) + '</span>' + (e.result ? '<span class="badge warn">Result</span>' : '') + (sub2 ? '<span class="sub">' + esc(sub2.slice(3)) + '</span>' : '') + '</div></div>' + right + '</div>';
    });
    h += '</div></details>';
  });
  return h;
}
function vLog(id) {
  var s = byId(S.students, id); if (!s) return notFound();
  var d = draft(id), tops = topicsFor(s.rating), recs = recordsOf(id), cur = parseFloat(String(d.hours).replace(',', '.')), dmap = s.areaDone || {};
  var h = topBar('#/s/' + id, 'Log lesson', esc(s.name) + ' \u00b7 ' + esc(s.rating));
  h += '<div class="card"><div class="row"><label class="grow">Date<input type="date" data-in="date" value="' + esc(d.date) + '"></label><label class="grow">Type<select data-in="type"><option' + (d.type === 'Ground' ? ' selected' : '') + '>Ground</option><option' + (d.type === 'Flight' ? ' selected' : '') + '>Flight</option></select></label></div>';
  h += '<label>Duration (hours)<input type="text" inputmode="decimal" autocomplete="off" data-in="hours" value="' + esc(d.hours) + '" placeholder="1.2"></label><div class="row">' + ['0.5', '1.0', '1.5', '2.0'].map(function (v) { return '<button class="chip' + (cur === parseFloat(v) ? ' on' : '') + '" style="flex:1" data-act="hrs" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div></div>';
  var pend = tops.filter(function (x) { return !dmap[x.id]; }), dn = tops.filter(function (x) { return dmap[x.id]; });
  h += '<h2>Areas of operation \u00b7 ' + esc(window.AREAS[s.rating].source.split(',')[0]) + '</h2><div class="card"><div class="chips">' + pend.map(function (x) {
    return '<button class="chip' + (d.areas.indexOf(x.id) >= 0 ? ' on' : '') + '" data-act="tChip" data-id="' + x.id + '">' + esc(x.name) + '</button>';
  }).join('') + '<button class="chip add" data-act="newTopic" data-rating="' + esc(s.rating) + '">+ Add topic</button>' + dn.map(function (x) {
    return '<div class="chip done">' + esc(x.name) + '<small>Done \u00b7 ' + L.show(dmap[x.id].date) + '</small></div>';
  }).join('') + '</div><a class="link" href="#/topics/' + encodeURIComponent(s.rating) + '">Edit topics</a></div>';
  h += '<label class="card">Notes (optional)<textarea data-in="notes">' + esc(d.notes) + '</textarea></label>';
  h += '<button class="btn block" data-act="saveLesson" data-id="' + id + '">Save lesson</button>';
  return h;
}
function vEndorse(id) {
  var s = byId(S.students, id); if (!s) return notFound();
  var d = draft(id, 'e'), recs = recordsOf(id);
  return topBar('#/s/' + id, 'Give endorsement', esc(s.name) + ' \u00b7 ' + esc(s.rating)) + '<div class="card"><label>Date given<input type="date" data-in="date" value="' + esc(d.date) + '"></label></div><div class="card">' + picker(s, d.ends, recs) + '</div><button class="btn block" data-act="saveEndorse" data-id="' + id + '">Save endorsements</button>';
}
async function vRecord(rid) {
  var r = byId(S.records, rid); if (!r) return notFound();
  var s = byId(S.students, r.studentId), def = defOf(r), st = L.status(def.validity, r, today()), photos = await photosFor(rid);
  var h = topBar('#/s/' + r.studentId, def.name, esc(farTag(def.far)) + ' \u00b7 ' + esc(s ? s.name : ''));
  h += '<div class="card"><label>Date given<input type="date" data-change="recGiven" data-id="' + rid + '" value="' + esc(r.givenDate) + '"></label>';
  if (def.validity && def.validity.from === 'training_date') h += '<label>Training date<input type="date" data-change="recTrain" data-id="' + rid + '" value="' + esc(r.trainingDate || r.givenDate) + '"></label>';
  if (st.kind !== 'none') { var k = st.kind === 'expired' ? 'bad' : st.kind === 'soon' ? 'warn' : 'ok'; h += '<div class="row between"><div class="cd-' + k + '" style="font-weight:700">' + esc(L.label(st)) + '</div><div class="sub13">Valid through ' + L.show(st.exp) + '</div></div>' + bar(st.pct, k === 'ok' ? '' : k) + (def.validity.verify ? '<div class="sub">This validity rule is flagged to verify against the regulation.</div>' : ''); }
  h += '<div class="sub13">Keep this record until ' + L.show(r.keepUntil) + ' (' + r.retentionYears + ' years)</div></div>';
  if (def.result) {
    var rs = r.result || {};
    h += '<form class="card" data-form="result" data-id="' + rid + '"><h2>Test result</h2><label>Outcome<select name="outcome"><option value=""' + (!rs.outcome ? ' selected' : '') + '>Not entered</option><option value="passed"' + (rs.outcome === 'passed' ? ' selected' : '') + '>Passed</option><option value="failed"' + (rs.outcome === 'failed' ? ' selected' : '') + '>Failed</option></select></label><label>Score (optional)<input type="text" name="score" value="' + esc(rs.score || '') + '"></label><label>Result date<input type="date" name="date" value="' + esc(rs.date || '') + '"></label>';
    if (rs.outcome === 'failed') h += '<div class="sub13">A retest needs its own endorsement (14 CFR 61.49).</div>';
    if (rs.outcome === 'passed' && rs.date && def.resultValidity) h += '<div class="sub13">Result valid for ' + def.resultValidity.value + ' calendar months (through ' + L.show(L.addMonths(rs.date, def.resultValidity.value)) + '). Verify this rule.</div>';
    h += '<button class="btn block" type="submit">Save result</button></form>';
  }
  h += '<div class="card"><h2>Photos</h2><div class="photos">' + photos.map(function (p) { return '<img alt="Logbook photo" data-act="bigPhoto" data-url="' + URL.createObjectURL(p.blob) + '" data-id="' + p.id + '" src="' + URL.createObjectURL(p.blob) + '">'; }).join('') + '</div>' + (photos.length ? '<div class="sub">Tap a photo to view or delete it.</div>' : '<div class="sub13">No photos yet.</div>') +
    '<div class="row"><button class="btn grow" data-act="pick" data-target="cam">Take photo</button><button class="ghost grow" data-act="pick" data-target="lib">Choose photo</button></div><input id="cam" type="file" accept="image/*" capture="environment" hidden data-change="photo" data-id="' + rid + '"><input id="lib" type="file" accept="image/*" hidden data-change="photo" data-id="' + rid + '"></div>';
  h += '<div class="card"><button class="ghost" data-act="dismiss" data-id="' + rid + '">' + (r.dismissed ? 'Count this endorsement again' : 'Mark as no longer needed') + '</button><button class="link red" data-act="delRecord" data-id="' + rid + '">Delete record</button></div>';
  return h;
}
function vTopics(rating) {
  if (RATINGS.indexOf(rating) < 0) return notFound();
  var tops = topicsFor(rating, true);
  return topBar('#/', 'Edit topics', esc(rating) + ' \u00b7 ' + esc(window.AREAS[rating].source)) + '<div class="card"><div class="list">' + tops.map(function (t) {
    return '<div class="item"><div class="grow"><div class="name">' + esc(t.name) + (t.hidden ? ' <span class="badge">Hidden</span>' : '') + (t.builtin ? '' : ' <span class="badge">Custom</span>') + '</div><div class="sub">' + esc(t.far || 'No FAR reference') + '</div></div><button class="link" data-act="editTopic" data-id="' + t.id + '">Edit</button>' + (t.builtin ? '<button class="link" data-act="hideTopic" data-id="' + t.id + '">' + (t.hidden ? 'Show' : 'Hide') + '</button>' : '<button class="link red" data-act="delTopic" data-id="' + t.id + '">Delete</button>') + '</div>';
  }).join('') + '</div></div><button class="btn block" data-act="newTopic" data-rating="' + esc(rating) + '" data-stay="1">Add topic</button><div class="sub13">Regulation topics can be renamed or hidden, not deleted. A topic you add is logged once like the others.</div>';
}
async function vBackup() {
  var persisted = null, est = null;
  try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); if (navigator.storage && navigator.storage.estimate) est = await navigator.storage.estimate(); } catch (e) { /* ignore */ }
  var np = 0; try { np = (await getAll('photos')).length; } catch (e) { /* ignore */ }
  return topBar('#/', 'Backup and data') + '<div class="card"><h2>Backup</h2><div class="sub13">Last backup: ' + (S.meta.lastBackup ? L.show(S.meta.lastBackup) : 'never') + '</div><div class="sub13">The backup file contains all students, lessons, endorsements and photos. In the share sheet choose Save to Files, then iCloud Drive.</div><button class="btn block" data-act="exportBackup">Export backup</button></div>' +
    '<div class="card"><h2>Import lessons from CSV</h2><div class="sub13">Add many lessons at once from a spreadsheet in a fixed format.</div><a class="ghost" href="#/import">Open import</a></div>' +
    '<div class="card"><h2>Restore</h2><div class="sub13">Restoring replaces everything on this device with the contents of the backup file.</div><button class="ghost" data-act="pick" data-target="imp">Choose backup file</button><input id="imp" type="file" hidden data-change="importFile"></div>' +
    '<div class="card"><h2>Exporting files</h2><label>Export action<select data-change="exportMode"><option value="download"' + (S.meta.exportMode === 'share' ? '' : ' selected') + '>Download the file</option><option value="share"' + (S.meta.exportMode === 'share' ? ' selected' : '') + '>Open the share sheet</option></select></label><div class="sub13">Download saves the file like any Safari download (look in the Files app under Downloads, or the folder chosen in Settings > Safari > Downloads). The share sheet lets you pick Save to Files or another app.</div></div>' +
    '<div class="card"><h2>This device</h2><div class="sub13">' + S.students.length + ' students, ' + S.lessons.length + ' lessons, ' + S.records.length + ' endorsement records, ' + np + ' photos</div><div class="sub13">Persistent storage: ' + (persisted === null ? 'unknown' : persisted ? 'granted' : 'not granted') + (est ? ' \u00b7 using ' + (est.usage / 1048576).toFixed(1) + ' MB' : '') + '</div><div class="sub13">Open the app from the Home Screen icon only. Safari and the Home Screen app keep separate data.</div></div>';
}
var notFound = function () { return topBar('#/') + '<div class="card">Not found.</div>'; };

/* ---------- actions ---------- */
async function addTopic(rating, stay) {
  var v = await formDialog('Add topic', [{ name: 'name', label: 'Topic name', required: true }, { name: 'far', label: 'FAR reference (optional)', placeholder: 'e.g. 61.107(b)(1)(iv)' }]); if (!v) return;
  var order = topicsFor(rating, true).reduce(function (m, t) { return Math.max(m, t.order); }, -1) + 1;
  if (await commit([{ s: 'topics', v: { id: 'c-' + uid(), rating: rating, name: v.name, far: v.far, builtin: false, hidden: false, order: order } }])) render(true);
}
async function saveLesson(id) {
  var s = byId(S.students, id), d = draft(id), hrs = String(d.hours).trim() === '' ? 0 : parseFloat(String(d.hours).replace(',', '.'));
  if (!L.isDate(d.date)) return toast('Enter a valid date');
  if (isNaN(hrs) || hrs < 0 || hrs > 24) return toast('Enter hours like 1.2');
  if (!d.areas.length) return toast('Select at least one area of operation');
  hrs = Math.round(hrs * 10) / 10;
  var before = progress(s), lid = uid(), tops = topicsFor(s.rating);
  var areas = d.areas.map(function (tid) { var t = byId(tops, tid); return { id: t.id, name: t.name, far: t.far }; });
  var lesson = { id: lid, studentId: id, date: d.date, type: d.type, durationHr: hrs, areas: areas, notes: d.notes.trim(), createdAt: Date.now() };
  var s2 = Object.assign({}, s, { areaDone: Object.assign({}, s.areaDone) }); areas.forEach(function (a) { s2.areaDone[a.id] = { date: d.date, lessonId: lid }; });
  if (!(await commit([{ s: 'lessons', v: lesson }, { s: 'students', v: s2 }]))) return;
  delete drafts['l' + id];
  location.hash = '#/s/' + id; toast('Lesson saved');
  var after = progress(byId(S.students, id)); if (after.total && after.done === after.total && before.done < before.total) await note('All ' + after.total + ' areas of operation are now logged for ' + s.name + '. Review the remaining endorsements.');
}
async function saveEndorse(id) {
  var d = draft(id, 'e');
  if (!L.isDate(d.date)) return toast('Enter a valid date'); if (!d.ends.length) return toast('Select at least one endorsement');
  var recs = d.ends.map(function (eid) { return mkRecord(id, CATBY[eid], d.date, null); });
  if (!(await commit(recs.map(function (r) { return { s: 'records', v: r }; })))) return;
  delete drafts['e' + id]; location.hash = '#/s/' + id; toast('Endorsement saved');
}
async function exportBackup() {
  var photos = await getAll('photos'), out = { app: 'cfi-log', version: 1, exportedAt: new Date().toISOString(), students: S.students, lessons: S.lessons, records: S.records, topics: S.topics, photos: [] };
  for (var i = 0; i < photos.length; i++) out.photos.push({ id: photos[i].id, recordId: photos[i].recordId, createdAt: photos[i].createdAt, data: await dataURL(photos[i].blob) });
  var res = await saveFile('cfi-log-backup-' + today() + '.json', new Blob([JSON.stringify(out)], { type: 'application/json' }));
  if (res !== 'cancelled') { S.meta.lastBackup = today(); await batch([{ s: 'meta', v: S.meta }]); toast(res === 'shared' ? 'Backup shared' : 'Backup downloaded'); render(true); }
}
async function importBackup(file) {
  var o; try { o = JSON.parse((await file.text()).replace(/^\uFEFF/, '').trim()); } catch (e) { return note('That file could not be read as a backup. Pick the .json file made by Export backup in this app.'); }
  if (!o || o.app !== 'cfi-log' || !Array.isArray(o.students) || !Array.isArray(o.lessons) || !Array.isArray(o.records) || !Array.isArray(o.topics)) return note('That file is not a backup from this app.');
  if (!(await ask('Replace everything on this device with this backup?\n' + o.students.length + ' students, ' + o.lessons.length + ' lessons, ' + o.records.length + ' endorsement records, ' + (o.photos || []).length + ' photos.', 'Replace', true))) return;
  var ops = ['students', 'lessons', 'records', 'photos', 'topics', 'meta'].map(function (s) { return { s: s, clear: true }; });
  o.students.forEach(function (v) { ops.push({ s: 'students', v: v }); }); o.lessons.forEach(function (v) { ops.push({ s: 'lessons', v: v }); });
  o.records.forEach(function (v) { ops.push({ s: 'records', v: v }); }); o.topics.forEach(function (v) { ops.push({ s: 'topics', v: v }); });
  (o.photos || []).forEach(function (p) { ops.push({ s: 'photos', v: { id: p.id, recordId: p.recordId, studentId: p.studentId, createdAt: p.createdAt, blob: blobFromDataURL(p.data) } }); });
  ops.push({ s: 'meta', v: { id: 'meta', lastBackup: String(o.exportedAt || today()).slice(0, 10) } });
  if (await commit(ops)) { await migrate(); toast('Backup restored'); location.hash = '#/'; render(); }
}
async function exportCsv(id) {
  var s = byId(S.students, id), les = S.lessons.filter(function (l) { return l.studentId === id; });
  if (!les.length) return toast('No lessons to export');
  var r = await saveFile('lesson-log-' + slug(s.name) + '-' + today() + '.csv', new Blob([L.buildCsv(les)], { type: 'text/csv' })); if (r !== 'cancelled') toast(r === 'shared' ? 'CSV ready' : 'CSV downloaded');
}
async function exportEndCsv(id) {
  var s = byId(S.students, id), recs = recordsOf(id);
  if (!recs.length) return toast('No endorsements to export');
  var r = await saveFile('endorsements-' + slug(s.name) + '-' + today() + '.csv', new Blob([L.buildEndorsementCsv(recs, defOf)], { type: 'text/csv' })); if (r !== 'cancelled') toast(r === 'shared' ? 'CSV ready' : 'CSV downloaded');
}
function slug(n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'student'; }
async function act(el) {
  var a = el.dataset.act, id = el.dataset.id, sid;
  if (a === 'tChip' || a === 'tEnd') {
    var m = /^#\/s\/([^/]+)\/(log|endorse)/.exec(location.hash); if (!m) return; var d = m[2] === 'log' ? draft(m[1]) : draft(m[1], 'e'), arr = a === 'tChip' ? d.areas : d.ends, i = arr.indexOf(id);
    if (i >= 0) arr.splice(i, 1); else arr.push(id); return render(true);
  }
  if (a === 'newTopic') return addTopic(el.dataset.rating, el.dataset.stay);
  if (a === 'hrs') { var m3 = /^#\/s\/([^/]+)\/log/.exec(location.hash); if (m3) { draft(m3[1]).hours = el.dataset.v; render(true); } return; }
  if (a === 'editStudent') {
    var st0 = byId(S.students, id), v0 = await formDialog('Edit student', [{ name: 'name', label: 'Name', value: st0.name, required: true }, { name: 'contact', label: 'Phone or email (optional)', value: st0.contact }, { name: 'notes', label: 'Notes (optional)', value: st0.notes }]); if (!v0) return;
    if (await commit([{ s: 'students', v: Object.assign({}, st0, { name: v0.name, contact: v0.contact, notes: v0.notes }) }])) render(true); return;
  }
  if (a === 'toggleOther') { ui.other[id] = !ui.other[id]; return render(true); }
  if (a === 'focusAdd') { var af = document.querySelector('form[data-form="addStudent"]'); if (af) { af.scrollIntoView({ behavior: 'smooth', block: 'center' }); af.elements.name.focus(); } return; }
  if (a === 'importTemplate') return downloadTemplate();
  if (a === 'importRef') return downloadReference();
  if (a === 'saveLesson') return saveLesson(id);
  if (a === 'saveEndorse') return saveEndorse(id);
  if (a === 'csv') return exportCsv(id);
  if (a === 'csvEnd') return exportEndCsv(id);
  if (a === 'exportBackup') return exportBackup();
  if (a === 'pick') { var inp = document.getElementById(el.dataset.target); if (inp) inp.click(); return; }
  if (a === 'delStudent') {
    var s = byId(S.students, id);
    if (!(await ask('Delete ' + s.name + ' and all their lessons, endorsement records and photos?\nRecords may need to be kept for at least 3 years (14 CFR 61.189). Export a CSV and a backup first.', 'Delete', true))) return;
    var ops = [{ s: 'students', del: id }]; S.lessons.filter(function (l) { return l.studentId === id; }).forEach(function (l) { ops.push({ s: 'lessons', del: l.id }); });
    for (var r of recordsOf(id)) { ops.push({ s: 'records', del: r.id }); (await photosFor(r.id)).forEach(function (p) { ops.push({ s: 'photos', del: p.id }); }); }
    if (await commit(ops)) { location.hash = '#/'; }
    return;
  }
  if (a === 'delLesson') {
    var l = byId(S.lessons, id); if (!(await ask('Delete this lesson? Areas logged in it become "not yet" again.', 'Delete', true))) return;
    var st = byId(S.students, l.studentId), s2 = Object.assign({}, st, { areaDone: Object.assign({}, st.areaDone) });
    Object.keys(s2.areaDone).forEach(function (k) { if (s2.areaDone[k].lessonId === id) delete s2.areaDone[k]; });
    if (await commit([{ s: 'lessons', del: id }, { s: 'students', v: s2 }])) render(true); return;
  }
  if (a === 'editTopic') {
    var tp = byId(S.topics, id), v = await formDialog('Edit topic', [{ name: 'name', label: 'Topic name', value: tp.name, required: true }, { name: 'far', label: 'FAR reference', value: tp.far }]); if (!v) return;
    if (await commit([{ s: 'topics', v: Object.assign({}, tp, { name: v.name, far: v.far }) }])) render(true); return;
  }
  if (a === 'hideTopic') { var tp2 = byId(S.topics, id); if (await commit([{ s: 'topics', v: Object.assign({}, tp2, { hidden: !tp2.hidden }) }])) render(true); return; }
  if (a === 'delTopic') {
    var tp3 = byId(S.topics, id), used = S.students.filter(function (x) { return x.areaDone && x.areaDone[id]; }).length;
    if (!(await ask('Delete "' + tp3.name + '"?' + (used ? '\n' + used + ' student(s) have it logged; their progress count will change. Past lessons keep the text.' : ''), 'Delete', true))) return;
    if (await commit([{ s: 'topics', del: id }])) render(true); return;
  }
  if (a === 'dismiss') { var r1 = byId(S.records, id); if (await commit([{ s: 'records', v: Object.assign({}, r1, { dismissed: !r1.dismissed }) }])) render(true); return; }
  if (a === 'delRecord') {
    var r2 = byId(S.records, id), msg = 'Delete this endorsement record and its photos?';
    if (r2.keepUntil > today()) msg += '\nIt should be kept until ' + L.show(r2.keepUntil) + '.';
    if (!(await ask(msg, 'Delete', true))) return; sid = r2.studentId;
    var ops2 = [{ s: 'records', del: id }]; (await photosFor(id)).forEach(function (p) { ops2.push({ s: 'photos', del: p.id }); });
    if (await commit(ops2)) location.hash = '#/s/' + sid; return;
  }
  if (a === 'bigPhoto') {
    var dlg = overlay('<img class="big" alt="Logbook photo" src="' + el.dataset.url + '"><div class="row between"><button class="link red" data-x="del">Delete photo</button><button class="btn" data-x="close">Close</button></div>');
    dlg.addEventListener('click', async function (e) { var x = e.target.closest('[data-x]'); if (!x) return; dlg.remove(); if (x.dataset.x === 'del' && await ask('Delete this photo?', 'Delete', true)) { await batch([{ s: 'photos', del: el.dataset.id }]); render(true); } });
  }
}
async function changed(el) {
  var c = el.dataset.change, id = el.dataset.id;
  if (c === 'rating') { var s = byId(S.students, id); if (await commit([{ s: 'students', v: Object.assign({}, s, { rating: el.value }) }])) render(true); return; }
  if (c === 'recGiven' || c === 'recTrain') {
    if (!L.isDate(el.value)) return toast('Enter a valid date'); var r = byId(S.records, id), n = Object.assign({}, r);
    if (c === 'recGiven') { n.givenDate = el.value; n.keepUntil = L.addYears(el.value, r.retentionYears || 3); if (r.trainingDate === r.givenDate) n.trainingDate = el.value; } else n.trainingDate = el.value;
    if (await commit([{ s: 'records', v: n }])) render(true); return;
  }
  if (c === 'photo') {
    var f = el.files && el.files[0]; if (!f) return; var r3 = byId(S.records, id), blob = await compress(f);
    try { await batch([{ s: 'photos', v: { id: uid(), recordId: id, studentId: r3.studentId, createdAt: Date.now(), blob: blob } }]); toast('Photo saved'); render(true); } catch (e) { note('Could not save the photo: ' + e.message); } return;
  }
  if (c === 'exportMode') { S.meta.exportMode = el.value; await batch([{ s: 'meta', v: S.meta }]); toast('Saved'); return; }
  if (c === 'importCsv') { var f3 = el.files && el.files[0]; if (f3) runImport(f3); return; }
  if (c === 'importFile') { var f2 = el.files && el.files[0]; if (f2) importBackup(f2); }
}

function vImport() {
  return topBar('#/', 'Import records') + '<div class="card"><h2>Standard format</h2><div class="sub13">One row per lesson or endorsement. The first row is the header. Save the sheet as CSV (UTF-8).</div><div class="sub13 pre">Student, Rating, Date, Hours, Type, Areas, Endorsements, Notes</div><div class="sub13">Student and Date are required. Date is YYYY-MM-DD. Hours is like 1.2. Type is Ground or Flight. Rating (PPL, Instrument or CPL) is only needed for a student who is not in the app yet. Several Areas or Endorsements go in one cell separated by semicolons. A row with Areas becomes a lesson. Endorsements become separate endorsement records dated that day.</div><button class="ghost" data-act="importTemplate">Download template</button><button class="ghost" data-act="importRef">Download reference list</button></div>' +
    '<div class="card"><h2>Exported lesson log</h2><div class="sub13">A CSV exported from this app (Date, Training content, Signature) can be imported too. The app asks which student it belongs to.</div></div>' +
    '<div class="card"><h2>Import</h2><div class="sub13">You see a summary before anything is saved. Rows with problems are skipped, and rows already in the app are skipped as duplicates.</div><button class="btn" data-act="pick" data-target="impcsv">Choose CSV file</button><input id="impcsv" type="file" hidden data-change="importCsv"></div>';
}
function csvLine(a) { return a.map(L.csvCell).join(','); }
async function downloadTemplate() {
  var rows = [['Student', 'Rating', 'Date', 'Hours', 'Type', 'Areas', 'Endorsements', 'Notes'],
    ['Sample Student', 'PPL', '2026-01-15', '1.0', 'Ground', 'Preflight preparation; Preflight procedures', 'Pre-solo aeronautical knowledge test', 'Example row, delete me'],
    ['Sample Student', '', '2026-01-22', '1.5', 'Flight', '61.107(b)(1)(viii)', '', '']];
  await saveFile('lesson-import-template.csv', new Blob(['\uFEFF' + rows.map(csvLine).join('\r\n') + '\r\n'], { type: 'text/csv' }));
}
async function downloadReference() {
  var rows = [['Kind', 'Rating', 'Name', 'FAR tag', 'Id']];
  S.topics.slice().sort(function (a, b) { return RATINGS.indexOf(a.rating) - RATINGS.indexOf(b.rating) || a.order - b.order; }).forEach(function (t) { rows.push(['Area', t.rating, t.name, t.far || '', t.id]); });
  CAT.forEach(function (e) { rows.push(['Endorsement', e.ratings.join(' / '), e.name, farTag(e.far), e.id]); });
  await saveFile('lesson-import-reference.csv', new Blob(['\uFEFF' + rows.map(csvLine).join('\r\n') + '\r\n'], { type: 'text/csv' }));
}
function pickStudent(msg) {
  return new Promise(function (res) {
    var opts = S.students.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (st) { return '<option value="' + st.id + '">' + esc(st.name) + ' (' + esc(st.rating) + ')</option>'; }).join('');
    var d = overlay('<p>' + esc(msg) + '</p><label>Student<select>' + opts + '</select></label><div class="row" style="justify-content:flex-end"><button class="ghost" data-v="0">Cancel</button><button class="btn" data-v="1">Continue</button></div>');
    d.addEventListener('click', function (e) { var v = e.target.closest('[data-v]'); if (!v) return; var id = d.querySelector('select').value; d.remove(); res(v.dataset.v === '1' ? byId(S.students, id) : null); });
  });
}
async function runImport(file) {
  var text;
  try {
    if (file.arrayBuffer) { var dec = L.decodeText(new Uint8Array(await file.arrayBuffer())); if (dec.kind === 'zip') return note('This is an Excel or Numbers file, not a CSV.\nExcel: File > Save As > CSV UTF-8.\nNumbers: File > Export To > CSV.'); text = dec.text; } else text = await file.text();
  } catch (e) { return note('Could not read that file.'); }
  var rows = L.parseCsv(text), ctx = { students: S.students, topics: S.topics, catalog: CAT }, plan = L.planImport(rows, ctx);
  if (plan.needStudent) {
    if (!S.students.length) return note('This file has no Student column, so it needs a student to import into. Add the student first, then import the file again.');
    var chosen = await pickStudent('This file has no Student column (it looks like a log exported from this app). Import its ' + plan.count + ' row(s) into which student?');
    if (!chosen) return; plan = L.planImport(rows, ctx, { student: chosen });
  }
  if (plan.fatal) return note(plan.fatal);
  var byName = {}, lKeys = {}, rKeys = {}, seenL = {}, seenR = {}, good = [], dups = 0;
  var areaKey = function (date, ids) { return date + '|' + ids.slice().sort().join(','); };
  S.students.forEach(function (st) { byName[st.name.toLowerCase()] = st; lKeys[st.id] = {}; rKeys[st.id] = {}; });
  S.lessons.forEach(function (l) { if (lKeys[l.studentId]) lKeys[l.studentId][areaKey(l.date, (l.areas || []).map(function (a) { return a.id; }))] = 1; });
  S.records.forEach(function (r) { if (rKeys[r.studentId]) rKeys[r.studentId][r.endorsementId + '|' + r.givenDate] = 1; });
  plan.rows.forEach(function (r) {
    var nk = r.name.toLowerCase(), st = byName[nk], lk = areaKey(r.date, r.areaIds);
    var newLesson = r.areaIds.length > 0 && !(st && lKeys[st.id][lk]) && !seenL[nk + '|' + lk];
    var newEnds = r.endIds.filter(function (eid) { var k = eid + '|' + r.date; return !(st && rKeys[st.id][k]) && !seenR[nk + '|' + k]; });
    if (!newLesson && !newEnds.length) { dups++; return; }
    if (newLesson) seenL[nk + '|' + lk] = 1; newEnds.forEach(function (eid) { seenR[nk + '|' + eid + '|' + r.date] = 1; });
    good.push({ r: r, newLesson: newLesson, newEnds: newEnds });
  });
  var nl = good.filter(function (g) { return g.newLesson; }).length, ne = good.reduce(function (n, g) { return n + g.newEnds.length; }, 0);
  var newNames = good.filter(function (g) { return g.r.isNew; }).map(function (g) { return g.r.name; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
  var msg = nl + ' lesson(s) and ' + ne + ' endorsement record(s) will be added' + (newNames.length ? ', including ' + newNames.length + ' new student(s): ' + newNames.join(', ') : '') + '.';
  if (dups) msg += '\n' + dups + ' duplicate row(s) skipped.';
  if (plan.errors.length) msg += '\n' + plan.errors.length + ' row(s) have problems and are skipped:\n' + plan.errors.slice(0, 5).map(function (e) { return 'Row ' + e.row + ': ' + e.msg; }).join('\n') + (plan.errors.length > 5 ? '\n\u2026and ' + (plan.errors.length - 5) + ' more' : '');
  if (!good.length) return note(msg + '\nNothing to import.');
  if (!(await ask(msg, 'Import'))) return;
  var studs = {}, ops = [], t0 = Date.now();
  S.students.forEach(function (st) { studs[st.name.toLowerCase()] = Object.assign({}, st, { areaDone: Object.assign({}, st.areaDone) }); });
  good.forEach(function (g, i) {
    var r = g.r, k = r.name.toLowerCase(), st = studs[k];
    if (!st) st = studs[k] = { id: uid(), name: r.name, rating: r.rating, areaDone: {}, createdAt: t0 + i };
    if (g.newLesson) {
      var lid = uid(), areas = r.areaIds.map(function (tid) { var t = byId(S.topics, tid); return { id: t.id, name: t.name, far: t.far }; });
      areas.forEach(function (a) { var c = st.areaDone[a.id]; if (!c || r.date < c.date) st.areaDone[a.id] = { date: r.date, lessonId: lid }; });
      ops.push({ s: 'lessons', v: { id: lid, studentId: st.id, date: r.date, type: r.type === 'Flight' ? 'Flight' : 'Ground', durationHr: r.hours, areas: areas, notes: r.notes, createdAt: t0 + i } });
    }
    g.newEnds.forEach(function (eid) { ops.push({ s: 'records', v: mkRecord(st.id, CATBY[eid], r.date, null) }); });
  });
  Object.keys(studs).forEach(function (k) { ops.push({ s: 'students', v: studs[k] }); });
  if (await commit(ops)) { toast(nl + ' lesson(s), ' + ne + ' endorsement(s) imported'); location.hash = '#/'; render(); }
}

/* ---------- routing and events ---------- */
async function render(keep) {
  var y = window.scrollY;
  var p = (location.hash || '#/').slice(1).split('/').filter(Boolean).map(decodeURIComponent), html;
  try {
    if (!p.length) html = vHome(); else if (p[0] === 's' && p.length === 2) html = vStudent(p[1]); else if (p[0] === 's' && p[2] === 'log') html = vLog(p[1]);
    else if (p[0] === 's' && p[2] === 'endorse') html = vEndorse(p[1]); else if (p[0] === 'r') html = await vRecord(p[1]); else if (p[0] === 'topics') html = vTopics(p[1]);
    else if (p[0] === 'backup') html = await vBackup(); else if (p[0] === 'import') html = vImport(); else html = notFound();
  } catch (e) { html = '<div class="card"><b>Something went wrong</b><div class="sub13">' + esc(e && e.message) + '</div><a class="link" href="#/">Home</a></div>'; }
  app.innerHTML = html;
  if (keep && lastHash === location.hash) window.scrollTo(0, y); else window.scrollTo(0, 0);
  lastHash = location.hash;
}
app.addEventListener('click', function (e) { var el = e.target.closest('[data-act]'); if (el) { e.preventDefault(); act(el); } });
app.addEventListener('change', function (e) { var el = e.target; if (el.dataset.change) changed(el); else if (el.dataset.in) onInput(el, true); });
app.addEventListener('input', function (e) { var el = e.target; if (el.dataset.in) onInput(el, false); });
app.addEventListener('toggle', function (e) { var d = e.target; if (d.tagName === 'DETAILS' && d.dataset.cat) openCats[d.dataset.cat] = d.open; }, true);
function onInput(el) {
  var m = /^#\/s\/([^/]+)\/(log|endorse)/.exec(location.hash); if (!m) return; var d = m[2] === 'log' ? draft(m[1]) : draft(m[1], 'e'); d[el.dataset.in] = el.value;
}
app.addEventListener('submit', async function (e) {
  var f = e.target; if (!f.dataset.form) return; e.preventDefault();
  if (f.dataset.form === 'addStudent') {
    var name = f.elements.name.value.trim(); if (!name) return;
    if (await commit([{ s: 'students', v: { id: uid(), name: name, rating: f.elements.rating.value, areaDone: {}, createdAt: Date.now() } }])) render();
  } else if (f.dataset.form === 'result') {
    var r = byId(S.records, f.dataset.id), date = f.elements.date.value; if (date && !L.isDate(date)) return toast('Enter a valid date');
    var res = f.elements.outcome.value ? { outcome: f.elements.outcome.value, score: f.elements.score.value.trim(), date: date } : null;
    if (await commit([{ s: 'records', v: Object.assign({}, r, { result: res }) }])) { toast('Result saved'); render(true); }
  }
});
window.addEventListener('hashchange', function () { render(); });
document.addEventListener('visibilitychange', function () { if (!document.hidden) render(true); });

(async function init() {
  try {
    if (!window.indexedDB) throw new Error('This browser does not support local storage (IndexedDB).');
    db = await openDB(); await load(); await seed(); await migrate();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
    await render();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () { /* optional */ });
  } catch (e) { app.innerHTML = '<div class="card"><b>The app could not start</b><div class="sub13">' + esc(e && e.message) + '</div></div>'; }
})();
})();
