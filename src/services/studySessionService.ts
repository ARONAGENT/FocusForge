import api from '@/lib/api';

export const studySessionService = {
  addSession: async (data: {
    subject: string;
    platform: string;
    duration: number;
    notes?: string;
  }) => {
    const response = await api.post('/study', data);
    return response.data;
  },
};
