const API_BASE_URL = '/api';

const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      'Something went wrong. Please try again.';

    throw new Error(message);
  }

  return data;
};

export const loginUser = async (loginData) => {
  const response = await apiRequest('/users/login', {
    method: 'POST',
    body: JSON.stringify(loginData),
  });

  const token = response?.token || response?.accessToken;

  if (token) {
    localStorage.setItem('token', token);
  }

  return response;
};

export const createUser = async (userData) => {
  return apiRequest('/users', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
};


export const createProject = async (projectData) => {
  return apiRequest('/projects', {
    method: 'POST',
    body: JSON.stringify(projectData),
  });
};

export const getProjectsByOwner = async (ownerId) => {
  return apiRequest(`/projects/owner/${ownerId}`, {
    method: 'GET',
  });
};

export const getProjectById = async (projectId) => {
  return apiRequest(`/projects/${projectId}`, {
    method: 'GET',
  });
};

export const updateProject = async (projectId, projectData) => {
  return apiRequest(`/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(projectData),
  });
};

export const deleteProject = async (projectId) => {
  return apiRequest(`/projects/${projectId}`, {
    method: 'DELETE',
  });
};

export const getIssuesByProject = async (projectId) => {
  return apiRequest(`/projects/${projectId}/issues`, {
    method: 'GET',
  });
};

export const getAssignees = async () => {
  const users = await apiRequest('/users', {
    method: 'GET',
  });

  return Array.isArray(users)
    ? users.filter(
        (user) =>
          user.role?.toUpperCase() === 'ASSIGNEE'
      )
    : [];
};

export const createIssue = async (issueData) => {
  return apiRequest('/issues', {
    method: 'POST',
    body: JSON.stringify(issueData),
  });
};

export const getIssueById = async (issueId) => {
  return apiRequest(`/issues/${issueId}`, {
    method: 'GET',
  });
};

export const updateIssue = async (issueId, issueData) => {
  return apiRequest(`/issues/${issueId}`, {
    method: 'PUT',
    body: JSON.stringify(issueData),
  });
};

export const getIssuesByAssignee = async (assigneeId) => {
  return apiRequest(`/issues/assignee/${assigneeId}`, {
    method: 'GET',
  });
};

export const getIssuesByOwner = async (ownerId) => {
  return apiRequest(`/issues/owner/${ownerId}`, {
    method: 'GET',
  });
};

export const getUserById = async (userId) => {
  return apiRequest(`/users/${userId}`, {
    method: 'GET',
  });
};