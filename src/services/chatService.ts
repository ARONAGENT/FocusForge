import api from '@/lib/api';

export type MessageType = 'CHAT' | 'DOUBT';
// Line to adjust in StudySession.tsx
const currentUsername: string =
  (typeof window !== "undefined" && localStorage.getItem("username")) ?? "";

export interface ChatMessageRequest {
  studyRoomId: number;
  message: string;
  messageType: MessageType;
}

export interface ChatMessageDto {
  id: number;
  studyRoomId: number;
  senderId: number;
  senderUsername: string;
  message: string;
  messageType: MessageType;
  sentAt: string;
}

export interface ChatGroupedResponse {
  userId: number;
  username: string;
  messages: string[];
}

export const chattingService = {
  // POST /chat/send
  sendMessage: async (data: ChatMessageRequest): Promise<ChatMessageDto> => {
    const response = await api.post('/chat/send', data);
    return response.data;
  },

  // GET /chat/room/:roomId  — all messages grouped by sender
  getRoomMessages: async (roomId: number): Promise<ChatGroupedResponse[]> => {
    const response = await api.get(`/chat/room/${roomId}`);
    return response.data;
  },

  // GET /chat/room/:roomId/doubts — only DOUBT messages grouped by sender
  getRoomDoubts: async (roomId: number): Promise<ChatGroupedResponse[]> => {
    const response = await api.get(`/chat/room/${roomId}/doubts`);
    return response.data;
  },
};