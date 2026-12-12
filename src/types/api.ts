export interface ApiResponseMeta {
  page: number;
  limit: number;
  total: number;
  provider: string;
  cached?: boolean;
  warnings?: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: ApiResponseMeta;
  error?: {
    code: string;
    message: string;
  };
}

export interface ProviderStatus {
  id: 'radio-browser' | 'radio-garden';
  name: string;
  available: boolean;
  latencyMs?: number;
  message?: string;
  checkedAt: string;
}
