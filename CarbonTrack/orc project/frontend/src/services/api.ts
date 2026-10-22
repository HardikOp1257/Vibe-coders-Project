import {
  User,
  AuthResponse,
  DashboardSummary,
  DashboardMonthlyBucket,
  DashboardCategory,
  EnvironmentalImpact,
  Receipt,
  CarbonFootprintReport,
  UploadResponse,
  Recommendation,
  EcoTip,
  AssistantChatResponse,
  HealthResponse,
  ProfileUpdateResponse,
  ChangePasswordResponse,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

function getAuthToken(): string | null {
  return localStorage.getItem('carbontrack_token');
}

export class ApiError extends Error {
  statusCode: number;
  code?: string;

  constructor(message: string, statusCode: number, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message = data?.message || `Request failed with status ${response.status}`;
      const code = data?.code;

      if (response.status === 401) {
        // Token expired or unauthorized — clear the session so the user is
        // returned to the entry screen (never silently re-logged in).
        localStorage.removeItem('carbontrack_token');
        localStorage.removeItem('carbontrack_user');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('carbontrack_auth_expired'));
        }
      }

      throw new ApiError(message, response.status, code);
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    console.error('API client fetch error:', error);
    throw new ApiError('Unable to connect to backend server. Please check network connection.', 0);
  }
}

// ─── Health & Demo API ────────────────────────────────────────────────────────
export const healthApi = {
  getHealth: () => request<HealthResponse>('/health'),
};

export const demoApi = {
  login: () =>
    request<AuthResponse & { data?: { token: string; user: User } }>('/demo/login', {
      method: 'POST',
    }),

  reset: () =>
    request<{ success: boolean; message: string; data: { deleted: number; seeded: number } }>(
      '/demo/reset',
      { method: 'POST' }
    ),
};

// ─── Authentication API ────────────────────────────────────────────────────────
export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    request<AuthResponse & { data?: { token: string; user: User } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (userData: { name: string; email: string; password: string }) =>
    request<AuthResponse & { data?: { token: string; user: User } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  getProfile: () => request<{ success: boolean; user: User }>('/users/me'),
};

// ─── User Profile API ──────────────────────────────────────────────────────────
export const userApi = {
  updateProfile: (name: string) =>
    request<ProfileUpdateResponse>('/users/me', {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) =>
    request<ChangePasswordResponse>('/users/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

// ─── Dashboard & Impact API ────────────────────────────────────────────────────
export const dashboardApi = {
  getSummary: () =>
    request<{ success: boolean; data: DashboardSummary }>('/dashboard/summary'),

  getMonthly: () =>
    request<{ success: boolean; data: DashboardMonthlyBucket[] }>('/dashboard/monthly'),

  getCategories: () =>
    request<{ success: boolean; data: { categories: DashboardCategory[] } | DashboardCategory[] }>('/dashboard/categories'),

  getImpact: () =>
    request<{ success: boolean; data: EnvironmentalImpact }>('/impact'),
};

// ─── Receipts API ──────────────────────────────────────────────────────────────
export const receiptsApi = {
  upload: (imageFile: File) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    return request<UploadResponse>('/receipts/upload', {
      method: 'POST',
      body: formData,
    });
  },

  create: (receiptData: {
    merchant: string;
    date: string;
    total: number;
    category: string;
    currency?: string;
    items: Array<{ name: string; quantity: number; price: number; category: string }>;
  }) =>
    request<{
      success: boolean;
      message: string;
      data: { receipt: Receipt; carbonFootprint?: CarbonFootprintReport };
    }>('/receipts', {
      method: 'POST',
      body: JSON.stringify(receiptData),
    }),

  getAll: (options?: { page?: number; limit?: number; category?: string; startDate?: string; endDate?: string }) => {
    const params = new URLSearchParams();
    if (options?.page) params.append('page', String(options.page));
    if (options?.limit) params.append('limit', String(options.limit));
    if (options?.category) params.append('category', options.category);
    if (options?.startDate) params.append('startDate', options.startDate);
    if (options?.endDate) params.append('endDate', options.endDate);

    const queryStr = params.toString();
    return request<{
      success: boolean;
      data?: {
        receipts: Receipt[];
        pagination: { page: number; limit: number; total: number; pages: number };
        totalCarbonFootprint: number;
      };
      receipts?: Receipt[];
      pagination?: { page: number; limit: number; total: number; pages: number };
      totalCarbonFootprint?: number;
    }>(`/receipts${queryStr ? `?${queryStr}` : ''}`);
  },

  getById: (id: string) =>
    request<{ success: boolean; data: { receipt: Receipt; carbonFootprint: unknown } }>(`/receipts/${id}`),

  update: (
    id: string,
    receiptData: {
      merchant?: string;
      date?: string;
      total?: number;
      category?: string;
      items?: Array<{
        name: string;
        quantity: number;
        price: number;
        category: string;
        unit?: string;
      }>;
    }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: { receipt: Receipt; carbonFootprint: unknown };
    }>(`/receipts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(receiptData),
    }),

  delete: (id: string) =>
    request<{ success: boolean; message: string }>(`/receipts/${id}`, {
      method: 'DELETE',
    }),
};

// ─── Recommendations API ───────────────────────────────────────────────────────
export const recommendationsApi = {
  getRecommendations: () =>
    request<{ success: boolean; data: { recommendations: Recommendation[]; count: number } }>('/recommendations'),
};

// ─── Eco-Tips API ──────────────────────────────────────────────────────────────
export const ecoTipsApi = {
  getAll: (category?: string) =>
    request<{ success: boolean; data: { tips: EcoTip[]; count: number } }>(
      `/eco-tips${category ? `?category=${encodeURIComponent(category)}` : ''}`
    ),

  getDaily: () =>
    request<{ success: boolean; data: { tip: EcoTip } }>('/eco-tips/daily'),

  getCategories: () =>
    request<{ success: boolean; data: { categories: string[] } }>('/eco-tips/categories'),

  getPersonalized: () =>
    request<{ success: boolean; data: { tips: EcoTip[]; count: number } }>('/eco-tips/personalized'),
};

// ─── AI Assistant API ──────────────────────────────────────────────────────────
export const assistantApi = {
  chat: (message: string) =>
    request<{ success: boolean; message: string; data: AssistantChatResponse }>('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};

// ─── User Preferences API (persisted, account-scoped) ──────────────────────────
export type SwapStatus = 'planned' | 'saved' | 'completed' | 'removed';

export interface SwapPreference {
  id: string;
  status: SwapStatus;
  projectedSavingsKg: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface EcoTipPreference {
  id: string;
  bookmark: boolean;
  like: boolean;
  completed: boolean;
  updatedAt?: string;
}

export interface PreferencesData {
  swaps: SwapPreference[];
  ecoTipActions: EcoTipPreference[];
}

export const preferencesApi = {
  get: () =>
    request<{ success: boolean; data: PreferencesData }>('/preferences'),

  setSwap: (id: string, status: SwapStatus, projectedSavingsKg?: number | null) =>
    request<{ success: boolean; data: PreferencesData }>(`/preferences/swaps/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ status, projectedSavingsKg: projectedSavingsKg ?? null }),
    }),

  setEcoTip: (id: string, flags: { bookmark?: boolean; like?: boolean; completed?: boolean }) =>
    request<{ success: boolean; data: PreferencesData }>(`/preferences/eco-tips/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(flags),
    }),
};
