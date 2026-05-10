import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

export interface Bill {
  id: number;
  billId: string;
  ownerName: string;
  ownerPhone: string;
  propertyAddress: string;
  propertyArea: number;
  unitPrice: number;
  propertyFee: number;
  waterFee?: number;
  electricityFee?: number;
  gasFee?: number;
  parkingFee?: number;
  otherFees?: number;
  totalAmount: number;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  billingPeriod: string;
  dueDate?: string;
  paidAt?: string;
  paymentMethod?: string;
  createdAt: string;
  overdueAt?: string;
  overdueRemark?: string;
}

export interface PaymentSession {
  sessionId: string;
  billId: number;
  billNo: string;
  paymentMethod: string;
  amount: number;
  ownerName: string;
  propertyAddress: string;
  expiresAt: string;
  payUrl: string;
  qrCodeText: string;
}

const billApi = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

billApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const queryBillsByPhone = async (phone: string): Promise<Bill[]> => {
  const response = await billApi.get<Bill[]>('/api/bills/query', { params: { phone } });
  return response.data;
};

export const getMyBills = async (): Promise<Bill[]> => {
  const response = await billApi.get<Bill[]>('/api/bills/current');
  return response.data;
};

export const createPaymentSession = async (id: number, paymentMethod: string): Promise<PaymentSession> => {
  const response = await billApi.post<PaymentSession>(`/api/bills/${id}/payment-session`, { paymentMethod });
  return response.data;
};

export const payBill = async (id: number, paymentMethod: string): Promise<Bill> => {
  const response = await billApi.put<Bill>(`/api/bills/${id}/pay`, { paymentMethod });
  return response.data;
};

export const getAllBills = async (): Promise<Bill[]> => {
  const response = await billApi.get<Bill[]>('/api/bills');
  return response.data;
};

export default billApi;
