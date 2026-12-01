const API_BASE = '';

function getVisitorId() {
  let id = localStorage.getItem('_vid');
  if (!id || !/^[a-zA-Z0-9_-]{20,80}$/.test(id)) {
    id = crypto.randomUUID().replace(/-/g, '');
    localStorage.setItem('_vid', id);
  }
  return id;
}

export async function recordVisit() {
  try {
    const visitorId = getVisitorId();
    await fetch(`${API_BASE}/api/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId, path: window.location.pathname }),
    });
    return visitorId;
  } catch {
    return null;
  }
}

export async function submitRsvp(payload) {
  const res = await fetch(`${API_BASE}/api/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ ...payload, visitorId: getVisitorId() }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Nu am putut salva răspunsul. Încearcă din nou.');
  return data;
}

export async function loginAdmin({ username, password }) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Autentificare eșuată.');
  return data;
}

export async function logoutAdmin() {
  await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
}

export async function getAuthMe() {
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: 'include' });
    return await res.json();
  } catch {
    return { authenticated: false };
  }
}

export async function getDashboard() {
  const res = await fetch(`${API_BASE}/api/admin/dashboard`, { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Eroare la încărcarea datelor din panou.');
  }
  return data;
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
  const res = await fetch(`${API_BASE}/api/admin/rsvp/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Eroare la ștergere.');
  return data;
}

export async function changeAdminPassword({ currentPassword, newPassword }) {
  const res = await fetch(`${API_BASE}/api/admin/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Nu s-a putut schimba parola.');
  return data;
}
