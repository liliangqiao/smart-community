import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

export interface Owner {
  id?: number;
  billId?: string;
  ownerName: string;
  ownerPhone: string;
  propertyAddress: string;
  building?: string;
  unit?: string;
  roomNumber?: string;
  propertyArea: number;
  unitPrice: number;
  propertyFee: number;
  waterFee?: number;
  electricityFee?: number;
  status: string;
  billingPeriod: string;
}

const ownerApi = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

ownerApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 根据userId获取用户的房产账单信息
export const getOwnerByUserId = async (userId: number): Promise<Owner | null> => {
  try {
    const response = await ownerApi.get<Owner>(`/api/bills/user/${userId}`);
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

// 保存用户的房产信息（存入账单表）
export const createOwner = async (userId: number, data: {
  building: string;
  unit: string;
  roomNumber: string;
  area: number;
  rate: number;
}): Promise<Owner> => {
  const response = await ownerApi.post<Owner>(`/api/bills/user/${userId}`, data);
  return response.data;
};

export default ownerApi;