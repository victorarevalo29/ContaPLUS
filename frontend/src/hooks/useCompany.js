import { useQuery } from '@tanstack/react-query';
import api from '../services/apiClient.js';

const fetchCompany = async () => {
  const { data } = await api.get('/companies/current');
  return data;
};

const useCompany = () => {
  return useQuery({
    queryKey: ['company-profile'],
    queryFn: fetchCompany,
    staleTime: 5 * 60 * 1000
  });
};

export default useCompany;
