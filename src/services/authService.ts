import api from './api';
import type { User, LoginCredentials, SignupCredentials, ApiResponse } from '../types';

export const authService = {
  // Login user
  async login(credentials: LoginCredentials): Promise<User> {
    console.log('authService.login called with:', { email: credentials.email });
    try {
      const response = await api.post<ApiResponse<User>>('/auth/login', credentials);
      console.log('Login response:', response.data);
      if (response.data.success && response.data.data) {
        const user = response.data.data;
        localStorage.setItem('token', user.token || '');
        localStorage.setItem('user', JSON.stringify(user));
        console.log('User stored in localStorage');
        return user;
      }
      throw new Error(response.data.error || 'Login failed');
    } catch (error: unknown) {
      console.error('Login error:', error);
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { data?: { error?: string; message?: string } } };
        const errorMessage = axiosError.response?.data?.error || axiosError.response?.data?.message || 'Login failed. Please check your credentials.';
        console.error('Server error:', axiosError.response?.data);
        throw new Error(errorMessage);
      }
      throw error;
    }
  },

  // Signup user
  async signup(credentials: SignupCredentials): Promise<User> {
    console.log('authService.signup called');
    try {
      const response = await api.post<ApiResponse<User>>('/auth/signup', credentials);
      console.log('Signup response:', response.data);
      if (response.data.success && response.data.data) {
        const user = response.data.data;
        localStorage.setItem('token', user.token || '');
        localStorage.setItem('user', JSON.stringify(user));
        return user;
      }
      throw new Error(response.data.error || 'Signup failed');
    } catch (error: unknown) {
      console.error('Signup error:', error);
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { data?: { error?: string; errors?: Array<{ msg: string }> } } };
        const errorMessage = axiosError.response?.data?.error || 
          axiosError.response?.data?.errors?.[0]?.msg || 
          'Signup failed. Please try again.';
        throw new Error(errorMessage);
      }
      throw error;
    }
  },

  // Get current user
  async getMe(): Promise<User> {
    const response = await api.get<ApiResponse<User>>('/auth/me');
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to get user');
  },

  // Logout
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Get stored user
  getStoredUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  // Check if authenticated
  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  },
};
