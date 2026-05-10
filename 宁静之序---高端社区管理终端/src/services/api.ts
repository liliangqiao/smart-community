import { User, RepairOrder, AuthResponse, Bill, Technician, Owner, Notice } from '../types';

const API_BASE_URL = '/api';

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('auth_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options?.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'API request failed');
  }

  return response.json();
}

export interface Survey {
  id: number;
  title: string;
  description: string;
  author: string;
  participants: number;
  targetParticipants: number;
  deadline: string;
  status: string;
  createdAt: string;
}

export interface SurveyResponse {
  id: number;
  surveyId: number;
  userId: number;
  userName: string;
  content: string;
  respondedAt: string;
}

export interface SurveyDetail {
  survey: Survey;
  participants: number;
  responses: SurveyResponse[];
}

export const apiService = {
  auth: {
    login: (credentials: Partial<User>) =>
      request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    register: (userData: Partial<User>) =>
      request<User>('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  },
  repairs: {
    getAll: () => request<RepairOrder[]>('/repairs'),
    create: (order: Partial<RepairOrder>) =>
      request<RepairOrder>('/repairs', { method: 'POST', body: JSON.stringify(order) }),
    updateStatus: (id: number, status: string, data?: { estimatedCompletionTime?: string; technicianId?: number; technicianName?: string; technicianPhone?: string; repairFee?: string; repairFeeRemark?: string }) =>
      request<RepairOrder>(`/repairs/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, ...data }) }),
  },
  technicians: {
    getAll: () => request<Technician[]>('/technicians'),
    create: (data: { name: string; skills: string; phone: string; avatarUrl?: string }) =>
      request<Technician>('/technicians', { method: 'POST', body: JSON.stringify(data) }),
    getStats: () => request<{ total: number; online: number; offline: number }>('/technicians/stats'),
    updateWorkload: (id: number, workload: number) =>
      request<Technician>(`/technicians/${id}/workload`, { method: 'PUT', body: JSON.stringify(workload) }),
    updateStatus: (id: number, status: string) =>
      request<Technician>(`/technicians/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  },
  bills: {
    getAll: (page = 0, size = 10) => request<{ content: Bill[]; totalElements: number; totalPages: number }>(`/bills?page=${page}&size=${size}`),
    generate: (data: any) => request<Bill>('/bills/generate', { method: 'POST', body: JSON.stringify(data) }),
    generateAll: () => request<{ success: boolean; message: string; bills: Bill[] }>('/bills/generate-monthly', { method: 'POST' }),
    checkOverdue: () => request<{ success: boolean; message: string; updatedCount: number }>('/bills/check-overdue', { method: 'POST' }),
    update: (id: number, data: any) => request<Bill>(`/bills/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    pay: (id: number) => request<Bill>(`/bills/${id}/pay`, { method: 'PUT' }),
    delete: (id: number) => request(`/bills/${id}`, { method: 'DELETE' }),
    query: (phone: string) => request<Bill[]>(`/bills/query?phone=${encodeURIComponent(phone)}`),
  },
  notifications: {
    pushBills: (billIds?: number[]) => request<{ message: string; pushedCount: number; totalPending: number }>('/notifications/push-bills', {
      method: 'POST',
      body: JSON.stringify(billIds ? { billIds } : {}),
    }),
  },
  technician: {
    login: (phone: string, password: string) =>
      request<{ token: string; technician: { id: number; name: string; phone: string; status: string } }>('/technicians/login', {
        method: 'POST',
        body: JSON.stringify({ phone, password }),
      }),
    updateStatus: (id: number, status: string) =>
      request(`/technicians/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      }),
    getOrders: (id: number) =>
      request<RepairOrder[]>(`/technicians/${id}/orders`),
    updateOrderStatus: (techId: number, orderId: number, status: string, data?: { estimatedCompletionTime?: string }) =>
      request(`/technicians/${techId}/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, ...data }),
      }),
  },
  owners: {
    getAll: (search?: string) => request<Owner[]>(search ? `/bills?search=${encodeURIComponent(search)}` : '/bills'),
    getById: (id: number) => request<Owner>(`/bills/${id}`),
    create: (owner: Partial<Owner>) => request<Owner>('/bills/generate', { method: 'POST', body: JSON.stringify(owner) }),
    update: (id: number, owner: Partial<Owner>) => request<Owner>(`/bills/${id}`, { method: 'PUT', body: JSON.stringify(owner) }),
    delete: (id: number) => request(`/bills/${id}`, { method: 'DELETE' }),
  },
  notices: {
    getAll: (page = 0, size = 4) => request<{ content: Notice[]; totalElements: number; totalPages: number; currentPage: number; pageSize: number }>(`/notices?page=${page}&size=${size}`),
    create: (data: { title: string; content: string; author: string; isPinned?: boolean }) =>
      request<Notice>('/notices', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<{ title: string; content: string; author: string; isPinned: boolean }>) =>
      request<Notice>(`/notices/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request(`/notices/${id}`, { method: 'DELETE' }),
    view: (id: number, data: { userId: number }) =>
      request<{ notice?: Notice } & Notice>(`/notices/${id}/view`, { method: 'POST', body: JSON.stringify(data) }),
  },
  surveys: {
    getAll: (page = 0, size = 3, status?: string) => {
      let url = `/surveys?page=${page}&size=${size}`;
      if (status) url += `&status=${status}`;
      return request<{ content: Survey[]; totalElements: number; totalPages: number; currentPage: number; pageSize: number }>(url);
    },
    getByPage: (page: number, size: number) => request<Survey[]>(`/surveys?page=${page}&size=${size}`),
    getResponses: (id: number) => request<SurveyDetail>(`/surveys/${id}/responses`),
    create: (data: { title: string; description: string; author: string; targetParticipants?: number; deadline?: string }) =>
      request<Survey>('/surveys', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<Survey>) =>
      request<Survey>(`/surveys/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request(`/surveys/${id}`, { method: 'DELETE' }),
  },
};
