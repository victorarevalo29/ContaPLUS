import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api, { getStoredToken, SESSION_EVENT } from '../services/apiClient.js';

const fetchCompany = async () => {
  const { data } = await api.get('/companies/current');
  return data;
};

const useCompany = () => {
  const [token, setToken] = useState(() => getStoredToken());

  useEffect(() => {
    const handler = () => {
      setToken(getStoredToken());
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_EVENT, handler);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener(SESSION_EVENT, handler);
      }
    };
  }, []);
  return useQuery({
    queryKey: ['company-profile'],
    queryFn: fetchCompany,
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(token),
    retry: false
  });
};

export default useCompany;
