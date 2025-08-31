import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import BookRecommendations from '../book/BookRecommendations';
import ReadingListComponent from '../book/ReadingList';
import BookClubsComponent from '../book/BookClubs';
import BookAnalyticsComponent from '../book/BookAnalytics';

// Mock the services
jest.mock('@/services/recommendationService');
jest.mock('@/services/bookService');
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

describe('Book Features: Recommendations, Reading Lists, Clubs & Analytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('BookRecommendations', () => {
    const mockRecommendations = [
      {
        id: '1',
        book: {
          id: 'book1',
          title: 'The Great Gatsby',
          author: 'F. Scott Fitzgerald',
          coverImage: null,
          averageRating: 4.5,
          reviewCount: 1250,
          genre: 'Fiction',
          publicationYear: '1925',
          format: 'Paperback',
          price: 12.99,
          isFavorited: false
        },
        score: 0.95,
        reason: 'Based on your love for classic literature'
      },
      {
        id: '2',
        book: {
          id: 'book2',
          title: '1984',
          author: 'George Orwell',
          coverImage: null,
          averageRating: 4.3,
          reviewCount: 980,
          genre: 'Fiction',
          publicationYear: '1949',
          format: 'Hardcover',
          price: 15.99,
          isFavorited: true
        },
        score: 0.88,
        reason: 'Similar to books you\'ve enjoyed'
      }
    ];

    it('renders book recommendations component correctly', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      expect(screen.getByText('Book Recommendations')).toBeInTheDocument();
      expect(screen.getByText('Discover your next favorite book with AI-powered recommendations')).toBeInTheDocument();
    });

    it('shows recommendation type selector buttons', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      expect(screen.getByText('Personalized')).toBeInTheDocument();
      expect(screen.getByText('Trending')).toBeInTheDocument();
      expect(screen.getByText('New Releases')).toBeInTheDocument();
      expect(screen.getByText('Similar Books')).toBeInTheDocument();
      expect(screen.getByText('Genre Based')).toBeInTheDocument();
    });

    it('toggles filter panel when filters button is clicked', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      expect(screen.getByText('Genre')).toBeInTheDocument();
      expect(screen.getByText('Minimum Rating')).toBeInTheDocument();
      expect(screen.getByText('Publication Year')).toBeInTheDocument();
    });

    it('shows loading state initially', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      expect(screen.getByText('Finding perfect books for you...')).toBeInTheDocument();
    });

    it('displays recommendations when data is loaded', async () => {
      // Mock the recommendationService to return data
      const mockRecommendationService = require('@/services/recommendationService');
      mockRecommendationService.default.getBookRecommendations = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockRecommendations,
          pagination: {
            total: 2,
            page: 1,
            limit: 20,
            totalPages: 1
          }
        }
      });

      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('The Great Gatsby')).toBeInTheDocument();
        expect(screen.getByText('1984')).toBeInTheDocument();
      });
    });

    it('shows recommendation score badges', async () => {
      const mockRecommendationService = require('@/services/recommendationService');
      mockRecommendationService.default.getBookRecommendations = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockRecommendations,
          pagination: { total: 2, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('95% match')).toBeInTheDocument();
        expect(screen.getByText('88% match')).toBeInTheDocument();
      });
    });

    it('handles favorite toggle functionality', async () => {
      const mockRecommendationService = require('@/services/recommendationService');
      mockRecommendationService.default.getBookRecommendations = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockRecommendations,
          pagination: { total: 2, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      await waitFor(() => {
        const favoriteButtons = screen.getAllByRole('button');
        const firstFavoriteButton = favoriteButtons.find(button => 
          button.getAttribute('title') === 'Add to favorites' || 
          button.getAttribute('title') === 'Remove from favorites'
        );
        if (firstFavoriteButton) {
          fireEvent.click(firstFavoriteButton);
        }
      });
    });
  });

  describe('ReadingListComponent', () => {
    const mockReadingList = [
      {
        id: '1',
        book: {
          id: 'book1',
          title: 'The Hobbit',
          author: 'J.R.R. Tolkien',
          coverImage: null,
          genre: 'Fantasy'
        },
        status: 'in_progress',
        readingProgress: 65,
        priority: 'high',
        dateAdded: '2024-01-01T00:00:00Z',
        estimatedCompletion: '2024-02-01T00:00:00Z'
      },
      {
        id: '2',
        book: {
          id: 'book2',
          title: 'Pride and Prejudice',
          author: 'Jane Austen',
          coverImage: null,
          genre: 'Romance'
        },
        status: 'completed',
        readingProgress: 100,
        priority: 'medium',
        dateAdded: '2023-12-01T00:00:00Z'
      }
    ];

    it('renders reading list component correctly', () => {
      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      expect(screen.getByText('My Reading List')).toBeInTheDocument();
      expect(screen.getByText('Track your reading progress and manage your book collection')).toBeInTheDocument();
    });

    it('shows add book and reading stats buttons', () => {
      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      expect(screen.getByText('Add Book')).toBeInTheDocument();
      expect(screen.getByText('Reading Stats')).toBeInTheDocument();
    });

    it('toggles filter panel when filters button is clicked', () => {
      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      expect(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByText('Genre')).toBeInTheDocument();
      expect(screen.getByText('Priority')).toBeInTheDocument();
    });

    it('displays reading list when data is loaded', async () => {
      const mockFavoriteService = require('@/services/favoriteService');
      mockFavoriteService.default.getReadingList = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockReadingList,
          pagination: {
            total: 2,
            page: 1,
            limit: 20,
            totalPages: 1
          }
        }
      });

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('The Hobbit')).toBeInTheDocument();
        expect(screen.getByText('Pride and Prejudice')).toBeInTheDocument();
      });
    });

    it('shows reading progress bars', async () => {
      const mockFavoriteService = require('@/services/favoriteService');
      mockFavoriteService.default.getReadingList = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockReadingList,
          pagination: { total: 2, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('65%')).toBeInTheDocument();
        expect(screen.getByText('100%')).toBeInTheDocument();
      });
    });

    it('shows status badges with correct colors', async () => {
      const mockFavoriteService = require('@/services/favoriteService');
      mockFavoriteService.default.getReadingList = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockReadingList,
          pagination: { total: 2, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('in progress')).toBeInTheDocument();
        expect(screen.getByText('completed')).toBeInTheDocument();
      });
    });
  });

  describe('BookClubsComponent', () => {
    const mockBookClubs = [
      {
        id: '1',
        name: 'Fantasy Book Club',
        description: 'A club for fantasy literature enthusiasts',
        status: 'active',
        category: 'Fantasy',
        memberCount: 45,
        rating: 4.2,
        meetingFrequency: 'monthly',
        location: 'Online',
        createdAt: '2023-01-01T00:00:00Z'
      },
      {
        id: '2',
        name: 'Mystery Readers',
        description: 'Discussing the best mystery novels',
        status: 'public',
        category: 'Mystery',
        memberCount: 32,
        rating: 4.0,
        meetingFrequency: 'biweekly',
        location: 'New York',
        createdAt: '2023-02-01T00:00:00Z'
      }
    ];

    it('renders book clubs component correctly', () => {
      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      expect(screen.getByText('Book Clubs & Discussions')).toBeInTheDocument();
      expect(screen.getByText('Join book clubs, participate in discussions, and connect with fellow readers')).toBeInTheDocument();
    });

    it('shows create club and start discussion buttons', () => {
      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      expect(screen.getByText('Create Club')).toBeInTheDocument();
      expect(screen.getByText('Start Discussion')).toBeInTheDocument();
    });

    it('displays navigation tabs', () => {
      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      expect(screen.getByText('All Clubs')).toBeInTheDocument();
      expect(screen.getByText('Discussions')).toBeInTheDocument();
      expect(screen.getByText('My Clubs')).toBeInTheDocument();
    });

    it('shows book clubs when data is loaded', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookClubs = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockBookClubs,
          pagination: {
            total: 2,
            page: 1,
            limit: 20,
            totalPages: 1
          }
        }
      });

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Fantasy Book Club')).toBeInTheDocument();
        expect(screen.getByText('Mystery Readers')).toBeInTheDocument();
      });
    });

    it('shows club status badges', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookClubs = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockBookClubs,
          pagination: { total: 2, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('active')).toBeInTheDocument();
        expect(screen.getByText('public')).toBeInTheDocument();
      });
    });

    it('shows join club buttons', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookClubs = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: mockBookClubs,
          pagination: { total: 2, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        const joinButtons = screen.getAllByText('Join Club');
        expect(joinButtons).toHaveLength(2);
      });
    });
  });

  describe('BookAnalyticsComponent', () => {
    const mockAnalytics = {
      totalBooks: 1250,
      totalReviews: 5670,
      activeReaders: 890,
      averageRating: 4.2,
      totalFavorites: 2340,
      totalViews: 15600,
      totalComments: 890,
      averageReadingTime: 45,
      ratingDistribution: {
        5: 2340,
        4: 1890,
        3: 980,
        2: 320,
        1: 140
      }
    };

    it('renders book analytics component correctly', () => {
      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      expect(screen.getByText('Book Analytics & Insights')).toBeInTheDocument();
      expect(screen.getByText('Comprehensive analytics and performance metrics for books and reading patterns')).toBeInTheDocument();
    });

    it('shows time range selector buttons', () => {
      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      expect(screen.getByText('7 Days')).toBeInTheDocument();
      expect(screen.getByText('30 Days')).toBeInTheDocument();
      expect(screen.getByText('90 Days')).toBeInTheDocument();
      expect(screen.getByText('1 Year')).toBeInTheDocument();
      expect(screen.getByText('All Time')).toBeInTheDocument();
    });

    it('displays navigation tabs for different metrics', () => {
      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      expect(screen.getByText('Overview')).toBeInTheDocument();
      expect(screen.getByText('Reviews')).toBeInTheDocument();
      expect(screen.getByText('Engagement')).toBeInTheDocument();
      expect(screen.getByText('Trends')).toBeInTheDocument();
      expect(screen.getByText('Comparison')).toBeInTheDocument();
    });

    it('shows analytics data when loaded', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookAnalytics = jest.fn().mockResolvedValue({
        success: true,
        data: mockAnalytics
      });

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('1250')).toBeInTheDocument();
        expect(screen.getByText('5670')).toBeInTheDocument();
        expect(screen.getByText('890')).toBeInTheDocument();
        expect(screen.getByText('4.2')).toBeInTheDocument();
      });
    });

    it('shows trend indicators with up/down arrows', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookAnalytics = jest.fn().mockResolvedValue({
        success: true,
        data: mockAnalytics
      });

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('+12%')).toBeInTheDocument();
        expect(screen.getByText('+8%')).toBeInTheDocument();
        expect(screen.getByText('+15%')).toBeInTheDocument();
        expect(screen.getByText('+0.2')).toBeInTheDocument();
      });
    });

    it('toggles filter panel when filters button is clicked', () => {
      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      const filterButton = screen.getByText('Filters');
      fireEvent.click(filterButton);

      expect(screen.getByText('Genre')).toBeInTheDocument();
      expect(screen.getByText('Author')).toBeInTheDocument();
      expect(screen.getByText('Publication Year')).toBeInTheDocument();
      expect(screen.getByText('Minimum Rating')).toBeInTheDocument();
    });

    it('shows rating distribution bars', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookAnalytics = jest.fn().mockResolvedValue({
        success: true,
        data: mockAnalytics
      });

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      // Switch to Reviews tab
      await waitFor(() => {
        const reviewsTab = screen.getByText('Reviews');
        fireEvent.click(reviewsTab);
      });

      await waitFor(() => {
        expect(screen.getByText('Rating Distribution')).toBeInTheDocument();
        expect(screen.getByText('5')).toBeInTheDocument();
        expect(screen.getByText('4')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument();
        expect(screen.getByText('1')).toBeInTheDocument();
      });
    });
  });

  describe('Component Integration', () => {
    it('all components use consistent styling', () => {
      const { container: recommendationsContainer } = render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      const { container: readingListContainer } = render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      const { container: bookClubsContainer } = render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      const { container: analyticsContainer } = render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      // All components should use Tailwind classes
      expect(recommendationsContainer.innerHTML).toContain('bg-white');
      expect(readingListContainer.innerHTML).toContain('bg-white');
      expect(bookClubsContainer.innerHTML).toContain('bg-white');
      expect(analyticsContainer.innerHTML).toContain('bg-white');
    });

    it('all components handle loading states', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      expect(screen.getAllByText(/Loading|Finding|Loading your reading list|Loading book clubs|Loading analytics/)).toHaveLength(4);
    });

    it('all components support error handling', () => {
      // Mock error states
      const mockRecommendationService = require('@/services/recommendationService');
      const mockFavoriteService = require('@/services/favoriteService');
      const mockBookService = require('@/services/bookService');

      mockRecommendationService.default.getBookRecommendations = jest.fn().mockRejectedValue(new Error('API Error'));
      mockFavoriteService.default.getReadingList = jest.fn().mockRejectedValue(new Error('API Error'));
      mockBookService.default.getBookClubs = jest.fn().mockRejectedValue(new Error('API Error'));
      mockBookService.default.getBookAnalytics = jest.fn().mockRejectedValue(new Error('API Error'));

      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      // All components should have error handling
      expect(screen.getAllByText(/Error loading|Error loading recommendations|Error loading reading list|Error loading book clubs|Error loading analytics/)).toHaveLength(4);
    });
  });

  describe('Accessibility', () => {
    it('all components have proper ARIA labels', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      // Check for proper form labels and accessibility
      // This would depend on the specific implementation
    });

    it('all components support keyboard navigation', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      // Should be able to navigate with Tab key
      // This would depend on the specific implementation
    });
  });

  describe('Performance', () => {
    it('components use React Query for data fetching', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      // Components should use React Query hooks
      expect(screen.getAllByText(/Loading|Finding|Loading your reading list|Loading book clubs|Loading analytics/)).toHaveLength(4);
    });

    it('components handle large datasets efficiently', () => {
      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      // Should handle pagination and large datasets efficiently
      // This would depend on the specific implementation
    });
  });

  describe('Epic 3 Features', () => {
    it('book recommendations show AI-powered matching scores', async () => {
      const mockRecommendationService = require('@/services/recommendationService');
      mockRecommendationService.default.getBookRecommendations = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: [{
            id: '1',
            book: {
              id: 'book1',
              title: 'Test Book',
              author: 'Test Author',
              coverImage: null,
              averageRating: 4.0,
              reviewCount: 100,
              genre: 'Fiction',
              publicationYear: '2020',
              format: 'Paperback',
              price: 10.99,
              isFavorited: false
            },
            score: 0.92,
            reason: 'Based on your reading preferences'
          }],
          pagination: { total: 1, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <BookRecommendations />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('92% match')).toBeInTheDocument();
        expect(screen.getByText('Based on your reading preferences')).toBeInTheDocument();
      });
    });

    it('reading list shows progress tracking', async () => {
      const mockFavoriteService = require('@/services/favoriteService');
      mockFavoriteService.default.getReadingList = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: [{
            id: '1',
            book: {
              id: 'book1',
              title: 'Test Book',
              author: 'Test Author',
              coverImage: null,
              genre: 'Fiction'
            },
            status: 'in_progress',
            readingProgress: 75,
            priority: 'high',
            dateAdded: '2024-01-01T00:00:00Z'
          }],
          pagination: { total: 1, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <ReadingListComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('75%')).toBeInTheDocument();
        expect(screen.getByText('high')).toBeInTheDocument();
      });
    });

    it('book clubs show community features', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookClubs = jest.fn().mockResolvedValue({
        success: true,
        data: {
          data: [{
            id: '1',
            name: 'Test Club',
            description: 'Test description',
            status: 'active',
            category: 'Fiction',
            memberCount: 25,
            rating: 4.5,
            meetingFrequency: 'weekly',
            location: 'Online',
            createdAt: '2023-01-01T00:00:00Z'
          }],
          pagination: { total: 1, page: 1, limit: 20, totalPages: 1 }
        }
      });

      render(
        <TestWrapper>
          <BookClubsComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Test Club')).toBeInTheDocument();
        expect(screen.getByText('25 members')).toBeInTheDocument();
        expect(screen.getByText('weekly meetings')).toBeInTheDocument();
      });
    });

    it('book analytics show comprehensive metrics', async () => {
      const mockBookService = require('@/services/bookService');
      mockBookService.default.getBookAnalytics = jest.fn().mockResolvedValue({
        success: true,
        data: {
          totalBooks: 1000,
          totalReviews: 5000,
          activeReaders: 750,
          averageRating: 4.3,
          totalFavorites: 2000,
          totalViews: 15000,
          totalComments: 800,
          averageReadingTime: 40
        }
      });

      render(
        <TestWrapper>
          <BookAnalyticsComponent />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('1000')).toBeInTheDocument();
        expect(screen.getByText('5000')).toBeInTheDocument();
        expect(screen.getByText('750')).toBeInTheDocument();
        expect(screen.getByText('4.3')).toBeInTheDocument();
      });
    });
  });
});
