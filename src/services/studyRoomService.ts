import api from '@/lib/api';

export interface StudyRoom {
  id: number;
  topicName: string;
  creator: { id: number; username: string; email: string };
  durationMinutes: number;
  status: 'ACTIVE' | 'PENDING' | 'ENDED';
  participants?: number;
  maxParticipants?: number;
  startTime?: string;
  tags?: string[];
}

export const studyRoomService = {
  createRoom: async (data: { topicName: string; durationMinutes: number }) => {
    const response = await api.post('/study-rooms/create', data);
    return response.data;
  },

  getMyCreatedRooms: async (): Promise<StudyRoom[]> => {
    const response = await api.get('/study-rooms/my-rooms');
    return response.data;
  },

  getParticipatingRooms: async (): Promise<StudyRoom[]> => {
    const response = await api.get('/study-rooms/participating');
    return response.data;
  },

  getRoomDetails: async (roomId: number): Promise<StudyRoom> => {
    const response = await api.get(`/study-rooms/${roomId}`);
    return response.data;
  },

  startRoom: async (roomId: number) => {
    const response = await api.post(`/study-rooms/${roomId}/start`);
    return response.data;
  },

  endRoom: async (roomId: number) => {
    const response = await api.post(`/study-rooms/${roomId}/end`);
    return response.data;
  },
   joinRoom: async (roomId: number) => {
    const response = await api.post(`/study-rooms/${roomId}/join`);
    return response.data;
  },

  // Leave a room you've joined (optional but good to have)
  leaveRoom: async (roomId: number) => {
    const response = await api.post(`/study-rooms/${roomId}/leave`);
    return response.data;
  },
};
