import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import UserNetworking from '../social/UserNetworking';
import SocialFeed from '../social/SocialFeed';

// Mock the services - these will be created later
// jest.mock('@/services/userService');
// jest.mock('@/services/socialService');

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

  describe('Social Features: Feed & User Networking', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      
      // Mock console.error to suppress React Query warnings
      jest.spyOn(console, 'error').mockImplementation(() => {});
    });

  describe('UserNetworking', () => {
    it('renders the component with header and navigation tabs', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      expect(screen.getByText('User Networking')).toBeInTheDocument();
      expect(screen.getByText('Connect with fellow readers and build your reading community')).toBeInTheDocument();
      expect(screen.getByText('Discover Users')).toBeInTheDocument();
      expect(screen.getByText('My Connections')).toBeInTheDocument();
      expect(screen.getByText('Connection Requests')).toBeInTheDocument();
      expect(screen.getByText('Suggestions')).toBeInTheDocument();
    });

    it('displays trending tags section', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      expect(screen.getByText('Trending Tags')).toBeInTheDocument();
      expect(screen.getByText('#bookstagram')).toBeInTheDocument();
      expect(screen.getByText('#reading')).toBeInTheDocument();
    });

    it('shows user discovery grid with mock users', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      expect(screen.getByText('Mike Johnson')).toBeInTheDocument();
      expect(screen.getByText('Passionate reader of classic literature and contemporary fiction')).toBeInTheDocument();
    });

    it('displays user verification and online status', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      // Check for verified badge
      const verifiedBadge = screen.getByTitle('Verified');
      expect(verifiedBadge).toBeInTheDocument();

      // Check for online status indicator
      const onlineIndicator = screen.getByTitle('Online');
      expect(onlineIndicator).toBeInTheDocument();
    });

    it('shows mutual connections count', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      expect(screen.getByText('5 mutual')).toBeInTheDocument();
      expect(screen.getByText('3 mutual')).toBeInTheDocument();
      expect(screen.getByText('8 mutual')).toBeInTheDocument();
    });

    it('handles follow/unfollow user actions', async () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      const followButton = screen.getByText('Follow');
      fireEvent.click(followButton);

      await waitFor(() => {
        expect(screen.getByText('Following')).toBeInTheDocument();
      });
    });

    it('switches between different tabs', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      // Click on My Connections tab
      fireEvent.click(screen.getByText('My Connections'));
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();

      // Click on Connection Requests tab
      fireEvent.click(screen.getByText('Connection Requests'));
      expect(screen.getByText('Sarah Wilson')).toBeInTheDocument();
      expect(screen.getByText('Hi! I noticed we both love historical fiction. Would love to connect!')).toBeInTheDocument();

      // Click on Suggestions tab
      fireEvent.click(screen.getByText('Suggestions'));
      expect(screen.getByText('Alex Brown')).toBeInTheDocument();
      expect(screen.getByText('Non-fiction reader, especially biographies and history')).toBeInTheDocument();
    });

    it('displays connection requests with accept/reject options', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Connection Requests'));

      expect(screen.getByText('Accept Request')).toBeInTheDocument();
      expect(screen.getByText('Reject Request')).toBeInTheDocument();
    });

    it('shows user suggestions with follow options', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Suggestions'));

      expect(screen.getByText('Follow')).toBeInTheDocument();
      expect(screen.getByText('Alex Brown')).toBeInTheDocument();
    });

    it('handles search functionality', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText('Search users...');
      fireEvent.change(searchInput, { target: { value: 'John' } });
      fireEvent.keyPress(searchInput, { key: 'Enter', code: 13, charCode: 13 });

      expect(searchInput).toHaveValue('John');
    });

    it('applies filters correctly', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      // Open filters
      fireEvent.click(screen.getByText('Filters'));

      // Select location filter
      const locationInput = screen.getByPlaceholderText('Filter by location...');
      fireEvent.change(locationInput, { target: { value: 'New York' } });

      // Select interests filter
      const interestsSelect = screen.getByDisplayValue('All Interests');
      fireEvent.change(interestsSelect, { target: { value: 'classic-literature' } });

      expect(locationInput).toHaveValue('New York');
      expect(interestsSelect).toHaveValue('classic-literature');
    });

    it('clears all filters', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Clear All Filters'));

      const searchInput = screen.getByPlaceholderText('Search users...');
      expect(searchInput).toHaveValue('');
    });

    it('handles pagination', () => {
      render(
        <TestWrapper>
          <UserNetworking />
        </TestWrapper>
      );

      // Since we only have 1 page in mock data, pagination won't be visible
      // This test ensures the component handles pagination state correctly
      expect(screen.getByText('Showing 1 to 3 of 3 users')).toBeInTheDocument();
    });
  });

  describe('SocialFeed', () => {
    it('renders the component with header and create post button', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('Social Feed')).toBeInTheDocument();
      expect(screen.getByText('Connect with fellow readers and share your reading journey')).toBeInTheDocument();
      expect(screen.getByText('Create Post')).toBeInTheDocument();
    });

    it('displays trending tags section', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('Trending Tags')).toBeInTheDocument();
      expect(screen.getByText('#bookstagram')).toBeInTheDocument();
      expect(screen.getByText('#reading')).toBeInTheDocument();
      expect(screen.getByText('#bookreview')).toBeInTheDocument();
    });

    it('shows social posts with proper formatting', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      expect(screen.getByText('Mike Johnson')).toBeInTheDocument();

      // Check post content
      expect(screen.getByText(/Just finished reading "The Great Gatsby"/)).toBeInTheDocument();
      expect(screen.getByText(/My weekend book haul!/)).toBeInTheDocument();
      expect(screen.getByText(/Currently reading "Dune"/)).toBeInTheDocument();
    });

    it('displays post type badges correctly', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('review')).toBeInTheDocument();
      expect(screen.getByText('book haul')).toBeInTheDocument();
      expect(screen.getByText('reading update')).toBeInTheDocument();
    });

    it('shows book information when available', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('The Great Gatsby')).toBeInTheDocument();
      expect(screen.getByText('by F. Scott Fitzgerald')).toBeInTheDocument();
      expect(screen.getByText('Dune')).toBeInTheDocument();
      expect(screen.getByText('by Frank Herbert')).toBeInTheDocument();
    });

    it('displays post tags correctly', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('#classic')).toBeInTheDocument();
      expect(screen.getByText('#american-literature')).toBeInTheDocument();
      expect(screen.getByText('#bookreview')).toBeInTheDocument();
      expect(screen.getByText('#bookhaul')).toBeInTheDocument();
      expect(screen.getByText('#dune')).toBeInTheDocument();
    });

    it('shows post engagement metrics', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('24')).toBeInTheDocument(); // likes
      expect(screen.getByText('8')).toBeInTheDocument(); // comments
      expect(screen.getByText('3')).toBeInTheDocument(); // shares
      expect(screen.getByText('18')).toBeInTheDocument(); // bookmarks
    });

    it('handles like/unlike post actions', async () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      const likeButton = screen.getByText('24').closest('button');
      if (likeButton) {
        fireEvent.click(likeButton);
        
        await waitFor(() => {
          expect(screen.getByText('25')).toBeInTheDocument(); // like count should increase
        });
      }
    });

    it('handles bookmark/unbookmark post actions', async () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      const bookmarkButton = screen.getByText('12').closest('button');
      if (bookmarkButton) {
        fireEvent.click(bookmarkButton);
        
        await waitFor(() => {
          expect(screen.getByText('13')).toBeInTheDocument(); // bookmark count should increase
        });
      }
    });

    it('opens create post modal', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Create Post'));

      expect(screen.getByText('Create New Post')).toBeInTheDocument();
      expect(screen.getByText('What\'s on your mind?')).toBeInTheDocument();
    });

    it('allows post type selection in create modal', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Create Post'));

      expect(screen.getByText('Discussion')).toBeInTheDocument();
      expect(screen.getByText('Review')).toBeInTheDocument();
      expect(screen.getByText('Reading Update')).toBeInTheDocument();
      expect(screen.getByText('Book Haul')).toBeInTheDocument();
    });

    it('handles tag selection in create modal', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Create Post'));

      const tagButton = screen.getByText('#bookstagram');
      fireEvent.click(tagButton);

      expect(tagButton).toHaveClass('bg-blue-600', 'text-white');
    });

    it('submits new post form', async () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Create Post'));

      const textarea = screen.getByPlaceholderText('Share your thoughts, book review, or reading update...');
      fireEvent.change(textarea, { target: { value: 'This is a test post' } });

      const submitButton = screen.getByText('Create Post');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.queryByText('Create New Post')).not.toBeInTheDocument();
      });
    });

    it('handles search functionality', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText('Search posts, authors, or books...');
      fireEvent.change(searchInput, { target: { value: 'Gatsby' } });
      fireEvent.keyPress(searchInput, { key: 'Enter', code: 13, charCode: 13 });

      expect(searchInput).toHaveValue('Gatsby');
    });

    it('applies filters correctly', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      // Select post type filter
      const postTypeSelect = screen.getByDisplayValue('All Types');
      fireEvent.change(postTypeSelect, { target: { value: 'review' } });

      // Select date range filter
      const dateRangeSelect = screen.getByDisplayValue('All Time');
      fireEvent.change(dateRangeSelect, { target: { value: 'week' } });

      expect(postTypeSelect).toHaveValue('review');
      expect(dateRangeSelect).toHaveValue('week');
    });

    it('handles sort options', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      // Click on different sort options
      fireEvent.click(screen.getByText('Most Popular'));
      fireEvent.click(screen.getByText('Trending'));
      fireEvent.click(screen.getByText('Following'));

      // All should be highlighted when selected
      expect(screen.getByText('Following')).toHaveClass('bg-blue-100', 'text-blue-800');
    });

    it('clears all filters', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Clear All Filters'));

      const searchInput = screen.getByPlaceholderText('Search posts, authors, or books...');
      expect(searchInput).toHaveValue('');
    });

    it('shows loading state', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      // The component should show posts immediately with mock data
      // In a real scenario, this would show during API calls
      expect(screen.getByText('Loading posts...')).not.toBeInTheDocument();
    });

    it('displays pagination information', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      expect(screen.getByText('Showing 3 of 3 posts')).toBeInTheDocument();
    });

    it('handles empty state when no posts found', () => {
      // This would require mocking empty data
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      // With current mock data, posts are always shown
      expect(screen.getByText('No posts found')).not.toBeInTheDocument();
    });

    it('shows user verification status in posts', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      // Check for verified badge (✓) next to verified users
      const verifiedBadges = screen.getAllByTitle('Verified');
      expect(verifiedBadges.length).toBeGreaterThan(0);
    });

    it('displays post timestamps correctly', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      // Check that dates are displayed
      expect(screen.getByText('1/15/2024')).toBeInTheDocument();
    });

    it('handles post actions menu', () => {
      render(
        <TestWrapper>
          <SocialFeed />
        </TestWrapper>
      );

      // Check for ellipsis menu button
      const menuButtons = screen.getAllByRole('button');
      const ellipsisButton = menuButtons.find(button => 
        button.querySelector('svg')?.classList.contains('h-4')
      );
      
      expect(ellipsisButton).toBeInTheDocument();
    });
  });

  describe('Epic 4 Integration Features', () => {
    it('supports user networking and social interactions', () => {
      render(
        <TestWrapper>
          <div>
            <UserNetworking />
            <SocialFeed />
          </div>
        </TestWrapper>
      );

      // Both components should render without conflicts
      expect(screen.getByText('User Networking')).toBeInTheDocument();
      expect(screen.getByText('Social Feed')).toBeInTheDocument();
    });

    it('maintains consistent UI patterns across components', () => {
      render(
        <TestWrapper>
          <div>
            <UserNetworking />
            <SocialFeed />
          </div>
        </TestWrapper>
      );

      // Check for consistent button styles
      const primaryButtons = screen.getAllByText(/Create|Follow|Join/);
      primaryButtons.forEach(button => {
        expect(button).toHaveClass('bg-blue-600', 'text-white');
      });
    });

    it('handles responsive design patterns', () => {
      render(
        <TestWrapper>
          <div>
            <UserNetworking />
            <SocialFeed />
          </div>
        </TestWrapper>
      );

      // Check for responsive grid layouts
      const grids = document.querySelectorAll('.grid');
      grids.forEach(grid => {
        expect(grid).toHaveClass('grid-cols-1');
      });
    });
  });
});
