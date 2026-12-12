const API_BASE = '';
let inMemoryVisitorId = null;

function getVisitorId() {
  try {
    let id = localStorage.getItem('_vid');
    if (!id || !/^[a-zA-Z0-9_-]{20,80}$/.test(id)) {
      id = crypto.randomUUID().replace(/-/g, '');
      localStorage.setItem('_vid', id);
    }
    return id;
  } catch {
    if (!inMemoryVisitorId) {
      inMemoryVisitorId = crypto.randomUUID().replace(/-/g, '');
    }
    return inMemoryVisitorId;
  }
}

async function apiFetch(path, options = {}, defaultError = 'A apărut o eroare de comunicare cu serverul.') {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      cache: 'no-store',
      ...options,
    });
  } catch {
    throw new Error('Nu s-a putut contacta serverul. Verifică conexiunea la internet și încearcă din nou.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || defaultError);
  }
  return data;
}

export async function recordVisit() {
  try {
    const visitorId = getVisitorId();
    await fetch(`${API_BASE}/api/visit`, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId, path: window.location.pathname }),
    });
    return visitorId;
  } catch {
    return null;
  }
}

export async function getRsvpStatus() {
  try {
    const vid = encodeURIComponent(getVisitorId());
    const res = await fetch(`${API_BASE}/api/rsvp/status?visitorId=${vid}`, {
      cache: 'no-store',
    });
    if (!res.ok) return { alreadySubmitted: false };
    return await res.json();
  } catch {
    return { alreadySubmitted: false };
  }
}

export async function submitRsvp(payload) {
  let res;
  try {
    res = await fetch(`${API_BASE}/api/rsvp`, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...payload, visitorId: getVisitorId() }),
    });
  } catch {
    throw new Error('Nu s-a putut contacta serverul. Verifică conexiunea la internet și încearcă din nou.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Nu am putut salva răspunsul. Încearcă din nou.');
    err.status = res.status;
    err.alreadySubmitted = Boolean(data.alreadySubmitted);
    err.ownStatus = data.ownStatus || null;
    throw err;
  }
  return data;
}

export async function loginAdmin({ username, password }) {
  return apiFetch(
    '/api/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    },
    'Autentificare eșuată.'
  );
}

export async function logoutAdmin() {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: 'POST',
      cache: 'no-store',
      credentials: 'include',
    });
  } catch {
    /* ignore network glitch on logout */
  }
}

export async function getAuthMe() {
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      cache: 'no-store',
      credentials: 'include',
    });
    if (!res.ok) return { authenticated: false };
    return await res.json();
  } catch {
    return { authenticated: false };
  }
}

export async function getDashboard() {
  return apiFetch(
    '/api/admin/dashboard',
    { credentials: 'include' },
    'Eroare la încărcarea datelor din panou.'
  );
}

export function openDashboardStream(onUpdate, onError) {
  const es = new EventSource(`${API_BASE}/api/admin/stream`, { withCredentials: true });
  es.addEventListener('dashboard_update', (e) => {
    try {
      onUpdate(JSON.parse(e.data));
    } catch {
      /* ignore malformed frame */
    }
  });
  if (onError) {
    es.onerror = onError;
  }
  return es;
}

export function getExportCsvUrl() {
  return `${API_BASE}/api/admin/export.csv`;
}

export async function deleteRsvp(id) {
  return apiFetch(
    `/api/admin/rsvp/${id}`,
    {
      method: 'DELETE',
      credentials: 'include',
    },
    'Eroare la ștergere.'
  );
}

export async function changeAdminPassword({ currentPassword, newPassword }) {
  return apiFetch(
    '/api/admin/change-password',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ currentPassword, newPassword }),
    },
    'Nu s-a putut schimba parola.'
  );
}
