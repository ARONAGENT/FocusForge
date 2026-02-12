import api from '@/lib/api';

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  age?: number;
  goal?: string;
  skills?: string;
  targetJob?: string;
}

export const userService = {
  getMe: async (): Promise<UserProfile> => {
    const response = await api.get('/users/me');
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/users/profile/get');
    return response.data;
  },

  updateProfile: async (profileData: {
    age?: number;
    goal?: string;
    skills?: string;
    targetJob?: string;
  }) => {
    const response = await api.put('/users/profile/update', profileData);
    return response.data;
  },

  createProfile: async (userId: number, profileData: any) => {
    const response = await api.post(`/users/create/profile/${userId}`, profileData);
    return response.data;
  },

  deleteProfile: async () => {
    const response = await api.delete('/users/profile/remove');
    return response.data;
  },
};
