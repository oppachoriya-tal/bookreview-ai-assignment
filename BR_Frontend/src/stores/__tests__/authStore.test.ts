import { renderHook, act } from '@testing-library/react';
import { useAuthStore, useAuthUser, useIsAuthenticated } from '../authStore';

// Mock the auth service
jest.mock('@/services/authService', () => ({
  __esModule: true,
  default: {
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
    getProfile: jest.fn(),
    setTokens: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

const mockAuthService = require('@/services/authService').default;

describe('Auth Store', () => {
  beforeEach(() => {
    // Clear the store before each test
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.logout();
    });
    
    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Clear the store after each test
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.logout();
    });
  });

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useAuthStore());
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('Login', () => {
    it('should handle successful login', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        token: 'mock-token',
        refreshToken: 'mock-refresh-token',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      };

      mockAuthService.login.mockResolvedValue({ user: mockUser });

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.login('test@example.com', 'password');
      });

      expect(result.current.user).toEqual({
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      });
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(mockAuthService.setTokens).toHaveBeenCalledWith('mock-token', 'mock-refresh-token');
    });

    it('should handle login failure', async () => {
      const errorMessage = 'Invalid credentials';
      mockAuthService.login.mockRejectedValue(new Error(errorMessage));

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        try {
          await result.current.login('test@example.com', 'wrong-password');
        } catch (error) {
          // Expected to throw
        }
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBe(errorMessage);
    });
  });

  describe('Register', () => {
    it('should handle successful registration', async () => {
      const mockUser = {
        id: '1',
        email: 'new@example.com',
        name: 'New User',
        token: 'mock-token',
        refreshToken: 'mock-refresh-token',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      };

      mockAuthService.register.mockResolvedValue({ user: mockUser });

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.register('New User', 'new@example.com', 'password');
      });

      expect(result.current.user).toEqual({
        id: '1',
        email: 'new@example.com',
        name: 'New User',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      });
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(mockAuthService.setTokens).toHaveBeenCalledWith('mock-token', 'mock-refresh-token');
    });
  });

  describe('Logout', () => {
    it('should handle logout', async () => {
      const { result } = renderHook(() => useAuthStore());

      // First login to set up state
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        token: 'mock-token',
        refreshToken: 'mock-refresh-token',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      };

      mockAuthService.login.mockResolvedValue({ user: mockUser });

      await act(async () => {
        await result.current.login('test@example.com', 'password');
      });

      // Then logout
      await act(async () => {
        await result.current.logout();
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(mockAuthService.logout).toHaveBeenCalled();
    });
  });

  describe('Selectors', () => {
    it('should provide user selector', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        token: 'mock-token',
        refreshToken: 'mock-refresh-token',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      };

      mockAuthService.login.mockResolvedValue({ user: mockUser });

      const { result: authResult } = renderHook(() => useAuthStore());
      const { result: userResult } = renderHook(() => useAuthUser());

      await act(async () => {
        await authResult.current.login('test@example.com', 'password');
      });

      expect(userResult.current).toEqual({
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      });
    });

    it('should provide authentication status selector', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        token: 'mock-token',
        refreshToken: 'mock-refresh-token',
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
      };

      mockAuthService.login.mockResolvedValue({ user: mockUser });

      const { result: authResult } = renderHook(() => useAuthStore());
      const { result: authStatusResult } = renderHook(() => useIsAuthenticated());

      await act(async () => {
        await authResult.current.login('test@example.com', 'password');
      });

      expect(authStatusResult.current).toBe(true);
    });
  });

  describe('Utility Functions', () => {
    it('should clear error', () => {
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setError('Some error');
      });

      expect(result.current.error).toBe('Some error');

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it('should set loading state', () => {
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setLoading(true);
      });

      expect(result.current.isLoading).toBe(true);

      act(() => {
        result.current.setLoading(false);
      });

      expect(result.current.isLoading).toBe(false);
    });
  });
});
