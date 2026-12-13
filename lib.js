/* Pure helpers: dates, countdowns, alerts, CSV. No DOM, no storage. */
(function (root) {
  'use strict';
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function parse(d) { var p = d.split('-').map(Number); return { y: p[0], m: p[1], d: p[2] }; }
  function fmt(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function toUTC(d) { var p = parse(d); return Date.UTC(p.y, p.m - 1, p.d); }
  function daysBetween(a, b) { return Math.round((toUTC(b) - toUTC(a)) / 86400000); }
  function addDays(d, n) { var t = new Date(toUTC(d) + n * 86400000); return fmt(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function addMonths(d, n) {
    var p = parse(d), t = p.y * 12 + (p.m - 1) + n, y = Math.floor(t / 12), m = t % 12 + 1;
    return fmt(y, m, Math.min(p.d, dim(y, m)));
  }
  function addYears(d, n) { return addMonths(d, 12 * n); }
  function todayStr(now) { var x = now || new Date(); return fmt(x.getFullYear(), x.getMonth() + 1, x.getDate()); }
  function isDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    var p = parse(s);
    return p.m >= 1 && p.m <= 12 && p.d >= 1 && p.d <= dim(p.y, p.m);
  }
  function show(d) { if (!d) return ''; var p = parse(d); return MONTHS[p.m - 1] + ' ' + p.d + ', ' + p.y; }

  /* validity: {type:'days',value,from} | {type:'calendarMonths',value} | other = no expiry.
     Last valid day = given/training date + N days, or given date + N months (conservative). */
  function baseDate(validity, rec) {
    return validity.from === 'training_date' ? (rec.trainingDate || rec.givenDate) : rec.givenDate;
  }
  function expiryDate(validity, rec) {
    if (!validity) return null;
    if (validity.type === 'days') return addDays(baseDate(validity, rec), validity.value);
    if (validity.type === 'calendarMonths') return addMonths(rec.givenDate, validity.value);
    return null;
  }
  function status(validity, rec, today, soonDays) {
    soonDays = soonDays == null ? 14 : soonDays;
    var exp = expiryDate(validity, rec);
    if (!exp) return { kind: 'none' };
    var start = validity.type === 'days' ? baseDate(validity, rec) : rec.givenDate;
    var left = daysBetween(today, exp), total = Math.max(1, daysBetween(start, exp));
    var pct = Math.max(0, Math.min(100, Math.round((total - left) / total * 100)));
    return { kind: left < 0 ? 'expired' : (left <= soonDays ? 'soon' : 'ok'), left: left, exp: exp, pct: pct };
  }
  function label(st) {
    if (st.kind === 'none') return '';
    if (st.left < 0) { var n = -st.left; return 'Expired ' + n + (n === 1 ? ' day' : ' days') + ' ago'; }
    if (st.left === 0) return 'Last valid day today';
    return st.left + (st.left === 1 ? ' day left' : ' days left');
  }

  var SERIES = { 'solo-initial': 'solo', 'solo-renewal': 'solo' };
  function seriesOf(id) { return SERIES[id] || id; }
  function latestBySeries(records) {
    var m = {};
    records.forEach(function (r) {
      if (r.dismissed) return;
      var k = seriesOf(r.endorsementId), c = m[k];
      if (!c || r.givenDate > c.givenDate || (r.givenDate === c.givenDate && (r.createdAt || 0) > (c.createdAt || 0))) m[k] = r;
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  /* defOf(record) -> catalog definition. Returns sorted list of attention items. */
  function alertsFor(records, defOf, today) {
    var out = [];
    latestBySeries(records).forEach(function (r) {
      var def = defOf(r); if (!def || !def.validity) return;
      var st = status(def.validity, r, today);
      if (st.kind === 'expired') out.push({ kind: 'expired', rec: r, left: st.left, text: def.name + ' \u00b7 ' + label(st).toLowerCase() });
      else if (st.kind === 'soon') out.push({ kind: 'soon', rec: r, left: st.left, text: def.name + ' \u00b7 ' + label(st) });
    });
    records.forEach(function (r) {
      if (r.dismissed) return;
      var def = defOf(r);
      if (def && def.result && !(r.result && r.result.outcome)) out.push({ kind: 'result', rec: r, left: 9999, text: def.name + ' \u00b7 result missing' });
    });
    var rank = { expired: 0, result: 1, soon: 2 };
    return out.sort(function (a, b) { return rank[a.kind] - rank[b.kind] || a.left - b.left; });
  }

  function csvCell(s) { s = String(s == null ? '' : s); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function tag(far) { return (Array.isArray(far) ? far : [far]).filter(Boolean).map(function (f) { return String(f).replace(/^14 CFR /, ''); }).join('; '); }
  function lessonContent(lesson) {
    var parts = [];
    (lesson.areas || []).forEach(function (a) { var t = tag(a.far); parts.push(a.name + (t ? ' [' + t + ']' : '')); });
    (lesson.endorsements || []).forEach(function (e) { var t = tag(e.far); parts.push('Endorsement: ' + e.name + (t ? ' [' + t + ']' : '')); });
    return parts.join('; ');
  }
  function buildCsv(lessons) {
    var rows = [['Date', 'Training content', 'Signature']];
    lessons.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.createdAt || 0) - (b.createdAt || 0); })
      .forEach(function (l) { rows.push([l.date, lessonContent(l), '']); });
    return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  var L_isDate = isDate;
  /* ---- CSV import ---- */
  function detectDelimiter(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var counts = { ',': 0, ';': 0, '\t': 0 }, q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (c === '"') q = !q; else if (!q && (c === '\n' || c === '\r')) { if (counts[',']+counts[';']+counts['\t']) break; }
      else if (!q && counts[c] !== undefined) counts[c]++;
    }
    return counts[';'] > counts[','] && counts[';'] >= counts['\t'] ? ';' : counts['\t'] > counts[','] ? '\t' : ',';
  }
  function decodeText(b) {
    if (b.length > 1 && b[0] === 0x50 && b[1] === 0x4B) return { kind: 'zip', text: '' };
    if (b.length > 1 && b[0] === 0xFF && b[1] === 0xFE) return { text: new TextDecoder('utf-16le').decode(b.subarray(2)) };
    if (b.length > 1 && b[0] === 0xFE && b[1] === 0xFF) return { text: new TextDecoder('utf-16be').decode(b.subarray(2)) };
    try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(b) }; } catch (e) { /* not UTF-8 */ }
    try { return { text: new TextDecoder('gb18030').decode(b) }; } catch (e) { /* fall through */ }
    return { text: new TextDecoder('windows-1252').decode(b) };
  }
  function parseCsv(text, delim) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    delim = delim || detectDelimiter(text);
    var rows = [], row = [], f = '', q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === delim) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = []; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
  }
  var RATING_ALIAS = { ppl: 'PPL', private: 'PPL', instrument: 'Instrument', ifr: 'Instrument', cpl: 'CPL', commercial: 'CPL' };
  var lc = function (x) { return String(x == null ? '' : x).trim().toLowerCase(); };
  function splitTop(s) {
    var out = [], b = 0, f = '', i, c;
    for (i = 0; i < s.length; i++) { c = s[i]; if (c === '[') b++; else if (c === ']' && b > 0) b--; if (c === ';' && b === 0) { out.push(f); f = ''; } else f += c; }
    out.push(f); return out.map(function (t) { return t.trim(); }).filter(Boolean);
  }
  function tokenOf(t) { var tm = /\s*\[([^\]]*)\]\s*$/.exec(t); return { name: (tm ? t.slice(0, tm.index) : t).trim(), tag: tm ? tm[1].trim() : '' }; }
  function splitContent(text) {
    var a = [], e = [];
    splitTop(text).forEach(function (t) { var m = /^endorsement:\s*([\s\S]*)$/i.exec(t); if (m) e.push(tokenOf(m[1])); else a.push(tokenOf(t)); });
    return { areas: a, ends: e };
  }
  function farKey(f) { return (Array.isArray(f) ? f : [f]).filter(Boolean).map(function (x) { return String(x).replace(/^14 CFR /, ''); }).join('; '); }
  function matchEnd(tok, rating, catalog) {
    var k = lc(tok.name), c = catalog.filter(function (e) { return lc(e.id) === k || lc(e.name) === k; });
    if (!c.length) return null;
    var byTag = c.filter(function (e) { return tok.tag && lc(farKey(e.far)) === lc(tok.tag); }); if (byTag.length) c = byTag;
    c = c.filter(function (e) { return !e.ratings || e.ratings.indexOf(rating) >= 0; });
    return c.length ? c[0].id : null;
  }
  /* ctx: {students:[{name,rating}], topics:[{id,rating,name,far}], catalog:[{id,name,ratings?,far?}]}.
     opts.student {name,rating} is needed for files without a Student column (this app's own CSV export).
     Returns {fatal} | {needStudent} | {rows, errors}. */
  function planImport(rows, ctx, opts) {
    opts = opts || {};
    if (!rows.length) return { fatal: 'The file is empty.' };
    var head = rows[0].map(lc), col = {};
    var ALIAS = { student: ['student', 'name', '学生', '姓名'], rating: ['rating', '等级'], date: ['date', '日期'], hours: ['hours', 'hour', 'hr', '时长', '小时'], type: ['type', '类型'], areas: ['areas', 'area', '科目', '训练科目'], endorsements: ['endorsements', 'endorsement', '背书'], notes: ['notes', 'note', '备注'], content: ['training content', 'content'] };
    Object.keys(ALIAS).forEach(function (k) { col[k] = -1; ALIAS[k].some(function (a) { var i = head.indexOf(a); if (i >= 0) { col[k] = i; return true; } return false; }); });
    var exportMode = col.student < 0 && col.date >= 0 && col.content >= 0;
    if (exportMode && !(opts.student && opts.student.name)) return { needStudent: true, count: rows.length - 1 };
    if (!exportMode && (col.student < 0 || col.date < 0)) return { fatal: 'The header row must contain at least the columns Student and Date.\nColumns found: ' + (rows[0].map(function (x) { return String(x).trim(); }).filter(Boolean).slice(0, 8).join(' | ') || '(none)') + '\nDownload the template to see the format.' };
    var known = {}, errors = [], out = [];
    ctx.students.forEach(function (s) { known[lc(s.name)] = s.rating; });
    var get = function (r, k) { return col[k] >= 0 && r[col[k]] != null ? String(r[col[k]]).trim() : ''; };
    rows.slice(1).forEach(function (r, idx) {
      var n = idx + 1, problems = [], name = exportMode ? opts.student.name : get(r, 'student'), date = get(r, 'date'), key = lc(name), isNew = false, rating = known[key];
      if (!name) problems.push('Student is empty');
      if (!L_isDate(date)) problems.push('Date must be YYYY-MM-DD');
      if (name && !rating) {
        var rr = RATING_ALIAS[lc(exportMode ? opts.student.rating : get(r, 'rating'))];
        if (!rr) problems.push('New student "' + name + '" needs Rating (PPL, Instrument or CPL)'); else { rating = rr; isNew = true; }
      }
      var hoursText = get(r, 'hours').replace(',', '.'), hours = 0;
      if (hoursText) { hours = parseFloat(hoursText); if (isNaN(hours) || hours < 0 || hours > 24) problems.push('Hours must be a number like 1.2'); else hours = Math.round(hours * 10) / 10; }
      var tl = lc(get(r, 'type')), type = tl === 'flight' ? 'Flight' : (tl === '' || tl === 'ground') ? 'Ground' : null;
      if (!type) problems.push('Type must be Ground or Flight');
      var at, et;
      if (exportMode) { var sc = splitContent(get(r, 'content')); at = sc.areas; et = sc.ends; if (!sc.areas.length && sc.ends.length) type = 'Endorsement'; }
      else { at = splitTop(get(r, 'areas')).map(tokenOf); et = splitTop(get(r, 'endorsements')).map(tokenOf); }
      var areaIds = [], endIds = [];
      if (rating) at.forEach(function (t) {
        var m = ctx.topics.filter(function (x) { return x.rating === rating && (lc(x.name) === lc(t.name) || (t.tag && lc(x.far) === lc(t.tag)) || lc(x.far) === lc(t.name)); })[0];
        if (m) { if (areaIds.indexOf(m.id) < 0) areaIds.push(m.id); } else problems.push('Unknown area "' + t.name + '" for ' + rating);
      });
      et.forEach(function (t) { var id = matchEnd(t, rating, ctx.catalog); if (id) { if (endIds.indexOf(id) < 0) endIds.push(id); } else problems.push('Unknown endorsement "' + t.name + '"'); });
      if (!areaIds.length && !endIds.length && !problems.length) problems.push('Nothing to record: no Areas and no Endorsements');
      if (problems.length) { errors.push({ row: n, msg: problems.join('; ') }); return; }
      if (isNew) known[key] = rating;
      out.push({ row: n, name: name, rating: rating, isNew: isNew, date: date, hours: hours, type: type, areaIds: areaIds, endIds: endIds, notes: get(r, 'notes') });
    });
    return { rows: out, errors: errors, exportMode: exportMode };
  }
  function buildEndorsementCsv(records, defOf) {
    var rows = [['Date', 'Endorsement', 'FAR', 'Valid through', 'Result', 'Signature']];
    records.slice().sort(function (a, b) { return a.givenDate < b.givenDate ? -1 : a.givenDate > b.givenDate ? 1 : (a.createdAt || 0) - (b.createdAt || 0); }).forEach(function (r) {
      var d = defOf(r) || {}, exp = d.validity ? expiryDate(d.validity, r) : null, res = r.result && r.result.outcome ? (r.result.outcome === 'passed' ? 'Passed' : 'Failed') + (r.result.score ? ' ' + r.result.score : '') + (r.result.date ? ' (' + r.result.date + ')' : '') : '';
      rows.push([r.givenDate, d.name || r.name, tag(d.far || r.far), exp || '', res, '']);
    });
    return '\uFEFF' + rows.map(function (x) { return x.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  var api = { MONTHS: MONTHS, parse: parse, daysBetween: daysBetween, addDays: addDays, addMonths: addMonths, addYears: addYears, todayStr: todayStr,
    isDate: isDate, show: show, expiryDate: expiryDate, status: status, label: label, seriesOf: seriesOf, latestBySeries: latestBySeries,
    alertsFor: alertsFor, parseCsv: parseCsv, detectDelimiter: detectDelimiter, decodeText: decodeText, planImport: planImport, buildEndorsementCsv: buildEndorsementCsv, csvCell: csvCell, lessonContent: lessonContent, buildCsv: buildCsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Lib = api;
})(typeof window !== 'undefined' ? window : globalThis);
