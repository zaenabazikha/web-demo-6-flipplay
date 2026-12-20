async function apiFetch(endpoint, options = {}) {
  const baseUrl = window.APP_CONFIG?.API_BASE_URL || 'http://localhost:8000/api';
  const token = localStorage.getItem('token');
  const headers = { Accept: 'application/json', ...options.headers };

  if (!(options.body instanceof FormData) && options.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${endpoint}`, { ...options, headers });

  if (response.status === 401) {
    handleExpiredSession();
    throw new Error('Sesi berakhir, silakan login ulang.');
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error(errorBody?.message || 'Terjadi kesalahan pada server');
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userName');
}

function handleExpiredSession() {
  clearSession();
  sessionStorage.setItem('flash', 'Sesi kamu telah berakhir, silakan login kembali.');
  window.location.href = 'login.html';
}

async function logout() {
  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch (e) {
  } finally {
    clearSession();
    window.location.href = 'login.html';
  }
}

function setMessage(el, text, type = 'error') {
  if (!el) return;
  el.textContent = text || '';
  el.className = `msg ${text ? type : ''}`;
}

function showFieldErrors(form, errors) {
  Object.entries(errors || {}).forEach(([field, messages]) => {
    const key = field.split('.')[0];
    const el = form.querySelector(`#error-${key}`);
    if (el && !el.textContent) el.textContent = messages[0];
  });
}

function clearFieldErrors(form) {
  form.querySelectorAll('[id^="error-"]').forEach((el) => (el.textContent = ''));
}

function renderNavigation() {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('userRole');
  const show = (sel, on) => {
    const el = document.querySelector(sel);
    if (el) el.classList.toggle('hidden', !on);
  };
  show('#nav-login', !token);
  show('#nav-register', !token);
  show('#nav-logout', !!token);
  show('#creator-studio-menu', role === 'creator');

  const logoutBtn = document.querySelector('#nav-logout');
  if (logoutBtn) logoutBtn.onclick = logout;
}

function showFlash(selector) {
  const text = sessionStorage.getItem('flash');
  if (text) {
    setMessage(document.querySelector(selector), text, 'error');
    sessionStorage.removeItem('flash');
  }
}

function renderPagination(container, meta, onPage) {
  container.replaceChildren();
  if (!meta) return;
  const mk = (label, page) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => onPage(page));
    container.appendChild(b);
  };
  if (meta.current_page > 1) mk('Sebelumnya', meta.current_page - 1);
  if (meta.current_page < meta.last_page) mk('Berikutnya', meta.current_page + 1);
}

function buildMediaCard(media, actions = []) {
  const card = document.createElement('article');
  card.className = 'card';

  const thumbField = window.APP_CONFIG?.THUMBNAIL_FIELD || 'thumbnail_url';
  const url = media[thumbField];
  if (url) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = media.title;
    img.loading = 'lazy';
    card.appendChild(img);
  }

  const h = document.createElement('h3');
  h.textContent = media.title;

  const meta = document.createElement('p');
  meta.textContent = `${media.category} • ${media.length} • Rating ${media.rating ?? 0}`;

  const genres = document.createElement('p');
  genres.textContent = (media.genres || []).join(', ');

  card.append(h, meta, genres);

  if (media.synopsis) {
    const s = document.createElement('p');
    s.textContent = media.synopsis;
    card.appendChild(s);
  }

  if (actions.length) {
    const row = document.createElement('div');
    row.className = 'row';
    actions.forEach(({ label, onClick, danger }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (danger) b.className = 'danger';
      b.addEventListener('click', onClick);
      row.appendChild(b);
    });
    card.appendChild(row);
  }
  return card;
}
