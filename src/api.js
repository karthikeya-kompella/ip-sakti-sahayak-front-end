const BASE_URL = 'http://127.0.0.1:8000';

class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function handleResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => '');

  if (!response.ok) {
    const message =
      payload?.detail ||
      payload?.message ||
      (typeof payload === 'string' && payload) ||
      `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

function buildHeaders(token, isJson = true) {
  const headers = {};

  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

export async function registerUser({ email, password }) {
  const response = await fetch(`${BASE_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: buildHeaders(null, true),
    body: JSON.stringify({ email, password }),
  });

  return handleResponse(response);
}

export async function loginUser({ email, password }) {
  const form = new URLSearchParams();
  form.set('username', email);
  form.set('password', password);

  const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  return handleResponse(response);
}

export async function getRegimes(token) {
  const response = await fetch(`${BASE_URL}/api/v1/regimes`, {
    method: 'GET',
    headers: buildHeaders(token, false),
  });

  return handleResponse(response);
}

export async function querySingle({ token, question, regime, topK = 5 }) {
  const response = await fetch(`${BASE_URL}/api/v1/query`, {
    method: 'POST',
    headers: buildHeaders(token, true),
    body: JSON.stringify({
      question,
      regime,
      top_k: topK,
    }),
  });

  return handleResponse(response);
}

export async function queryCompare({ token, question, regimes, topK = 5 }) {
  const response = await fetch(`${BASE_URL}/api/v1/query/compare`, {
    method: 'POST',
    headers: buildHeaders(token, true),
    body: JSON.stringify({
      question,
      regimes,
      top_k: topK,
    }),
  });

  return handleResponse(response);
}

export { BASE_URL, ApiError };
