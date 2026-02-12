import api from '@/lib/api';

export interface WeeklyReport {
  totalStudyHours?: number;
  totalPoints?: number;
  consistency?: number;
  studyHoursGoal?: number;
  pointsGoal?: number;
  insights?: string[];
  activities?: Array<{
    type: string;
    text: string;
    time: string;
  }>;
}

export interface LeaderBoardUser {
  userId: number;
  username: string;
  points: number;
  duration: number;
  rank: number;
}

export const reportService = {
  getWeeklyReport: async (): Promise<WeeklyReport> => {
    const response = await api.get('/report/weekly');
    return response.data;
  },
  
  // FIX: Use /study/getLeaderBoard instead
  getLeaderBoard: async (limit: number = 10): Promise<LeaderBoardUser[]> => {
    const response = await api.get(`/study/getLeaderBoard?limit=${limit}`);
    return response.data;
  },
};