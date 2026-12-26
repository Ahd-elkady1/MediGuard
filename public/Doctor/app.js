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
    if (folder === 'Doctor4') await loadPrescriptions();
  if (folder === 'Doctor5') loadForm(ok);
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
async function loadPrescriptions() {
  const list = await api('/prescriptions');
  const drafts = list.filter((p) => p.status === 'draft');
  const active = list.filter((p) => p.status === 'active');
  const act = (url, method) => async () => {
    if (!confirm('Are you sure?')) return;
    try { await api(url, method); await load(); } catch (e) { alert(e.message); }
  };
  const row = (p) => {
    const r = el('div', 'prescription-row', '',
      info('prescription-info', p.patient.name, `${p.medicine} · ${p.directions} · ${p.days} days`),
      el('span', 'status ' + (p.status === 'draft' ? 'draft-status' : 'active-status'), p.status));
    if (p.status === 'draft') r.append(button('Approve', 'draft-btn', act(`/prescriptions/${p._id}/approve`, 'PATCH')));
    r.append(button(p.status === 'draft' ? 'Delete' : 'Stop', 'open-btn', act(`/prescriptions/${p._id}`, 'DELETE')));
    return r;
  };
  set('.prescription-summary', `${drafts.length} DRAFTS · ${active.length} ACTIVE`);
  stats(active.length, drafts.length, new Set(list.map((p) => p.patient._id)).size);
  $$('.statistics p')[2].textContent = 'Patients';
  set('.review-section h3', 'Drafts');
  set('.active-section .section-heading p', 'Prescriptions sent to patients.');
  set('.banner-text p', 'Your drafts and active prescriptions.');
  fill('.review-section .prescriptions-list', drafts.map(row));
  fill('.active-section .prescriptions-list', active.map(row));
  $('.new-prescription-btn').onclick = () => { location.href = '../Doctor5/index.html'; };
}

function loadForm(links) {
  const form = $('#prescriptionForm'), select = $('#patient'), approve = $('.approve-btn');
  select.replaceChildren(...links.map((l) => {
    const o = el('option', '', l.patient.name);
    o.value = l.patient._id;
    return o;
  }));
  const chosen = new URLSearchParams(location.search).get('patient');
  if (chosen) select.value = chosen;
  const showName = () => set('#summaryPatient', select.selectedOptions[0]?.textContent || 'No approved patients');
  select.onchange = showName;
  showName();

  $$('#medication, #directions, #duration').forEach((i) => { i.value = ''; });
  $('#duration').type = 'number';
  $('#duration').min = 1;
  $('#duration').max = 90;
  $('#duration').placeholder = 'Number of days';
  const time = el('input');
  time.type = 'time';
  time.required = true;
  approve.parentElement.before(el('div', 'form-group', '', el('label', '', 'Daily dose time'), time));

  
  $$('.summary-row').slice(1).forEach((r) => { r.style.display = 'none'; });
  set('.check-card h3', 'No interaction check yet');
  set('.check-card p', 'Review interactions yourself before you approve.');
  set('.banner-text p', 'Write it, review it, then send it to the patient.');
  set('.card-heading p', 'One dose per day at the time you choose.');
  approve.textContent = 'Approve →';

  const save = async (isApproved) => {
    if (!form.reportValidity()) return;
    const [h, m] = time.value.split(':');
    const first = new Date();
    first.setHours(h, m, 0, 0);
    approve.disabled = true;
    try {
      await api('/prescriptions', 'POST', {
        patient: select.value, medicine: $('#medication').value, directions: $('#directions').value,
        days: Number($('#duration').value), firstDose: first.toISOString(), approve: isApproved,
      });
      location.href = '../Doctor4/index.html';
    } catch (e) { alert(e.message); approve.disabled = false; }
  };
  form.onsubmit = (e) => { e.preventDefault(); save(true); };
  approve.before(button('Save draft', 'cancel-btn', (e) => { e.preventDefault(); save(false); }));
  $('#cancelBtn').onclick = $('.cancel-top-btn').onclick = () => { location.href = '../Doctor4/index.html'; };
}