import api from '@/lib/api';

export interface Invitation {
  id: number;
  studyRoom: { id: number; topicName: string; durationMinutes?: number };
  inviter?: { id: number; username: string };
  invitee?: { id: number; username: string };
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt?: string;
}

export const invitationService = {
  sendInvitation: async (data: { studyRoomId: number; inviteeId: number }) => {
    const response = await api.post('/invitations/send', data);
    return response.data;
  },

  getPendingInvitations: async (): Promise<Invitation[]> => {
    const response = await api.get('/invitations/pending');
    return response.data;
  },

  getSentInvitations: async (roomId: number): Promise<Invitation[]> => {
    const response = await api.get(`/invitations/sent/${roomId}`);
    return response.data;
  },

  respondToInvitation: async (data: { invitationId: number; accept: boolean }) => {
    const response = await api.post('/invitations/respond', data);
    return response.data;
  },
};
