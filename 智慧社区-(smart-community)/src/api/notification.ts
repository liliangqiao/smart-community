import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

export interface Notification {
  id: number;
  userPhone: string;
  title: string;
  content: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 获取用户所有通知
export const getNotifications = async (phone: string): Promise<Notification[]> => {
  const response = await api.get<Notification[]>(`/api/notifications?phone=${encodeURIComponent(phone)}`);
  return response.data;
};

// 获取未读通知数量
export const getUnreadCount = async (phone: string): Promise<number> => {
  const response = await api.get<{ count: number }>(`/api/notifications/unread-count?phone=${encodeURIComponent(phone)}`);
  return response.data.count;
};

// 标记通知为已读
export const markAsRead = async (id: number): Promise<void> => {
  await api.put(`/api/notifications/${id}/read`);
};

export default api;
