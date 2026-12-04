const ADMIN_TOKEN_KEY = 'bingkaikita_admin_token';

export function getAdminToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAdminToken() {
  setAdminToken('');
}

function adminHeaders(extra = {}) {
  const token = getAdminToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}

export async function adminLogin(username, password) {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal masuk sebagai Admin.');
  }
  setAdminToken(data.token);
  return data;
}

export async function adminLogout() {
  const token = getAdminToken();
  if (token) {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: adminHeaders(),
    }).catch(() => {});
  }
  clearAdminToken();
}

export async function checkAdminSession() {
  const token = getAdminToken();
  if (!token) return { authenticated: false, role: 'user' };
  const res = await fetch('/api/admin/session', {
    headers: adminHeaders(),
  });
  if (!res.ok) return { authenticated: false, role: 'user' };
  return res.json();
}

export async function fetchTwibbons({ active, category, q } = {}) {
  const params = new URLSearchParams();
  if (active !== undefined) params.set('active', String(active));
  if (category && category !== 'Semua') params.set('category', category);
  if (q && q.trim()) params.set('q', q.trim());

  const query = params.toString();
  const res = await fetch(`/api/twibbons${query ? `?${query}` : ''}`, {
    headers: adminHeaders(),
  });
  if (!res.ok) {
    throw new Error('Gagal memuat daftar Twibbon.');
  }
  return res.json();
}

export async function fetchTwibbon(id) {
  const res = await fetch(`/api/twibbons/${encodeURIComponent(id)}`, {
    headers: adminHeaders(),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Desain Twibbon tidak ditemukan.');
  }
  return res.json();
}

export async function recordTwibbonUsage(id) {
  try {
    const res = await fetch(`/api/twibbons/${encodeURIComponent(id)}/use`, {
      method: 'POST',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function createTwibbon(formData) {
  const res = await fetch('/api/twibbons', {
    method: 'POST',
    headers: adminHeaders(),
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal menambahkan desain Twibbon.');
  }
  return data;
}

export async function updateTwibbon(id, formData) {
  const res = await fetch(`/api/twibbons/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal memperbarui desain Twibbon.');
  }
  return data;
}

export async function toggleTwibbonStatus(id) {
  const res = await fetch(`/api/twibbons/${encodeURIComponent(id)}/toggle`, {
    method: 'PATCH',
    headers: adminHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal mengubah status Twibbon.');
  }
  return data;
}

export async function deleteTwibbon(id) {
  const res = await fetch(`/api/twibbons/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: adminHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal menghapus desain Twibbon.');
  }
  return data;
}
