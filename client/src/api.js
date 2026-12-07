// Each browser gets an anonymous id, so every visitor has their own profile and outreach.
const USER_KEY = 'foundrup_uid';
export const userId = localStorage.getItem(USER_KEY) || (() => {
  const id = crypto.randomUUID();
  localStorage.setItem(USER_KEY, id);
  return id;
})();

async function request(path, { method = 'GET', body, form } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'x-user-id': userId, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: form || (body ? JSON.stringify(body) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  health: () => request('/health'),
  meta: () => request('/meta'),
  parseCv: (file, text) => {
    const form = new FormData();
    if (file) form.append('cv', file);
    if (text) form.append('text', text);
    return request('/profile/parse', { method: 'POST', form });
  },
  getProfile: () => request('/profile'),
  saveProfile: (p) => request('/profile', { method: 'PUT', body: p }),
  matches: (params = {}) => request(`/matches?${new URLSearchParams(Object.entries(params).filter(([, v]) => v))}`),
  founder: (id) => request(`/founders/${id}`),
  findEmail: (id) => request(`/founders/${id}/email`),
  draft: (id, tone, kind) => request(`/founders/${id}/draft`, { method: 'POST', body: { tone, kind } }),
  saveOutreach: (id, patch) => request(`/outreach/${id}`, { method: 'PUT', body: patch }),
  send: (id, subject, body) => request(`/outreach/${id}/send`, { method: 'POST', body: { subject, body } }),
  outreach: () => request('/outreach'),
  discard: (id) => request(`/outreach/${id}`, { method: 'DELETE' }),
  schedule: (opts) => request('/outreach/schedule', { method: 'POST', body: opts }),
  unschedule: (id) => request(`/outreach/${id}/unschedule`, { method: 'POST' }),
};
