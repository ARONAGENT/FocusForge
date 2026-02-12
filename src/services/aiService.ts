import api from '@/lib/api';

export const aiService = {
  chatWithAI: async (message: string): Promise<string> => {
    const response = await api.post('/ai/chat', message, {
      headers: { 'Content-Type': 'application/json' },
    });
    return response.data.message;
  },

  askAboutApp: async (question: string): Promise<string> => {
    const response = await api.post('/ai/ask/questions', question, {
      headers: { 'Content-Type': 'application/json' },
    });
    return response.data.message;
  },
};
