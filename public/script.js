const $ = (s) => document.querySelector(s);
const page = location.pathname.split('/').pop();

async function post(url, body) {
  const res = await fetch('/api/auth/' + url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

document.querySelectorAll('.eye').forEach((btn) => btn.addEventListener('click', () => {
  const input = btn.previousElementSibling;
  const hidden = input.type === 'password';
  input.type = hidden ? 'text' : 'password';
  btn.firstElementChild.className = hidden ? 'bi bi-eye-slash' : 'bi bi-eye';
}));

document.querySelectorAll('form').forEach((form) => {
  form.addEventListener('input', () => $('#confirm')?.setCustomValidity(''));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#email')?.value, password = $('#password')?.value;
    $('#confirm')?.setCustomValidity($('#confirm').value === password ? '' : 'Passwords do not match');
    if (!form.reportValidity()) return;
    try {
      if (page === 'signin.html') {
        const user = await post('login', { email, password });
        localStorage.setItem('token', user.token);
        location.href = { patient: 'patient dashboard.html', caregiver: 'caregiver-home.html' }[user.role] || 'index.html';
        return;
      }
      if (page === 'reset.html') {
        await post('forgot-password', { email });
        sessionStorage.setItem('resetEmail', email);
      } else if (page === 'new-password.html') {
        await post('reset-password', { token: new URLSearchParams(location.search).get('token'), password });
      } else {
        await post('register', {
          email, password, name: $('#full').value, phone: $('#phone').value,
          specialty: $('#spec')?.value, role: page.replace('.html', ''),
        });
      }
      location.href = form.dataset.next;
    } catch (err) { alert(err.message); }
  });
});

if (page === 'reset.html') $('#email').value = '';
if (page === 'inbox.html') {
  const email = sessionStorage.getItem('resetEmail');
  $('.panel .sub').textContent = `If an account exists for ${email || 'that email'}, we sent a reset link.`;
  $('.demo-link')?.remove();
  document.querySelectorAll('a[href="inbox.html"]').forEach((a) => a.addEventListener('click', async (e) => {
    e.preventDefault();
    if (!email) return (location.href = 'reset.html');
    try { await post('forgot-password', { email }); alert('Link sent again'); } catch (err) { alert(err.message); }
  }));
}