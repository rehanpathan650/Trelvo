import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api } from '../lib/api';

export const keys = {
  meta: ['meta'],
  myProfile: ['provider', 'me'],
  stats: ['admin', 'stats'],
  providers: (params) => ['admin', 'providers', params],
  provider: (id) => ['admin', 'provider', id],
  activity: (params) => ['admin', 'activity', params],
  messages: (params) => ['admin', 'messages', params],
  sessions: ['account', 'sessions'],
};

export function useMeta() {
  return useQuery({
    queryKey: keys.meta,
    queryFn: () => api.get('/meta').then((r) => r.data),
    staleTime: Infinity,
  });
}

export function useCategoryLabel() {
  const { data } = useMeta();
  return (value) => data?.categories.find((c) => c.value === value)?.label ?? value;
}

/* -------------------------------- provider ------------------------------- */

export function useMyProfile() {
  return useQuery({
    queryKey: keys.myProfile,
    queryFn: () => api.get('/providers/me').then((r) => r.data),
  });
}

function useProfileMutation(fn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => qc.setQueryData(keys.myProfile, data),
  });
}

export const useUpdateProfile = () =>
  useProfileMutation((body) => api.patch('/providers/me', body).then((r) => r.data));

export const useUploadPhoto = () =>
  useProfileMutation(({ file, onProgress }) => {
    const form = new FormData();
    form.append('photo', file);
    return api
      .post('/providers/me/photo', form, { onUploadProgress: (e) => onProgress?.(e.total ? e.loaded / e.total : 0) })
      .then((r) => r.data);
  });

export const useUploadDocument = () =>
  useProfileMutation(({ file, kind, onProgress }) => {
    const form = new FormData();
    form.append('kind', kind);
    form.append('document', file);
    return api
      .post('/providers/me/documents', form, {
        onUploadProgress: (e) => onProgress?.(e.total ? e.loaded / e.total : 0),
      })
      .then((r) => r.data);
  });

export const useDeleteDocument = () =>
  useProfileMutation((docId) => api.delete(`/providers/me/documents/${docId}`).then((r) => r.data));

export const useSubmitApplication = () =>
  useProfileMutation(() => api.post('/providers/me/submit').then((r) => r.data));

/* ---------------------------------- admin -------------------------------- */

export function useStats() {
  return useQuery({
    queryKey: keys.stats,
    queryFn: () => api.get('/admin/stats').then((r) => r.data.stats),
  });
}

export function useProviders(params) {
  return useQuery({
    queryKey: keys.providers(params),
    queryFn: ({ signal }) => api.get('/admin/providers', { params, signal }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}

export function useProvider(id) {
  return useQuery({
    queryKey: keys.provider(id),
    queryFn: () => api.get(`/admin/providers/${id}`).then((r) => r.data),
    enabled: Boolean(id),
  });
}

export function useReviewProvider(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.patch(`/admin/providers/${id}/status`, body).then((r) => r.data),
    onSuccess: (data) => {
      qc.setQueryData(keys.provider(id), data);
      qc.invalidateQueries({ queryKey: ['admin', 'providers'] });
      qc.invalidateQueries({ queryKey: keys.stats });
    },
  });
}

export function useActivity(params) {
  return useQuery({
    queryKey: keys.activity(params),
    queryFn: () => api.get('/admin/activity', { params }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}

export function useMessages(params) {
  return useQuery({
    queryKey: keys.messages(params),
    queryFn: () => api.get('/admin/messages', { params }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}

/* --------------------------------- account -------------------------------- */

export function useSessions() {
  return useQuery({
    queryKey: keys.sessions,
    queryFn: () => api.get('/account/sessions').then((r) => r.data.sessions),
  });
}

export function useRevokeSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/account/sessions/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.sessions }),
  });
}

export function useChangePassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.post('/account/password', body).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.sessions }),
  });
}

export const useDeleteAccount = () =>
  useMutation({ mutationFn: (body) => api.delete('/account', { data: body }).then((r) => r.data) });

export const useResendVerification = () =>
  useMutation({ mutationFn: () => api.post('/auth/verify-email/resend').then((r) => r.data) });

export const useTwoFactorSetup = () =>
  useMutation({ mutationFn: () => api.post('/account/2fa/setup').then((r) => r.data) });
export const useTwoFactorEnable = () =>
  useMutation({ mutationFn: (body) => api.post('/account/2fa/enable', body).then((r) => r.data) });
export const useTwoFactorDisable = () =>
  useMutation({ mutationFn: (body) => api.post('/account/2fa/disable', body).then((r) => r.data) });
