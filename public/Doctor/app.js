const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const set = (s, text) => { const n = $(s); if (n) n.textContent = text; };

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/doctor' + url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
    body: body && JSON.stringify(body),
  });
  if (res.status === 401) location.href = '/signin.html';
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

function el(tag, cls, text, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  n.append(...kids);
  return n;
}
const button = (text, cls, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; };
const answer = (id, accept) => async () => {
  try { await api(`/requests/${id}`, 'PATCH', { accept }); await load(); } catch (e) { alert(e.message); }
};
const info = (cls, title, text) => el('div', cls, '', el('h4', '', title), el('p', '', text));
const fill = (s, rows) => $(s)?.replaceChildren(...(rows.length ? rows : [el('p', '', 'Nothing here yet.')]));
const stats = (...values) => $$('.statistics h2').forEach((h, i) => { h.textContent = values[i]; });

function patientRow(l) {
  const ok = l.status === 'accepted';
  const row = el('div', 'patient-row', '', el('div', 'patient-avatar green-avatar', '👤'),
    info('patient-info', l.patient.name, l.patient.code || ''),
    el('span', 'status ' + (ok ? 'approved' : 'pending'), ok ? 'Approved' : 'Pending'));
  if (ok) {
    row.append(button('Open record →', 'record-btn', () => { location.href = `../Doctor3/index.html?patient=${l.patient._id}`; }));
  } else if (l.requestedBy === 'patient') {
    row.append(button('View request', 'review-btn', () => { location.href = '../Doctor10/index.html'; }));
  }
  return row;
}

async function load() {
  const { name, links } = await api('/overview');
  set('.doctor-info h4', 'Dr. ' + name.replace(/^dr\.?\s*/i, ''));
  set('.doctor-avatar', name.replace(/^dr\.?\s*/i, '').slice(0, 2).toUpperCase());
  const ok = links.filter((l) => l.status === 'accepted');
  const incoming = links.filter((l) => l.status === 'pending' && l.requestedBy === 'patient');
  const sent = links.filter((l) => l.status === 'pending' && l.requestedBy === 'doctor');
  const declined = links.filter((l) => l.status === 'declined').length;
  set('.notification span', incoming.length);
  const folder = location.pathname.split('/').at(-2);

  if (folder === 'Doctor1') {
    set('.welcome-text h1', 'Welcome, ' + name);
    stats(ok.length, incoming.length, sent.length);
    $$('.statistics p')[2].textContent = 'Sent requests';
    fill('.patients-list', [...ok, ...incoming].map(patientRow));
    $('.open-patients-btn').onclick = () => { location.href = '../Doctor2/index.html'; };
    $('.interaction-btn').onclick = () => { location.href = '../Doctor6/index.html'; };
  }
  if (folder === 'Doctor2') {
    set('.patients-summary', `${ok.length} APPROVED · ${incoming.length + sent.length} PENDING`);
    stats(ok.length, incoming.length + sent.length, 0);
    fill('.patients-list', [...ok, ...incoming, ...sent].map(patientRow));
    $('.follow-request-btn').onclick = async () => {
      const email = prompt('Patient email');
      if (!email) return;
      try { await api('/requests', 'POST', { email }); await load(); } catch (e) { alert(e.message); }
    };
  }
  if (folder === 'Doctor10') {
    set('.waiting-label', `● ${incoming.length} WAITING`);
    set('#waitingCount', incoming.length);
    set('#approvedCount', ok.length);
    set('#declinedCount', declined);
    $('#emptyMessage').style.display = incoming.length ? 'none' : 'block';
    $('#requestsList').replaceChildren(...incoming.map((l) => el('div', 'request-row', '',
      el('div', 'patient-avatar yellow-avatar', '👤'),
      info('patient-info', l.patient.name, l.patient.code || ''),
      el('div', 'request-actions', '',
        button('Approve', 'approve-btn', answer(l._id, true)),
        button('Decline', 'decline-btn', answer(l._id, false))))));
  }
  if (folder === 'Doctor3') await loadRecord();
}

async function loadRecord() {
  const id = new URLSearchParams(location.search).get('patient');
  if (!id) return void (location.href = '../Doctor2/index.html');
  const { patient, since, doses } = await api('/patients/' + id);
  const meds = [...new Set(doses.map((d) => d.medicine))];
  const past = doses.filter((d) => d.status === 'confirmed' || d.status === 'unconfirmed');
  const taken = past.filter((d) => d.status === 'confirmed').length;
  const missed = past.length - taken;
  set('.patient-banner h1', patient.name);
  set('.patient-banner p', `${patient.code || ''} · under your care since ${new Date(since).toLocaleDateString()}`);
  set('.patient-activity-summary', `${meds.length} MEDICATIONS · ${missed} UNCONFIRMED DOSES`);
  stats(meds.length, missed, past.length ? Math.round((taken / past.length) * 100) + '%' : '—');
  $$('.statistics p')[1].textContent = 'Unconfirmed doses';
  fill('.medications-list', meds.map((m) => el('div', 'medication-row', '',
    el('div', 'medicine-icon green-medicine', '💊'), info('medicine-info', m, ''))));
  fill('.activity-list', past.slice(0, 5).map((d) => el('div', 'activity-row', '',
    el('div', 'activity-icon confirmed-icon', d.status === 'confirmed' ? '☑️' : '⚠️'),
    info('activity-info', d.status === 'confirmed' ? 'Dose confirmed' : 'Dose unconfirmed', `${d.medicine} · ${d.date} ${d.time}`))));
  $('.new-prescription-btn').onclick = () => { location.href = `../Doctor5/index.html?patient=${id}`; };
}

$('.sign-out').onclick = () => { localStorage.removeItem('token'); location.href = '/signin.html'; };
load().catch((e) => alert(e.message));