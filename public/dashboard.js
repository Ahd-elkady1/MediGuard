const $ = (s) => document.querySelector(s);

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/' + url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
    body: body && JSON.stringify(body),
  });
  if (res.status === 401) location.href = 'signin.html';
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || 'Something went wrong'), { status: res.status });
  return data;
}

const run = async (fn) => { try { await fn(); await load(); } catch (e) { alert(e.message); } };

function fill(selector, items, label, actions = () => []) {
  const box = $(selector);
  box.replaceChildren();
  if (!items.length) box.textContent = 'Nothing here yet.';
  for (const item of items) {
    const row = document.createElement('div');
    row.className = 'role justify-content-between flex-wrap';
    const span = document.createElement('span');
    span.textContent = label(item);
    row.append(span);
    for (const [text, fn] of actions(item)) {
      const b = document.createElement('button');
      b.className = 'btn btn-line btn-sm';
      b.textContent = text;
      b.onclick = () => run(fn);
      row.append(b);
    }
    box.append(row);
  }
}

async function loadPatient() {
  const [doses, carers, notes] = await Promise.all(
    ['patient/doses', 'patient/caregivers', 'patient/notifications'].map((u) => api(u)));
  fill('#doses', doses, (d) => `${d.time}: ${d.medicine} (${d.status})`,
    (d) => d.status === 'confirmed' ? [] : [['I took it', () => api(`patient/doses/${d.id}/take`, 'PATCH')]]);
  fill('#carers', carers, (c) => `${c.caregiverEmail} (${c.status})`,
    (c) => [['Remove', () => api(`patient/caregivers/${c._id}`, 'DELETE')]]);
  fill('#notes', notes, (n) => n.message);
}

async function loadCaregiver() {
  const invites = await api('caregiver/invitations');
  fill('#invites', invites, (i) => `${i.patient?.name} invited you`, (i) => ['accept', 'decline'].map(
    (a) => [a, () => api(`caregiver/invitations/${i.id}/${a}`, 'POST')]));
  let data;
  try { data = await api('caregiver/overview'); } catch (e) {
    if (e.status !== 404) throw e;
    return fill('#doses', [], String);
  }
  $('#who').textContent = `${data.patient.name}, weekly adherence: ${data.stats.weekAdherence ?? '-'}%`;
  fill('#doses', data.today, (d) => `${d.time} (${d.status})`,
    (d) => d.status === 'confirmed' ? [] : [['Remind', () => api(`caregiver/doses/${d.id}/remind`, 'POST')]]);
  fill('#notes', (await api('caregiver/notifications')).items, (n) => n.message);
}

const isPatient = !!$('#carers');
const load = isPatient ? loadPatient : loadCaregiver;

$('#logout').onclick = () => { localStorage.removeItem('token'); location.href = 'signin.html'; };
if (isPatient) {
  $('#addDose').onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      await api('patient/doses', 'POST', { medicine: $('#medicine').value, scheduledAt: new Date($('#at').value).toISOString() });
      e.target.reset();
    });
  };
  $('#invite').onsubmit = (e) => {
    e.preventDefault();
    run(async () => { await api('patient/caregivers', 'POST', { email: $('#email').value }); e.target.reset(); });
  };
}
load().catch((e) => alert(e.message));
setInterval(() => load().catch(console.error), 60000);