
import { apiRequest } from './api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  mustChangePassword: boolean;
  roles?: {
    name: string;
    departmentId?: string | null;
    permissions: string[];
  }[];
}

interface LoginResponse {
  success: boolean;
  expiresAt: string;
  user: AuthUser;
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function getCurrentUser(): Promise<AuthUser> {
  return apiRequest<AuthUser>('/auth/me');
}

export async function logout(): Promise<void> {
  await apiRequest('/auth/logout', {
    method: 'POST',
  });
}
