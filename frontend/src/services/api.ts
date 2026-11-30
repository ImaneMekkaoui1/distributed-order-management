import axios from 'axios';
import type {
  AnalyticsSummary,
  Category,
  Customer,
  Order,
  OrderLine,
  OrderStatus,
  Product,
  ProductStatus,
  WindowAnalytics,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth (Spring Security + JWT)
export interface AuthSession {
  token: string;
  username: string;
  email: string;
  role: string;
  expiresIn: number;
}

export const authApi = {
  login: (username: string, password: string) =>
    api.post<AuthSession>('/auth/login', { username, password }).then((r) => r.data),
  register: (username: string, email: string, password: string, role = 'ADMIN') =>
    api.post<AuthSession>('/auth/register', { username, email, password, role }).then((r) => r.data),
};

// Customers (CQRS)
export const customerApi = {
  getAll: () => api.get<Customer[]>('/customers/queries').then((r) => r.data),
  create: (data: Omit<Customer, 'id'>) =>
    api.post<{ id: string; status: string }>('/customers/commands', data).then((r) => r.data),
  update: (id: string, data: Omit<Customer, 'id'>) =>
    api.put<{ id: string; status: string }>(`/customers/commands/${id}`, data).then((r) => r.data),
  remove: (id: string) =>
    api.delete<{ id: string; status: string }>(`/customers/commands/${id}`).then((r) => r.data),
};

// Inventory (CQRS)
export const inventoryApi = {
  getCategories: () => api.get<Category[]>('/inventory/queries/categories').then((r) => r.data),
  createCategory: (data: Omit<Category, 'id'>) =>
    api.post<{ id: string; status: string }>('/inventory/commands/categories', data).then((r) => r.data),
  getProducts: () => api.get<Product[]>('/inventory/queries/products').then((r) => r.data),
  createProduct: (data: Omit<Product, 'id' | 'categoryName'>) =>
    api.post<{ id: string; status: string }>('/inventory/commands/products', data).then((r) => r.data),
  updateStock: (id: string, delta: number) =>
    api.patch(`/inventory/commands/products/${id}/stock`, null, { params: { delta } }).then((r) => r.data),
  updateStatus: (id: string, status: ProductStatus) =>
    api.patch(`/inventory/commands/products/${id}/status`, null, { params: { status } }).then((r) => r.data),
};

// Orders (CQRS + Kafka)
export const orderApi = {
  getAll: () => api.get<Order[]>('/orders/queries').then((r) => r.data),
  create: (data: {
    customerId: string;
    adresseLivraison: string;
    dateLivraison?: string;
    orderLines: OrderLine[];
  }) => api.post<{ id: string; status: string }>('/orders/commands', data).then((r) => r.data),
  updateStatus: (id: string, status: OrderStatus) =>
    api.patch(`/orders/commands/${id}/status`, null, { params: { status } }).then((r) => r.data),
};

// Kafka Streams Real-Time Analytics
export const analyticsApi = {
  getWindows: () => api.get<WindowAnalytics[]>('/analytics/windows').then((r) => r.data),
  getSummary: () => api.get<AnalyticsSummary>('/analytics/summary').then((r) => r.data),
};
