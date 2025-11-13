import { useEffect, useMemo, useState } from 'react';
import { getAuthPayload, getStoredToken, getStoredCompanyId, clearSession, SESSION_EVENT } from '../services/apiClient.js';

const isExpired = (tokenPayload) => {
  if (!tokenPayload?.exp) return true;
  const now = Date.now() / 1000;
  return tokenPayload.exp < now;
};

export const useAuth = () => {
  const [token, setToken] = useState(() => (typeof window !== 'undefined' ? getStoredToken() : null));

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleSessionChange = () => {
      setToken(getStoredToken());
    };

    const handleStorage = (event) => {
      if (event.key === null || event.key === 'contaplus_token' || event.key === 'contaplus_company') {
        handleSessionChange();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(SESSION_EVENT, handleSessionChange);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SESSION_EVENT, handleSessionChange);
    };
  }, []);

  return useMemo(() => {
    if (!token) {
      return { isAuthenticated: false, token: null, user: null, companyId: null };
    }

    const payload = getAuthPayload();
    if (!payload || isExpired(payload)) {
      clearSession();
      return { isAuthenticated: false, token: null, user: null, companyId: null };
    }

    const companyId = payload.companyId || payload.company?.id || getStoredCompanyId();
    return {
      isAuthenticated: true,
      token,
      user: payload,
      companyId
    };
  }, [token]);
};

export default useAuth;
