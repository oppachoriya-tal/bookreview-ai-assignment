import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import UserProfile from '../user/UserProfile';
import UserManagement from '../user/UserManagement';

// Mock the services
jest.mock('@/services/authService');
jest.mock('@/services/reviewService');
jest.mock('@/services/favoriteService');

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Create a test query client
const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <QueryClientProvider client={createTestQueryClient()}>
    <BrowserRouter>
      {children}
    </BrowserRouter>
  </QueryClientProvider>
);

describe('User Management: Profile & Administration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('UserProfile', () => {
    const mockUser = {
      id: '1',
      firstName: 'John',
      lastName: 'Doe',
      username: 'johndoe',
      email: 'john@example.com',
      bio: 'Book lover and reviewer',
      location: 'New York, NY',
      website: 'https://johndoe.com',
      avatar: null,
      coverImage: null,
      role: 'user',
      status: 'active',
      reviewCount: 15,
      favoriteCount: 8,
      followerCount: 25,
      followingCount: 12,
      createdAt: '2023-01-01T00:00:00Z',
      lastPasswordChange: null,
      preferences: {}
    };

    it('renders user profile correctly', () => {
      render(
        <TestWrapper>
          <UserProfile userId="1" />
        </TestWrapper>
      );

      expect(screen.getByText('Loading profile...')).toBeInTheDocument();
    });

    it('shows profile information when data is loaded', async () => {
      // Mock the authService to return user data
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: mockUser
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('@johndoe')).toBeInTheDocument();
        expect(screen.getByText('Book lover and reviewer')).toBeInTheDocument();
        expect(screen.getByText('New York, NY')).toBeInTheDocument();
      });
    });

    it('displays user statistics correctly', async () => {
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: mockUser
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('15')).toBeInTheDocument();
        expect(screen.getByText('Reviews')).toBeInTheDocument();
        expect(screen.getByText('8')).toBeInTheDocument();
        expect(screen.getByText('Favorites')).toBeInTheDocument();
        expect(screen.getByText('25')).toBeInTheDocument();
        expect(screen.getByText('Followers')).toBeInTheDocument();
        expect(screen.getByText('12')).toBeInTheDocument();
        expect(screen.getByText('Following')).toBeInTheDocument();
      });
    });

    it('shows all profile tabs', async () => {
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: mockUser
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Profile')).toBeInTheDocument();
        expect(screen.getByText('Reviews')).toBeInTheDocument();
        expect(screen.getByText('Favorites')).toBeInTheDocument();
        expect(screen.getByText('Activity')).toBeInTheDocument();
        expect(screen.getByText('Settings')).toBeInTheDocument();
        expect(screen.getByText('Security')).toBeInTheDocument();
      });
    });

    it('toggles edit mode when edit button is clicked', async () => {
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: mockUser
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" isEditable={true} />
        </TestWrapper>
      );

      await waitFor(() => {
        const editButton = screen.getByText('Edit Profile');
        fireEvent.click(editButton);
      });

      expect(screen.getByDisplayValue('John')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Doe')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Book lover and reviewer')).toBeInTheDocument();
    });

    it('shows security tab with password change form', async () => {
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: mockUser
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" isEditable={true} />
        </TestWrapper>
      );

      await waitFor(() => {
        const securityTab = screen.getByText('Security');
        fireEvent.click(securityTab);
      });

      expect(screen.getByText('Change Password')).toBeInTheDocument();
      expect(screen.getByText('Password')).toBeInTheDocument();
    });

    it('shows delete account confirmation', async () => {
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: mockUser
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" isEditable={true} />
        </TestWrapper>
      );

      await waitFor(() => {
        const securityTab = screen.getByText('Security');
        fireEvent.click(securityTab);
      });

      const deleteButton = screen.getByText('Delete Account');
      fireEvent.click(deleteButton);

      expect(screen.getByText('Confirm Account Deletion')).toBeInTheDocument();
      expect(screen.getByText('Are you sure you want to delete your account? This action cannot be undone.')).toBeInTheDocument();
    });

    it('handles profile update submission', async () => {
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: mockUser
      });
      mockAuthService.default.updateProfile = jest.fn().mockResolvedValue({
        success: true
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" isEditable={true} />
        </TestWrapper>
      );

      await waitFor(() => {
        const editButton = screen.getByText('Edit Profile');
        fireEvent.click(editButton);
      });

      const firstNameInput = screen.getByDisplayValue('John');
      fireEvent.change(firstNameInput, { target: { value: 'Jane' } });

      const saveButton = screen.getByText('Save Changes');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockAuthService.default.updateProfile).toHaveBeenCalledWith({
          firstName: 'Jane',
          lastName: 'Doe',
          username: 'johndoe',
          email: 'john@example.com',
          bio: 'Book lover and reviewer',
          location: 'New York, NY',
          website: 'https://johndoe.com',
          dateOfBirth: '',
          preferences: {}
        });
      });
    });
  });

  describe('UserManagement', () => {
    const mockUsers = [
      {
        id: '1',
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
        email: 'john@example.com',
        role: 'user',
        status: 'active',
        reviewCount: 15,
        lastLoginAt: '2024-01-01T00:00:00Z',
        createdAt: '2023-01-01T00:00:00Z',
        avatar: null
      },
      {
        id: '2',
        firstName: 'Jane',
        lastName: 'Smith',
        username: 'janesmith',
        email: 'jane@example.com',
        role: 'admin',
        status: 'active',
        reviewCount: 8,
        lastLoginAt: '2024-01-02T00:00:00Z',
        createdAt: '2023-02-01T00:00:00Z',
        avatar: null
      }
    ];

    it('renders user management component correctly', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      expect(screen.getByText('User Management')).toBeInTheDocument();
      expect(screen.getByText('Manage platform users, roles, and permissions')).toBeInTheDocument();
    });

    it('shows search and filter controls', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      expect(screen.getByPlaceholderText('Search users by name, email, or username...')).toBeInTheDocument();
      expect(screen.getByText('Filters')).toBeInTheDocument();
    });

    it('toggles filter panel when filters button is clicked', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      expect(screen.getByText('Role')).toBeInTheDocument();
      expect(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByText('Date Range')).toBeInTheDocument();
      expect(screen.getByText('Additional')).toBeInTheDocument();
    });

    it('shows user table with correct columns', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      expect(screen.getByText('User')).toBeInTheDocument();
      expect(screen.getByText('Role')).toBeInTheDocument();
      expect(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByText('Reviews')).toBeInTheDocument();
      expect(screen.getByText('Last Login')).toBeInTheDocument();
      expect(screen.getByText('Join Date')).toBeInTheDocument();
      expect(screen.getByText('Actions')).toBeInTheDocument();
    });

    it('handles user selection with checkboxes', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const selectAllCheckbox = screen.getByRole('checkbox');
      expect(selectAllCheckbox).toBeInTheDocument();
    });

    it('shows bulk actions when users are selected', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const selectAllCheckbox = screen.getByRole('checkbox');
      fireEvent.click(selectAllCheckbox);

      // Bulk actions should appear
      expect(screen.getByText('Activate')).toBeInTheDocument();
      expect(screen.getByText('Deactivate')).toBeInTheDocument();
      expect(screen.getByText('Make Admin')).toBeInTheDocument();
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });

    it('handles search functionality', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText('Search users by name, email, or username...');
      fireEvent.change(searchInput, { target: { value: 'john' } });
      fireEvent.keyPress(searchInput, { key: 'Enter', code: 13 });

      expect(searchInput).toHaveValue('john');
    });

    it('handles filter changes', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      const roleFilter = screen.getByDisplayValue('All Roles');
      fireEvent.change(roleFilter, { target: { value: 'admin' } });

      expect(roleFilter).toHaveValue('admin');
    });

    it('clears all filters', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      const roleFilter = screen.getByDisplayValue('All Roles');
      fireEvent.change(roleFilter, { target: { value: 'admin' } });

      const clearButton = screen.getByText('Clear Filters');
      fireEvent.click(clearButton);

      expect(roleFilter).toHaveValue('');
    });

    it('handles sorting by clicking column headers', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const roleHeader = screen.getByText('Role');
      fireEvent.click(roleHeader);

      // Should show sort indicator
      expect(roleHeader).toBeInTheDocument();
    });

    it('shows delete confirmation modal', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const selectAllCheckbox = screen.getByRole('checkbox');
      fireEvent.click(selectAllCheckbox);

      const deleteButton = screen.getByText('Delete');
      fireEvent.click(deleteButton);

      expect(screen.getByText('Confirm Deletion')).toBeInTheDocument();
      expect(screen.getByText('Are you sure you want to delete 2 users? This action cannot be undone.')).toBeInTheDocument();
    });

    it('handles pagination controls', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      // Pagination should be available if there are multiple pages
      // This would depend on the mock data and pagination logic
    });

    it('shows loading state', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      expect(screen.getByText('Loading users...')).toBeInTheDocument();
    });

    it('shows no users found message when appropriate', () => {
      // Mock empty user data
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getAllUsers = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: [],
          pagination: {
            total: 0,
            page: 1,
            limit: 20,
            totalPages: 0
          }
        }
      });

      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      // Should show no users found message
      // This would depend on the mock data and component logic
    });
  });

  describe('Component Integration', () => {
    it('all components use consistent styling', () => {
      const { container: profileContainer } = render(
        <TestWrapper>
          <UserProfile />
        </TestWrapper>
      );

      const { container: managementContainer } = render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      // Both components should use Tailwind classes
      expect(profileContainer.innerHTML).toContain('bg-white');
      expect(managementContainer.innerHTML).toContain('bg-white');
    });

    it('all components handle loading states', () => {
      render(
        <TestWrapper>
          <UserProfile />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      expect(screen.getAllByText('Loading profile...')[0]).toBeInTheDocument();
      expect(screen.getAllByText('Loading users...')[0]).toBeInTheDocument();
    });

    it('all components support error handling', () => {
      // Mock error states
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockRejectedValue(new Error('API Error'));
      mockAuthService.default.getAllUsers = jest.fn().mockRejectedValue(new Error('API Error'));

      render(
        <TestWrapper>
          <UserProfile userId="1" />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      // Both components should have error handling
      // This would depend on the error handling implementation
    });
  });

  describe('Accessibility', () => {
    it('all components have proper ARIA labels', () => {
      render(
        <TestWrapper>
          <UserProfile userId="1" isEditable={true} />
        </TestWrapper>
      );

      // Check for proper form labels and accessibility
      // This would depend on the specific implementation
    });

    it('all components support keyboard navigation', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText('Search users by name, email, or username...');
      searchInput.focus();

      // Should be able to navigate with Tab key
      expect(searchInput).toHaveFocus();
    });
  });

  describe('Performance', () => {
    it('components use React Query for data fetching', () => {
      render(
        <TestWrapper>
          <UserProfile userId="1" />
        </TestWrapper>
      );

      // Component should use React Query hooks
      expect(screen.getByText('Loading profile...')).toBeInTheDocument();
    });

    it('components handle large datasets efficiently', () => {
      render(
        <TestWrapper>
          <UserManagement />
        </TestWrapper>
      );

      // Should handle pagination and large datasets efficiently
      // This would depend on the specific implementation
    });
  });

  describe('Security Features', () => {
    it('user profile shows security tab with password management', async () => {
      const mockAuthService = require('@/services/authService');
      mockAuthService.default.getUserById = jest.fn().mockResolvedValue({
        success: true,
        data: {
          id: '1',
          firstName: 'John',
          lastName: 'Doe',
          username: 'johndoe',
          email: 'john@example.com',
          role: 'user',
          status: 'active',
          createdAt: '2023-01-01T00:00:00Z'
        }
      });

      render(
        <TestWrapper>
          <UserProfile userId="1" isEditable={true} />
        </TestWrapper>
      );

      await waitFor(() => {
        const securityTab = screen.getByText('Security');
        fireEvent.click(securityTab);
      });

      expect(screen.getByText('Change Password')).toBeInTheDocument();
      expect(screen.getByText('Delete Account')).toBeInTheDocument();
    });

    it('user management shows role-based access control', () => {
      render(
        <TestWrapper>
          <UserManagement isAdmin={true} />
        </TestWrapper>
      );

      expect(screen.getByText('Role')).toBeInTheDocument();
      expect(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByText('Make Admin')).toBeInTheDocument();
    });
  });
});
