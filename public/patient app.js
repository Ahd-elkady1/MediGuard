const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let data;

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/patient' + url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
    body: body && JSON.stringify(body),
  });
  if (res.status === 401 || res.status === 403) location.href = 'signin.html';
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || 'Something went wrong');
  return json;
}
const run = async (fn) => { try { await fn(); await load(); } catch (e) { alert(e.message); } };


function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
const set = (node, text) => { if (node) node.textContent = text; };
const hide = (node) => { if (node) node.style.display = 'none'; };
function button(text, cls, fn) {
  const b = el('button', cls, text);
  b.onclick = fn;
  return b;
}
function row(cls, icon, title, text, ...extra) {
  const r = el('div', cls), grow = el('div', 'grow'), span = el('span', 'round-icon mint');
  span.append(el('i', 'bi bi-' + icon));
  grow.append(el('strong', '', title), el('p', '', text));
  r.append(span, grow, ...extra);
  return r;
}
function list(box, rows) {
  if (!box) return;
  $$('.dose-row,.schedule-row,.history-row,.activity,.person-row,.empty').filter((n) => n.parentElement === box).forEach((n) => n.remove());
  box.append(...(rows.length ? rows : [el('p', 'empty subtext', 'Nothing here yet.')]));
}

const names = { confirmed: 'Confirmed', upcoming: 'Upcoming', due: 'Due now', unconfirmed: 'Unconfirmed' };
const badge = (s) => el('span', 'status dose-label ' + (s === 'confirmed' ? 'success' : s === 'upcoming' ? 'neutral' : 'warning'), names[s]);
const confirmButton = (d) => button('Confirm dose', 'btn-dark', () => run(() => api(`/doses/${d.id}/take`, 'PATCH')));
const doseRow = (cls, d) => row(cls, 'capsule', d.medicine, d.time, badge(d.status),
  ...(d.status === 'confirmed' || d.status === 'upcoming' ? [] : [confirmButton(d)]));

async function load() {
  data = await api('/overview');
  const { me, doses, caregivers, notes, todayKey } = data;
  const today = doses.filter((d) => d.date === todayKey);
  const past = doses.filter((d) => d.date <= todayKey && d.status !== 'upcoming').reverse();
  const count = (items, s) => items.filter((d) => d.status === s).length;
  const next = doses.find((d) => d.status === 'upcoming');
  const carer = caregivers.find((c) => c.status === 'accepted');
  const unread = notes.filter((n) => !n.readAt).length;
  const stats = $$('.stat strong');
  const status = (text) => {
    const s = $('.hero-status');
    if (s) s.replaceChildren(el('i', 'bi bi-circle-fill'), ' ' + text);
  };

  set($('.top-user strong'), me.name);
  set($('.avatar'), me.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase());
  $$('.badge').forEach((b) => { b.textContent = unread; b.style.display = unread ? '' : 'none'; });
  const page = decodeURIComponent(location.pathname);

  if (page.endsWith('dashboard.html')) {
    set($('.hero h1'), `Hello, ${me.name.split(' ')[0]}`);
    status(`${today.length - count(today, 'confirmed')} DOSES LEFT TODAY`);
    set(stats[0], `${count(today, 'confirmed')} of ${today.length}`);
    set(stats[1], next?.time || '—');
    set(stats[2], new Set(doses.map((d) => d.medicine)).size);
    set(stats[3], carer ? 'Connected' : 'Not yet');
    const panels = $$('.grid-two .panel');
    list(panels[0], today.map((d) => doseRow('dose-row', d)));
    set($('.next-panel .panel-head p'), next?.medicine || 'No upcoming dose');
    set($('.next-content h1'), next?.time || '—');
    set($('.next-content p'), '');
    set(panels[2].querySelector('.panel-head p'), carer?.caregiverEmail || 'No caregiver yet');
    set($('.caregiver strong'), carer ? 'Connected' : 'Not connected');
    set($('.caregiver p'), carer ? 'Can see your doses and reminders.' : 'Invite one from Medical Profile.');
    list(panels[3], notes.slice(0, 3).map((n) => row('activity', 'bell', n.title, n.message)));
    hide($('.notice'));
  }

  if (page.endsWith('medications.html')) {
    const meds = [...new Set(doses.map((d) => d.medicine))];
    status(`${meds.length} ACTIVE`);
    set(stats[0], meds.length);
    hide(stats[1].parentElement);
    set(stats[2], today.length);
    $('#medicationList').replaceChildren(...meds.map((m) => {
      const r = row('medication-row', 'capsule', m, 'Added by you', el('span', 'status success', 'Active'));
      r.dataset.name = m;
      return r;
    }));
    $('#medSearch').dispatchEvent(new Event('input'));
  }

  if (page.endsWith('schedule.html')) {
    status(`${today.length} DOSES TODAY · ${count(today, 'confirmed')} CONFIRMED`);
    set(stats[0], count(today, 'confirmed'));
    set(stats[1], count(today, 'upcoming'));
    set(stats[2], count(today, 'unconfirmed') + count(today, 'due'));
    const head = $('.panel-head h2');
    head.replaceChildren(el('i', 'bi bi-calendar3'), ' Today');
    list(head.closest('.panel'), today.map((d) => doseRow('schedule-row', d)));
    const summary = $$('.history-summary > div');
    set(summary[0]?.querySelector('strong'), count(past, 'confirmed'));
    hide(summary[1]);
    set(summary[2]?.querySelector('strong'), count(past, 'unconfirmed'));
    list($('#historyPanel'), past.map((d) => row('history-row', 'clock', d.date, `${d.medicine} · ${d.time}`, badge(d.status))));
    hide($('.notice'));
  }

  if (page.endsWith('notifications.html')) {
    status(`${unread} UNREAD NOTIFICATIONS`);
    $('.notification-list').replaceChildren(...(notes.length ? notes.map((n) =>
      row('notification-item' + (n.readAt ? '' : ' unread'), 'bell', n.title, n.message,
        el('small', '', new Date(n.createdAt).toLocaleString()))) : [el('p', 'subtext', 'No notifications yet.')]));
  }

  if (page.endsWith('medical-profile.html')) {
  
    const rows = $$('.detail-row');
    const values = { 'Full name': me.name, 'Patient ID': me.code || '—', Phone: me.phone || '—', Email: me.email,
      'Approved people': caregivers.filter((c) => c.status === 'accepted').length, 'Caregiver access': carer ? 'On' : 'Off' };
    rows.forEach((r) => {
      const key = r.querySelector('span').textContent;
      if (key in values) set(r.querySelector('strong'), values[key]); else hide(r);
    });
    $$('.edit-profile').forEach(hide);
    hide($('.three-stats'));
    $$('.profile-grid .panel').forEach((p) => {
      const title = p.querySelector('h2').textContent;
      if (title.startsWith('Conditions') || title === 'Reminders') hide(p);
    });
    hide($('.profile-grid .notice'));
    const access = $$('.profile-grid .panel').find((p) => p.querySelector('h2').textContent.startsWith('Privacy'));
    const manage = access.querySelector('button.btn-outline:not(.edit-profile):not(.remove)');
    manage.textContent = 'Invite caregiver';
    manage.onclick = () => {
      const email = prompt('Caregiver email');
      if (email) run(() => api('/caregivers', 'POST', { email }));
    };
    list(access, caregivers.map((c) => {
      const r = el('div', 'person-row detail-row');
      r.append(el('span', '', `${c.caregiverEmail} (${c.status})`),
        button('Remove', 'btn-outline remove', () => run(() => api(`/caregivers/${c._id}`, 'DELETE'))));
      return r;
    }));
  }
}

