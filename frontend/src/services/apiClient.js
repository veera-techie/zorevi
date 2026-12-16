const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
let csrfToken = null;
const isLiveApiEndpoint = (endpoint) =>
  endpoint.startsWith('/auth/')
  || endpoint.startsWith('/admin/')
  || endpoint.startsWith('/dashboard/')
  || endpoint.startsWith('/customer/wishlist')
  || endpoint.startsWith('/customer/reviews')
  || endpoint.startsWith('/customer/support-tickets')
  || endpoint.startsWith('/designer/reviews')
  || endpoint.startsWith('/personal-stylist/reviews')
  || endpoint.startsWith('/designer/earnings')
  || endpoint.startsWith('/personal-stylist/earnings')
  || endpoint.startsWith('/designer-applications')
  || endpoint.startsWith('/personal-stylist-applications')
  || endpoint.startsWith('/partner-applications')
  || endpoint.startsWith('/public/')
  || endpoint.startsWith('/customer/profile')
  || endpoint.startsWith('/designer/profile')
  || endpoint.startsWith('/personal-stylist/profile')
  || endpoint.startsWith('/profile/image')
  || endpoint.startsWith('/designer/catalog/')
  || endpoint.startsWith('/personal-stylist/catalog/')
  || endpoint.startsWith('/designer/availability')
  || endpoint.startsWith('/personal-stylist/availability')
  || endpoint.startsWith('/availability/')
  || endpoint.startsWith('/bookings')
  || endpoint.startsWith('/demo/booking-payments/')
  || endpoint.startsWith('/catalog/');

async function mockRequest(method, endpoint, data) {
  await new Promise((resolve) => window.setTimeout(resolve, 250));
  console.info(`[Mock API] ${method} ${endpoint}`, data ?? '');
  return { data: null, status: method === 'POST' ? 201 : 200 };
}

async function readResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const message = typeof body === 'object' && body
      ? body.detail || body.message || body.error || `Request failed (${response.status}).`
      : body || `Request failed (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return body;
}

async function ensureCsrfToken() {
  if (csrfToken) return csrfToken;
  const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: 'same-origin' });
  const data = await readResponse(response);
  csrfToken = data.token;
  return csrfToken;
}

async function request(method, endpoint, data, formData = false, extraHeaders = {}) {
  const headers = { Accept: 'application/json', ...extraHeaders };
  const options = { method, headers, credentials: 'same-origin' };
  if (data !== undefined) {
    if (formData) options.body = data;
    else {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers['X-XSRF-TOKEN'] = await ensureCsrfToken();
  }
  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  return { data: await readResponse(response), status: response.status, headers: response.headers };
}

const apiClient = {
  get: (endpoint) => (isLiveApiEndpoint(endpoint) ? request('GET', endpoint) : mockRequest('GET', endpoint)),
  post: (endpoint, data, config) =>
    isLiveApiEndpoint(endpoint) ? request('POST', endpoint, data, false, config?.headers) : mockRequest('POST', endpoint, data),
  put: (endpoint, data, config) =>
    isLiveApiEndpoint(endpoint) ? request('PUT', endpoint, data, false, config?.headers) : mockRequest('PUT', endpoint, data),
  patch: (endpoint, data, config) =>
    isLiveApiEndpoint(endpoint) ? request('PATCH', endpoint, data, false, config?.headers) : mockRequest('PATCH', endpoint, data),
  delete: (endpoint) => (isLiveApiEndpoint(endpoint) ? request('DELETE', endpoint) : mockRequest('DELETE', endpoint)),
  postForm: (endpoint, data) => (isLiveApiEndpoint(endpoint) ? request('POST', endpoint, data, true) : mockRequest('POST', endpoint, data)),
  putForm: (endpoint, data) => (isLiveApiEndpoint(endpoint) ? request('PUT', endpoint, data, true) : mockRequest('PUT', endpoint, data)),
};

export default apiClient;
