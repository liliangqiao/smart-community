import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

export interface LoginData {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  password: string;
  fullName: string;
  phone: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    username: string;
    fullName: string;
    phone: string;
  };
}

export interface RegisterResponse {
  message: string;
  user: {
    id: string;
    username: string;
    fullName: string;
    phone: string;
  };
}

const authApi = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 添加认证token到请求
authApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const login = async (data: LoginData): Promise<AuthResponse> => {
  const response = await authApi.post<AuthResponse>('/api/auth/login', data);
  return response.data;
};

export const register = async (data: RegisterData): Promise<RegisterResponse> => {
  const response = await authApi.post<RegisterResponse>('/api/auth/register', data);
  return response.data;
};

export default authApi;
