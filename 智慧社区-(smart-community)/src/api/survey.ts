import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

export interface Survey {
  id: number;
  title: string;
  description: string;
  author: string;
  participants: number;
  targetParticipants: number;
  deadline: string;
  status: string;
  priority?: string;
  createdAt: string;
}

export interface SurveyVoteStatus {
  hasVoted: boolean;
  participants: number;
}

const surveyApi = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

surveyApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface SurveyPageResponse {
  content: Survey[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export const getAllSurveys = async (page = 0, size = 100): Promise<Survey[]> => {
  const response = await surveyApi.get<SurveyPageResponse>('/api/surveys', {
    params: { page, size }
  });
  return response.data.content || [];
};

export const getSurveyVoteStatus = async (id: number, userId: number): Promise<SurveyVoteStatus> => {
  const response = await surveyApi.get<SurveyVoteStatus>(`/api/surveys/${id}/vote-status`, { params: { userId } });
  return response.data;
};

export const voteSurvey = async (id: number, userId: number, userName: string): Promise<SurveyVoteStatus> => {
  const response = await surveyApi.post<SurveyVoteStatus>(`/api/surveys/${id}/vote`, { userId, userName });
  return response.data;
};

export default surveyApi;