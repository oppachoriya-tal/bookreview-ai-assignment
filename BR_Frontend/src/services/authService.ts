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

// Mock data for testing when backend is not available
const MOCK_USERS = [
  {
    id: '1',
    email: 'john.doe@example.com',
    username: 'johndoe',
    firstName: 'John',
    lastName: 'Doe',
    bio: 'Passionate reader and book reviewer',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
    role: 'USER' as const,
    isVerified: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    email: 'sarah.wilson@example.com',
    username: 'sarahwilson',
    firstName: 'Sarah',
    lastName: 'Wilson',
    bio: 'Academic researcher and book lover',
    avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
    role: 'USER' as const,
    isVerified: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Check if we should use mock mode (when backend is not available)
const isMockMode = () => {
  try {
    // Try to access the backend health endpoint
    return !import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_USE_MOCK === 'true';
  } catch {
    return true;
  }
};

// Auth Service
class AuthService {
  // User Registration
  async register(data: RegisterData): Promise<ApiResponse<AuthResponse>> {
    if (isMockMode()) {
      // Mock registration
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
      
      // Check if user already exists
      const existingUser = MOCK_USERS.find(u => u.email === data.email);
      if (existingUser) {
        return {
          success: false,
          message: 'User with this email already exists',
        };
      }

      // Create mock user
      const newUser: User = {
        id: Date.now().toString(),
        email: data.email,
        username: data.username,
        firstName: data.firstName,
        lastName: data.lastName,
        role: 'USER',
        isVerified: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      MOCK_USERS.push(newUser);

      return {
        success: true,
        data: {
          user: newUser,
          accessToken: `mock-token-${Date.now()}`,
          refreshToken: `mock-refresh-${Date.now()}`,
        },
        message: 'Registration successful',
      };
    }

    try {
      const response = await api.post(API_ENDPOINTS.AUTH.REGISTER, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // User Login
  async login(credentials: LoginCredentials): Promise<ApiResponse<AuthResponse>> {
    if (isMockMode()) {
      // Mock login
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
      
      // Find user by email
      const user = MOCK_USERS.find(u => u.email === credentials.email);
      
      if (!user) {
        return {
          success: false,
          message: 'Invalid email or password',
        };
      }

      // Mock password validation (in real app, this would be hashed)
      if (credentials.password !== 'password123') {
        return {
          success: false,
          message: 'Invalid email or password',
        };
      }

      return {
        success: true,
        data: {
          user,
          accessToken: `mock-token-${Date.now()}`,
          refreshToken: `mock-refresh-${Date.now()}`,
        },
        message: 'Login successful',
      };
    }

    try {
      const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, credentials);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Refresh Token
  async refreshToken(refreshToken: string): Promise<ApiResponse<{ accessToken: string }>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return {
        success: true,
        data: {
          accessToken: `mock-token-${Date.now()}`,
        },
      };
    }

    try {
      const response = await api.post(API_ENDPOINTS.AUTH.REFRESH, { refreshToken });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // User Logout
  async logout(): Promise<ApiResponse<void>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return { success: true };
    }

    try {
      const response = await api.post(API_ENDPOINTS.AUTH.LOGOUT);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get Current User Info (minimal)
  async getCurrentUser(): Promise<ApiResponse<User>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const token = localStorage.getItem('authToken');
      if (!token) {
        return {
          success: false,
          message: 'Not authenticated',
        };
      }
      
      // Return first mock user for demo
      return {
        success: true,
        data: MOCK_USERS[0],
      };
    }

    try {
      const response = await api.get(API_ENDPOINTS.AUTH.ME);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get User Profile (detailed)
  async getUserProfile(): Promise<ApiResponse<User>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return {
        success: true,
        data: MOCK_USERS[0],
      };
    }

    try {
      const response = await api.get(API_ENDPOINTS.AUTH.PROFILE);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Update User Profile
  async updateProfile(data: ProfileUpdateData): Promise<ApiResponse<User>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const updatedUser = { ...MOCK_USERS[0], ...data };
      Object.assign(MOCK_USERS[0], updatedUser);
      
      return {
        success: true,
        data: updatedUser,
        message: 'Profile updated successfully',
      };
    }

    try {
      const response = await api.put(API_ENDPOINTS.AUTH.PROFILE, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Change Password
  async changePassword(data: PasswordChangeData): Promise<ApiResponse<void>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        success: true,
        message: 'Password changed successfully',
      };
    }

    try {
      const response = await api.put(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Forgot Password
  async forgotPassword(data: ForgotPasswordData): Promise<ApiResponse<void>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        success: true,
        message: 'Password reset email sent',
      };
    }

    try {
      const response = await api.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Reset Password
  async resetPassword(token: string, data: ResetPasswordData): Promise<ApiResponse<void>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        success: true,
        message: 'Password reset successfully',
      };
    }

    try {
      const url = buildUrl(API_ENDPOINTS.AUTH.RESET_PASSWORD, { token });
      const response = await api.post(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Verify Email
  async verifyEmail(token: string): Promise<ApiResponse<void>> {
    if (isMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        success: true,
        message: 'Email verified successfully',
      };
    }

    try {
      const url = buildUrl(API_ENDPOINTS.AUTH.VERIFY_EMAIL, { token });
      const response = await api.post(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    const token = localStorage.getItem('authToken');
    return !!token;
  }

  // Get stored tokens
  getTokens(): { accessToken: string | null; refreshToken: string | null } {
    return {
      accessToken: localStorage.getItem('authToken'),
      refreshToken: localStorage.getItem('refreshToken'),
    };
  }

  // Set tokens in localStorage
  setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem('authToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  // Clear tokens from localStorage
  clearTokens(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
  }

  // Get user role
  getUserRole(): string | null {
    const token = localStorage.getItem('authToken');
    if (!token) return null;
    
    // In mock mode, return default role
    if (isMockMode()) {
      return 'USER';
    }
    
    // In real mode, decode JWT token to get role
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.role || null;
    } catch {
      return null;
    }
  }

  // Check if user has specific role
  hasRole(role: string): boolean {
    const userRole = this.getUserRole();
    return userRole === role;
  }

  // Check if user has any of the specified roles
  hasAnyRole(roles: string[]): boolean {
    const userRole = this.getUserRole();
    return roles.includes(userRole || '');
  }

  // Check if user is admin
  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  // Check if user is moderator
  isModerator(): boolean {
    return this.hasRole('MODERATOR') || this.isAdmin();
  }

  // Check if user is developer
  isDeveloper(): boolean {
    return this.hasRole('DEVELOPER') || this.isAdmin();
  }

  // Check if user is data engineer
  isDataEngineer(): boolean {
    return this.hasRole('DATA_ENGINEER') || this.isAdmin();
  }

  // Check if user is analyst
  isAnalyst(): boolean {
    return this.hasRole('ANALYST') || this.isAdmin();
  }

  // Check if user is data steward
  isDataSteward(): boolean {
    return this.hasRole('DATA_STEWARD') || this.isAdmin();
  }
}

export default new AuthService();
