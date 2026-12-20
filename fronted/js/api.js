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

function getApiOrigin() {
  const baseUrl = window.APP_CONFIG?.API_BASE_URL || 'http://localhost:8000/api';
  try {
    return new URL(baseUrl).origin;
  } catch {
    return 'http://localhost:8000';
  }
}

function resolveThumbnailUrl(media) {
  if (!media) return null;

  const thumbField = window.APP_CONFIG?.THUMBNAIL_FIELD || 'thumbnail_url';
  const raw = media[thumbField] || media.thumbnail_url || media.thumbnail_path;
  if (!raw || typeof raw !== 'string') return null;

  const value = raw.trim().replace(/\\/g, '/');
  if (!value) return null;

  const apiOrigin = getApiOrigin();

  if (/^(data:|blob:)/i.test(value)) {
    return value;
  }

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      const apiParsed = new URL(apiOrigin);
      const isSameLocalHost =
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
        (apiParsed.hostname === 'localhost' || apiParsed.hostname === '127.0.0.1');

      if (
        isSameLocalHost &&
        parsed.pathname.startsWith('/storage/') &&
        parsed.port !== apiParsed.port
      ) {
        return `${apiOrigin}${parsed.pathname}${parsed.search}`;
      }
    } catch {
      return value;
    }
    return value;
  }

  let normalized = value.replace(/^\/+/, '');
  if (normalized.startsWith('public/')) {
    normalized = normalized.slice('public/'.length);
  }
  if (normalized.startsWith('storage/')) {
    normalized = normalized.slice('storage/'.length);
  }

  return normalized ? `${apiOrigin}/storage/${normalized}` : null;
}

function createThumbnailPlaceholder(title, message, showTitle = false) {
  const box = document.createElement('div');
  box.className = 'no-img';

  if (showTitle && title) {
    box.appendChild(document.createTextNode(title));
    const sub = document.createElement('span');
    sub.textContent = message;
    box.appendChild(sub);
  } else {
    box.textContent = message;
  }

  return box;
}

function createMediaThumbnail(media, { showTitleOnFallback = false } = {}) {
  const title = media?.title || 'Media';
  const url = resolveThumbnailUrl(media);

  if (!url) {
    return createThumbnailPlaceholder(title, 'Belum ada thumbnail', showTitleOnFallback);
  }

  const img = document.createElement('img');
  img.src = url;
  img.alt = title;
  img.loading = 'lazy';
  img.addEventListener('error', () => {
    img.replaceWith(createThumbnailPlaceholder(title, 'Gambar gagal dimuat', showTitleOnFallback));
  });

  return img;
}

function buildMediaCard(media, options = {}) {
  const opts = Array.isArray(options) ? { actions: options } : options;
  const {
    actions = [],
    showTitleOnFallback = false,
    subtitle,
    subtitleMarginBottom,
  } = opts;

  const card = document.createElement('article');
  card.className = 'media-card';

  card.appendChild(createMediaThumbnail(media, { showTitleOnFallback }));

  const body = document.createElement('div');
  body.className = 'media-card-body';

  const meta = document.createElement('div');
  meta.className = 'media-meta';

  const badge = document.createElement('span');
  badge.className = 'badge-category';
  badge.textContent = media.category || 'Media';

  const rating = document.createElement('span');
  rating.className = 'rating';
  rating.textContent = `★ ${media.rating ?? '-'}`;

  meta.append(badge, rating);

  const title = document.createElement('h3');
  title.textContent = media.title || '-';

  const desc = document.createElement('p');
  desc.className = 'media-genres';
  if (subtitleMarginBottom) {
    desc.style.marginBottom = subtitleMarginBottom;
  }
  if (subtitle !== undefined) {
    desc.textContent = subtitle || '-';
  } else {
    desc.textContent = Array.isArray(media.genres)
      ? media.genres.join(' • ')
      : (media.genres || '-');
  }

  body.append(meta, title, desc);

  if (actions.length) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.gap = '0.5rem';
    actions.forEach(({ label, onClick, className, danger }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.className = className || (danger ? 'btn btn-danger' : 'btn btn-secondary');
      b.addEventListener('click', onClick);
      row.appendChild(b);
    });
    body.appendChild(row);
  }

  card.appendChild(body);
  return card;
}
