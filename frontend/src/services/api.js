const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const { headers: customHeaders, body, ...rest } = options;

  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  googleAuth: (payload) => request('/auth/google', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: ({ email, code, password }) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: { email, code, password },
    }),
  health: () => request('/health'),
};

export const dashboardApi = {
  getUser: () => request('/dashboard/user'),
  getReviewer: () => request('/dashboard/reviewer'),
  getApprover: () => request('/dashboard/approver'),
  getAdmin: () => request('/dashboard/admin'),
  listUsers: () => request('/dashboard/admin/users'),
  updateUserRole: (id, role) =>
    request(`/dashboard/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: { role },
    }),
  updateUserStatus: (id, isActive) =>
    request(`/dashboard/admin/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { isActive },
    }),
};
