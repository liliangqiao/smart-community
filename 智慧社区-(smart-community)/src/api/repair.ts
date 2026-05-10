import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

export interface RepairData {
  title: string;
  description: string;
  location?: string;
  type: string;
  priority: 'NORMAL' | 'URGENT';
  reporterName: string;
  reporterPhone: string;
}

export interface RepairOrder {
  id: number;
  orderId: string;
  title: string;
  description: string;
  location?: string;
  type: string;
  status: string;
  priority: string;
  reporterName: string;
  reporterPhone: string;
  technicianName?: string;
  acceptedAt?: string;
  departedAt?: string;
  arrivedAt?: string;
  startedAt?: string;
  completedAt?: string;
  estimatedCompletionTime?: string;
  createdAt: string;
  updatedAt?: string;
}

const repairApi = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

repairApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const submitRepair = async (data: RepairData): Promise<RepairOrder> => {
  const response = await repairApi.post<RepairOrder>('/api/repairs', data);
  return response.data;
};

export const getRepairs = async (): Promise<RepairOrder[]> => {
  const response = await repairApi.get<RepairOrder[]>('/api/repairs');
  return response.data;
};

export const queryRepairsByPhone = async (phone: string): Promise<RepairOrder[]> => {
  const response = await repairApi.get<RepairOrder[]>('/api/repairs/query', {
    params: { phone },
  });
  return response.data;
};

export default repairApi;