function addMedicationForm() {
  const form = $('#medicationForm'), modal = $('#medicationModal');
  if (!form) return;
  const { time, notes } = form.elements;
  time.type = 'time';
  notes.previousElementSibling.remove();
  notes.remove();
  $$('.open-medication-form').forEach((b) => { b.onclick = () => modal.classList.add('show'); });
  $$('.modal-close, .modal-cancel').forEach((b) => { b.onclick = () => modal.classList.remove('show'); });
  form.onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      const medicine = `${form.elements.name.value} (${form.elements.dose.value})`;
      const [h, m] = time.value.split(':');
      for (let day = 0; day < 7; day++) {
        const at = new Date();
        at.setDate(at.getDate() + day);
        at.setHours(h, m, 0, 0);
        await api('/doses', 'POST', { medicine, scheduledAt: at.toISOString() });
      }
      form.reset();
      modal.classList.remove('show');
    });
  };
}

function exportHistory() {
  const lines = ['Date,Time,Medication,Status', ...data.doses.filter((d) => d.status !== 'upcoming')
    .map((d) => [d.date, d.time, d.medicine, d.status].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))];
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
  a.download = 'dose-history.csv';
  a.click();
}

document.addEventListener('DOMContentLoaded', () => {
  const sidebar = $('.sidebar'), toggle = $('.menu-toggle');
  toggle?.addEventListener('click', (e) => { e.stopPropagation(); sidebar.classList.toggle('open'); });
  document.addEventListener('click', (e) => { if (!sidebar.contains(e.target)) sidebar.classList.remove('open'); });
  $$('.signout').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    location.href = 'signin.html';
  }));
  $('#medSearch')?.addEventListener('input', (e) => $$('.medication-row').forEach((r) => {
    r.style.display = r.dataset.name.toLowerCase().includes(e.target.value.toLowerCase()) ? 'flex' : 'none';
  }));
  $('.mark-all')?.addEventListener('click', () => run(() => api('/notifications/read-all', 'PATCH')));
  $('.show-history')?.addEventListener('click', () => $('#historyPanel').scrollIntoView({ behavior: 'smooth' }));
  $('.export-history')?.addEventListener('click', exportHistory);
  addMedicationForm();

  const main = $('.main');
  main.style.visibility = 'hidden'; 
  load().then(() => { main.style.visibility = ''; }).catch((e) => alert(e.message));
});