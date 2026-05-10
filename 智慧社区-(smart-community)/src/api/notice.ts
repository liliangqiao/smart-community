import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

export interface Notice {
  id: number;
  title: string;
  content: string;
  author: string;
  isPinned: boolean;
  publishDate: string;
  likes: number;
  dislikes: number;
  views: number;
}

export interface VoteStatus {
  userVote: 'LIKE' | 'DISLIKE' | null;
  likes: number;
  dislikes: number;
}

export interface ViewResult {
  notice: Notice;
  viewCount: number;
  alreadyViewed: boolean;
}

const noticeApi = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

noticeApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface NoticePageResponse {
  content: Notice[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export const getAllNotices = async (page = 0, size = 100): Promise<Notice[]> => {
  const response = await noticeApi.get<NoticePageResponse>('/api/notices', {
    params: { page, size }
  });
  return response.data.content;
};

export const viewNotice = async (id: number, userId: number): Promise<ViewResult> => {
  const response = await noticeApi.post<ViewResult>(`/api/notices/${id}/view`, { userId });
  return response.data;
};

export const getVoteStatus = async (id: number, userId: number): Promise<VoteStatus> => {
  const response = await noticeApi.get<VoteStatus>(`/api/notices/${id}/vote-status`, { params: { userId } });
  return response.data;
};

export const voteNotice = async (id: number, userId: number, voteType: 'LIKE' | 'DISLIKE'): Promise<VoteStatus> => {
  const response = await noticeApi.post<VoteStatus>(`/api/notices/${id}/vote`, { userId, voteType });
  return response.data;
};

export default noticeApi;