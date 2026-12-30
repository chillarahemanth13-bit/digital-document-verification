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

export const profileApi = {
  getProfile: () => request('/profile'),
  updateProfile: (payload) => request('/profile', { method: 'PUT', body: payload }),
  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);

    const response = await fetch(`${API_BASE}/profile/avatar`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || `Upload failed with status ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return data;
  },
  changePassword: (payload) =>
    request('/profile/password', { method: 'PUT', body: payload }),
};

export const documentsApi = {
  upload: async ({ file, title, category, description }) => {
    const formData = new FormData();
    formData.append('document', file);
    if (title) formData.append('title', title);
    if (category) formData.append('category', category);
    if (description) formData.append('description', description);

    const response = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || `Upload failed with status ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return data;
  },
  getMyDocuments: (filters) => {
    const params = new URLSearchParams();
    if (typeof filters === 'string') {
      if (filters && filters !== 'All') params.set('category', filters);
    } else if (filters) {
      if (filters.category && filters.category !== 'All') params.set('category', filters.category);
      if (filters.status && filters.status !== 'All') params.set('status', filters.status);
      if (filters.q && filters.q.trim()) params.set('q', filters.q.trim());
    }
    const qs = params.toString();
    return request(`/documents/my${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => request(`/documents/${encodeURIComponent(id)}`),
  getHistory: () => request('/documents/history'),
  reupload: async (id, { file, note }) => {
    const formData = new FormData();
    formData.append('document', file);
    if (note) formData.append('note', note);

    const response = await fetch(`${API_BASE}/documents/${encodeURIComponent(id)}/reupload`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || `Re-upload failed with status ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return data;
  },
  addComment: (id, message) =>
    request(`/documents/${encodeURIComponent(id)}/comments`, {
      method: 'POST',
      body: { message },
    }),
  deleteDocument: (id) =>
    request(`/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const categoriesApi = {
  list: () => request('/categories'),
  listAll: () => request('/categories/all'),
  create: (payload) => request('/categories', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  remove: (id) =>
    request(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const reviewerApi = {
  getQueue: ({ status = '', category = '', q = '', date = '' } = {}) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    if (q) params.set('q', q);
    if (date) params.set('date', date);
    const qs = params.toString();
    return request(`/dashboard/reviewer/queue${qs ? `?${qs}` : ''}`);
  },
  getDocument: (id) =>
    request(`/dashboard/reviewer/documents/${encodeURIComponent(id)}`),
  runOcr: (id) =>
    request(`/dashboard/reviewer/documents/${encodeURIComponent(id)}/analyze`, {
      method: 'POST',
    }),
  submitAction: (id, { action, comment = '' }) =>
    request(`/dashboard/reviewer/documents/${encodeURIComponent(id)}/action`, {
      method: 'POST',
      body: { action, comment },
    }),
};

export const approverApi = {
  getQueue: ({ status = '', category = '', q = '', date = '' } = {}) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    if (q) params.set('q', q);
    if (date) params.set('date', date);
    const qs = params.toString();
    return request(`/dashboard/approver/queue${qs ? `?${qs}` : ''}`);
  },
  getDocument: (id) =>
    request(`/dashboard/approver/documents/${encodeURIComponent(id)}`),
  decide: (id, { action, comment = '' }) =>
    request(`/dashboard/approver/documents/${encodeURIComponent(id)}/decide`, {
      method: 'POST',
      body: { action, comment },
    }),
};

export const adminApi = {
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
  getAuditLogs: ({ action = '', q = '' } = {}) => {
    const params = new URLSearchParams();
    if (action) params.set('action', action);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request(`/dashboard/admin/audit-logs${qs ? `?${qs}` : ''}`);
  },
  getReports: () => request('/dashboard/admin/reports'),
  getSettings: () => request('/dashboard/admin/settings'),
  updateSettings: (payload) =>
    request('/dashboard/admin/settings', { method: 'PATCH', body: payload }),
};

export const verifyApi = {
  checkToken: (token) => request(`/verify/${encodeURIComponent(token)}`),
};

export const notificationsApi = {
  list: () => request('/notifications'),
  markRead: (id) =>
    request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllRead: () => request('/notifications/read-all', { method: 'PATCH' }),
};
