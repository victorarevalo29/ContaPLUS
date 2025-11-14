import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const TOKEN_KEY = 'contaplus_token';
const COMPANY_KEY = 'contaplus_company';
export const SESSION_EVENT = 'contaplus:session';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  withCredentials: true
});

const decodeToken = (token) => {
  try {
    return token ? jwtDecode(token) : null;
  } catch (error) {
    return null;
  }
};

export const getStoredToken = () =>
  typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;

export const getStoredCompanyId = () =>
  typeof window !== 'undefined' ? window.localStorage.getItem(COMPANY_KEY) : null;

export const getAuthPayload = () => {
  const token = getStoredToken();
  return decodeToken(token);
};

export const setSession = ({ token, companyId }) => {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
    const payload = decodeToken(token);
    const derivedCompanyId = companyId || payload?.companyId || payload?.company?.id;
    if (derivedCompanyId) {
      window.localStorage.setItem(COMPANY_KEY, derivedCompanyId);
    }
  }
  if (companyId) {
    window.localStorage.setItem(COMPANY_KEY, companyId);
  }
  window.dispatchEvent(new Event(SESSION_EVENT));
};

export const clearSession = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(COMPANY_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
};

const ensureCompanyId = (config) => {
  const skipInjectionPatterns = ['/auth/login', '/auth/register', '/auth/companies'];
  if (skipInjectionPatterns.some((pattern) => config.url?.startsWith(pattern))) {
    return config;
  }

  const companyId = getStoredCompanyId() || getAuthPayload()?.companyId;
  if (!companyId) {
    return config;
  }

  const method = (config.method || 'get').toLowerCase();

  if (method === 'get' || method === 'delete') {
    config.params = { companyId, ...(config.params || {}) };
    return config;
  }

  if (config.data instanceof FormData) {
    if (!config.data.has('companyId')) {
      config.data.append('companyId', companyId);
    }
    return config;
  }

  if (typeof config.data === 'object' && config.data !== null) {
    config.data = { companyId, ...config.data };
  } else {
    config.data = { companyId };
  }

  return config;
};

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = {
      ...(config.headers || {}),
      Authorization: `Bearer ${token}`
    };
  }
  return ensureCompanyId(config);
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const hadAuthHeader = Boolean(error?.config?.headers?.Authorization);
      const tokenPresent = Boolean(getStoredToken());
      if (hadAuthHeader || tokenPresent) {
        clearSession();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
