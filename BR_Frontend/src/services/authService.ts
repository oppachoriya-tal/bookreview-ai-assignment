import api, { API_ENDPOINTS, buildUrl, ApiResponse, handleApiError } from './api';

// Types
export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  bio?: string;
  avatar?: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN' | 'DEVELOPER' | 'DATA_ENGINEER' | 'ANALYST' | 'DATA_STEWARD';
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  username: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface ProfileUpdateData {
  firstName?: string;
  lastName?: string;
  bio?: string;
  avatar?: string;
}

export interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  newPassword: string;
}

// Auth Service
class AuthService {
  // User Registration
  async register(data: RegisterData): Promise<ApiResponse<AuthResponse>> {
    try {
      const response = await api.post(API_ENDPOINTS.AUTH.REGISTER, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // User Login
  async login(credentials: LoginCredentials): Promise<ApiResponse<AuthResponse>> {
    try {
      const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, credentials);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Refresh Token
  async refreshToken(refreshToken: string): Promise<ApiResponse<{ accessToken: string }>> {
    try {
      const response = await api.post(API_ENDPOINTS.AUTH.REFRESH, { refreshToken });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // User Logout
  async logout(): Promise<ApiResponse<void>> {
    try {
      const response = await api.post(API_ENDPOINTS.AUTH.LOGOUT);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get Current User Info (minimal)
  async getCurrentUser(): Promise<ApiResponse<User>> {
    try {
      const response = await api.get(API_ENDPOINTS.AUTH.ME);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get Current User Profile (full)
  async getProfile(): Promise<ApiResponse<User>> {
    try {
      const response = await api.get(API_ENDPOINTS.AUTH.PROFILE);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Update User Profile
  async updateProfile(data: ProfileUpdateData): Promise<ApiResponse<User>> {
    try {
      const response = await api.put(API_ENDPOINTS.AUTH.PROFILE, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Change Password
  async changePassword(data: PasswordChangeData): Promise<ApiResponse<void>> {
    try {
      const response = await api.put(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Delete User Account
  async deleteAccount(): Promise<ApiResponse<void>> {
    try {
      const response = await api.delete(API_ENDPOINTS.AUTH.PROFILE);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Verify Email
  async verifyEmail(token: string): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.AUTH.VERIFY_EMAIL, { token });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Forgot Password
  async forgotPassword(data: ForgotPasswordData): Promise<ApiResponse<void>> {
    try {
      const response = await api.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Reset Password
  async resetPassword(token: string, data: ResetPasswordData): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.AUTH.RESET_PASSWORD, { token });
      const response = await api.post(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get User by ID (public)
  async getUserById(userId: string): Promise<ApiResponse<User>> {
    try {
      const url = buildUrl(API_ENDPOINTS.USERS.BY_ID, { id: userId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get All Users (admin only)
  async getAllUsers(page = 1, limit = 20): Promise<ApiResponse<{ users: User[]; pagination: any }>> {
    try {
      const response = await api.get(API_ENDPOINTS.USERS.ALL, {
        params: { page, limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Token Management
  setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem('authToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  getAccessToken(): string | null {
    return localStorage.getItem('authToken');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  clearTokens(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  // Role-based access control
  hasRole(requiredRoles: string | string[]): boolean {
    const token = this.getAccessToken();
    if (!token) return false;

    try {
      // Decode JWT token to get user role
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userRole = payload.role;
      
      if (Array.isArray(requiredRoles)) {
        return requiredRoles.includes(userRole);
      }
      
      return userRole === requiredRoles;
    } catch (error) {
      console.error('Error decoding token:', error);
      return false;
    }
  }

  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  isModerator(): boolean {
    return this.hasRole(['ADMIN', 'MODERATOR']);
  }

  isDeveloper(): boolean {
    return this.hasRole(['ADMIN', 'DEVELOPER']);
  }

  isDataEngineer(): boolean {
    return this.hasRole(['ADMIN', 'DATA_ENGINEER']);
  }

  isAnalyst(): boolean {
    return this.hasRole(['ADMIN', 'ANALYST']);
  }

  isDataSteward(): boolean {
    return this.hasRole(['ADMIN', 'DATA_STEWARD']);
  }
}

export default new AuthService();
