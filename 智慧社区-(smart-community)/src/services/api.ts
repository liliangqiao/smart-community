const BASE_URL = 'http://localhost:3000';

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
}

async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const { params, ...fetchOptions } = options;
  const queryString = params
    ? '?' + new URLSearchParams(params).toString()
    : '';

  const response = await fetch(`${BASE_URL}${url}${queryString}`, {
    ...fetchOptions,
    headers: {
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export interface Owner {
  id?: number;
  name: string;
  phone: string;
  building: string;
  unit: string;
  roomNumber: string;
  area: number;
  rate: number;
  status: string;
}

export const apiService = {
  owners: {
    getAll: (search?: string) =>
      request<Owner[]>(`/api/owners${search ? `?search=${search}` : ''}`),
    create: (data: Partial<Owner>) =>
      request<Owner>('/api/owners', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<Owner>) =>
      request<Owner>(`/api/owners/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) =>
      request(`/api/owners/${id}`, { method: 'DELETE' }),
  },
};
