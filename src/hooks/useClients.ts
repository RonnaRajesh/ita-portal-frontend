import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Client {
  client_id: number;
  client_name: string;
  industry: string | null;
  tier: 'startup' | 'mid_market' | 'enterprise' | null;
  website: string | null;
  headquarters: string | null;
  employee_count: number | null;
  description: string | null;
  contacts: Contact[] | null;
  assigned_ta_ids: number[] | null;
  assigned_ta: number | null;
  assigned_ta_name: string | null;
  contact_person: string | null;
  contact_email: string | null;
  active_jobs: number;
  total_hires: number;
  contract_start_date: string | null;
  contract_end_date: string | null;
  notes: string | null;
  status: 'active' | 'inactive';
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  isPrimary?: boolean;
}

interface ClientsResponse {
  success: boolean;
  data: Client[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

interface ClientResponse {
  success: boolean;
  data: Client;
}

export function useClients(params?: {
  search?: string;
  status?: string;
  tier?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  if (params?.tier) query.set('tier', params.tier);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.sort) query.set('sort', params.sort);
  if (params?.order) query.set('order', params.order);

  return useQuery<ClientsResponse>({
    queryKey: ['clients', params],
    queryFn: () => api.get(`/clients?${query.toString()}`),
  });
}

export function useClient(id: string | undefined) {
  return useQuery<ClientResponse>({
    queryKey: ['clients', id],
    queryFn: () => api.get(`/clients/${id}`),
    enabled: !!id,
  });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Client>) => api.post('/clients', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clients'] }),
  });
}

export function useUpdateClient(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Client>) => api.put(`/clients/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clients'] }),
  });
}

export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/clients/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clients'] }),
  });
}