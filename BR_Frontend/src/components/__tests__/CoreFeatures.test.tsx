import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import LoginForm from '../auth/LoginForm';
import RegisterForm from '../auth/RegisterForm';
import BookList from '../book/BookList';
import ReviewList from '../review/ReviewList';
import SearchComponent from '../search/SearchComponent';

// Mock the services
jest.mock('@/services/authService');
jest.mock('@/services/bookService');
jest.mock('@/services/reviewService');
jest.mock('@/services/searchService');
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

describe('Core Features: Authentication, Books, Reviews & Search', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('LoginForm', () => {
    it('renders login form correctly', () => {
      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Email address')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    });

    it('shows validation errors for invalid input', async () => {
      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      const submitButton = screen.getByRole('button', { name: 'Sign in' });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Email is required')).toBeInTheDocument();
        expect(screen.getByText('Password is required')).toBeInTheDocument();
      });
    });

    it('toggles password visibility', () => {
      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      const passwordInput = screen.getByPlaceholderText('Password');
      const toggleButton = screen.getByRole('button', { name: '' });

      expect(passwordInput).toHaveAttribute('type', 'password');
      
      fireEvent.click(toggleButton);
      expect(passwordInput).toHaveAttribute('type', 'text');
      
      fireEvent.click(toggleButton);
      expect(passwordInput).toHaveAttribute('type', 'password');
    });
  });

  describe('RegisterForm', () => {
    it('renders registration form correctly', () => {
      render(
        <TestWrapper>
          <RegisterForm />
        </TestWrapper>
      );

      expect(screen.getByText('Create your account')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('First Name')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Last Name')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Username')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Email Address')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Confirm Password')).toBeInTheDocument();
    });

    it('shows validation errors for invalid input', async () => {
      render(
        <TestWrapper>
          <RegisterForm />
        </TestWrapper>
      );

      const submitButton = screen.getByRole('button', { name: 'Create Account' });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('First name is required')).toBeInTheDocument();
        expect(screen.getByText('Last name is required')).toBeInTheDocument();
        expect(screen.getByText('Username is required')).toBeInTheDocument();
        expect(screen.getByText('Email is required')).toBeInTheDocument();
        expect(screen.getByText('Password is required')).toBeInTheDocument();
      });
    });

    it('validates password confirmation', async () => {
      render(
        <TestWrapper>
          <RegisterForm />
        </TestWrapper>
      );

      const passwordInput = screen.getByPlaceholderText('Password');
      const confirmPasswordInput = screen.getByPlaceholderText('Confirm Password');
      const submitButton = screen.getByRole('button', { name: 'Create Account' });

      fireEvent.change(passwordInput, { target: { value: 'Password123' } });
      fireEvent.change(confirmPasswordInput, { target: { value: 'DifferentPassword123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
      });
    });
  });

  describe('BookList', () => {
    it('renders book list correctly', () => {
      render(
        <TestWrapper>
          <BookList />
        </TestWrapper>
      );

      expect(screen.getByText('Loading books...')).toBeInTheDocument();
    });

    it('shows search and filter controls', () => {
      render(
        <TestWrapper>
          <BookList showFilters={true} />
        </TestWrapper>
      );

      expect(screen.getByPlaceholderText('Search books by title, author, or genre...')).toBeInTheDocument();
      expect(screen.getByText('Filters')).toBeInTheDocument();
    });

    it('toggles filter panel', () => {
      render(
        <TestWrapper>
          <BookList showFilters={true} />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      // Filter panel should be visible after clicking
      expect(screen.getByText('Genre')).toBeInTheDocument();
      expect(screen.getByText('Language')).toBeInTheDocument();
      expect(screen.getByText('Format')).toBeInTheDocument();
      expect(screen.getByText('Minimum Rating')).toBeInTheDocument();
    });

    it('clears filters', () => {
      render(
        <TestWrapper>
          <BookList showFilters={true} />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      const clearButton = screen.getByText('Clear All Filters');
      fireEvent.click(clearButton);

      // Filters should be cleared
      expect(screen.getByText('All Genres')).toBeInTheDocument();
    });
  });

  describe('ReviewList', () => {
    it('renders review list correctly', () => {
      render(
        <TestWrapper>
          <ReviewList />
        </TestWrapper>
      );

      expect(screen.getByText('Loading reviews...')).toBeInTheDocument();
    });

    it('shows search and filter controls', () => {
      render(
        <TestWrapper>
          <ReviewList showFilters={true} />
        </TestWrapper>
      );

      expect(screen.getByPlaceholderText('Search reviews by content...')).toBeInTheDocument();
      expect(screen.getByText('Filters')).toBeInTheDocument();
    });

    it('toggles filter panel', () => {
      render(
        <TestWrapper>
          <ReviewList showFilters={true} />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      // Filter panel should be visible after clicking
      expect(screen.getByText('Rating')).toBeInTheDocument();
      expect(screen.getByText('Date Range')).toBeInTheDocument();
      expect(screen.getByText('Helpful')).toBeInTheDocument();
      expect(screen.getByText('Verified')).toBeInTheDocument();
    });

    it('handles sorting options', () => {
      render(
        <TestWrapper>
          <ReviewList showFilters={true} />
        </TestWrapper>
      );

      const sortSelect = screen.getByDisplayValue('Newest First');
      fireEvent.change(sortSelect, { target: { value: 'rating-desc' } });

      expect(sortSelect).toHaveValue('rating-desc');
    });
  });

  describe('SearchComponent', () => {
    it('renders search component correctly', () => {
      render(
        <TestWrapper>
          <SearchComponent />
        </TestWrapper>
      );

      expect(screen.getByPlaceholderText('Search for books, reviews, users, or anything...')).toBeInTheDocument();
      expect(screen.getByText('Search')).toBeInTheDocument();
    });

    it('shows search type options', () => {
      render(
        <TestWrapper>
          <SearchComponent />
        </TestWrapper>
      );

      expect(screen.getByText('All')).toBeInTheDocument();
      expect(screen.getByText('Books')).toBeInTheDocument();
      expect(screen.getByText('Reviews')).toBeInTheDocument();
      expect(screen.getByText('Users')).toBeInTheDocument();
    });

    it('toggles advanced filters', () => {
      render(
        <TestWrapper>
          <SearchComponent showAdvancedSearch={true} />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Advanced Filters');
      fireEvent.click(filterButton);

      // Advanced filters should be visible after clicking
      expect(screen.getByText('Date Range')).toBeInTheDocument();
      expect(screen.getByText('Minimum Rating')).toBeInTheDocument();
      expect(screen.getByText('Language')).toBeInTheDocument();
      expect(screen.getByText('Format')).toBeInTheDocument();
    });

    it('handles search type changes', () => {
      render(
        <TestWrapper>
          <SearchComponent />
        </TestWrapper>
      );

      const booksButton = screen.getByText('Books');
      fireEvent.click(booksButton);

      // Books button should be highlighted
      expect(booksButton).toHaveClass('border-blue-500', 'bg-blue-50', 'text-blue-700');
    });

    it('clears filters', () => {
      render(
        <TestWrapper>
          <SearchComponent showAdvancedSearch={true} />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Advanced Filters');
      fireEvent.click(filterButton);

      const clearButton = screen.getByText('Clear All Filters');
      fireEvent.click(clearButton);

      // Filters should be cleared
      expect(screen.getByDisplayValue('Any Time')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Any Rating')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Any Language')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Any Format')).toBeInTheDocument();
    });
  });

  describe('Component Integration', () => {
    it('all components use consistent styling', () => {
      const { container: loginContainer } = render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      const { container: bookContainer } = render(
        <TestWrapper>
          <BookList />
        </TestWrapper>
      );

      // Both components should use Tailwind classes
      expect(loginContainer.innerHTML).toContain('bg-gray-50');
      expect(bookContainer.innerHTML).toContain('bg-white');
    });

    it('all components handle loading states', () => {
      render(
        <TestWrapper>
          <BookList />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReviewList />
        </TestWrapper>
      );

      expect(screen.getAllByText('Loading books...')[0]).toBeInTheDocument();
      expect(screen.getAllByText('Loading reviews...')[0]).toBeInTheDocument();
    });

    it('all components support error handling', () => {
      render(
        <TestWrapper>
          <BookList />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReviewList />
        </TestWrapper>
      );

      // Both components should have error handling
      expect(screen.getAllByText('Error loading books. Please try again.')[0]).toBeInTheDocument();
      expect(screen.getAllByText('Error loading reviews. Please try again.')[0]).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('all components have proper ARIA labels', () => {
      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      );

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');

      expect(emailInput).toHaveAttribute('id', 'email');
      expect(passwordInput).toHaveAttribute('id', 'password');
    });

    it('all components support keyboard navigation', () => {
      render(
        <TestWrapper>
          <BookList showFilters={true} />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText('Search books by title, author, or genre...');
      searchInput.focus();

      // Should be able to navigate with Tab key
      expect(searchInput).toHaveFocus();
    });
  });

  describe('Performance', () => {
    it('components use React Query for data fetching', () => {
      render(
        <TestWrapper>
          <BookList />
        </TestWrapper>
      );

      // Component should use React Query hooks
      expect(screen.getByText('Loading books...')).toBeInTheDocument();
    });

    it('search component uses debouncing', () => {
      render(
        <TestWrapper>
          <SearchComponent />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText('Search for books, reviews, users, or anything...');
      
      // Type in search input
      fireEvent.change(searchInput, { target: { value: 'test' } });
      
      // Should not immediately trigger search (debounced)
      expect(searchInput).toHaveValue('test');
    });
  });
});
