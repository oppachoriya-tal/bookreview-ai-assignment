# BookReview Frontend - API Integration Guide

## 🌐 Overview

This document provides comprehensive information about how the BookReview Frontend integrates with the backend API. The integration follows RESTful principles with proper error handling, authentication, and data management.

## 🔗 API Base Configuration

### Environment Setup
```typescript
// .env.local
VITE_API_BASE_URL=http://localhost:3000/api
VITE_APP_NAME=Book Review Platform
VITE_ENABLE_RECOMMENDATIONS=true
VITE_DEBUG_MODE=true
```

### API Client Configuration
```typescript
// src/services/api.ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});
```

## 🔐 Authentication Integration

### JWT Token Management
```typescript
// Request interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor with token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const response = await axios.post('/auth/refresh', { refreshToken });
        const { token } = response.data.data;
        
        localStorage.setItem('accessToken', token);
        error.config.headers.Authorization = `Bearer ${token}`;
        
        return api(error.config);
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/auth/login';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);
```

### Authentication Endpoints

#### 1. User Registration
```typescript
// POST /api/auth/register
interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

interface RegisterResponse {
  success: boolean;
  data: {
    user: AuthUser;
    message: string;
  };
}

// Usage
const response = await authService.register('John Doe', 'john@example.com', 'password123');
```

#### 2. User Login
```typescript
// POST /api/auth/login
interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

interface LoginResponse {
  success: boolean;
  data: {
    user: AuthUser;
    message: string;
  };
}

// Usage
const response = await authService.login('john@example.com', 'password123', true);
```

#### 3. Token Refresh
```typescript
// POST /api/auth/refresh
interface RefreshRequest {
  refreshToken: string;
}

interface RefreshResponse {
  success: boolean;
  data: {
    token: string;
    message: string;
  };
}
```

#### 4. User Logout
```typescript
// POST /api/auth/logout
// No request body required
// Clears tokens from localStorage
```

## 📚 Book Management Integration

### Book Endpoints

#### 1. Get All Books
```typescript
// GET /api/books
interface BookSearchParams {
  query?: string;
  genre?: string;
  minRating?: number;
  publishedYear?: number;
  page?: number;
  limit?: number;
  sortBy?: 'title' | 'author' | 'rating' | 'publishedYear' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Usage
const books = await bookService.getBooks({
  page: 1,
  limit: 20,
  sortBy: 'rating',
  sortOrder: 'desc'
});
```

#### 2. Get Book by ID
```typescript
// GET /api/books/:id
interface BookWithDetails extends Book {
  reviews: Review[];
  isFavorite?: boolean;
}

// Usage
const book = await bookService.getBookById('book-uuid-123');
```

#### 3. Search Books
```typescript
// GET /api/books/search
// Query parameters: query, genre, minRating, publishedYear, page, limit, sortBy, sortOrder

// Usage
const searchResults = await bookService.searchBooks('Harry Potter', {
  genre: 'Fantasy',
  minRating: 4,
  page: 1,
  limit: 10
});
```

#### 4. Create Book (Admin)
```typescript
// POST /api/books
interface CreateBookRequest {
  title: string;
  author: string;
  description?: string;
  coverImageUrl?: string;
  genres: string[];
  publishedYear?: number;
}

// Usage
const newBook = await bookService.createBook({
  title: 'The Great Gatsby',
  author: 'F. Scott Fitzgerald',
  description: 'A story of the fabulously wealthy Jay Gatsby...',
  genres: ['Fiction', 'Classic'],
  publishedYear: 1925
});
```

#### 5. Update Book (Admin)
```typescript
// PUT /api/books/:id
interface UpdateBookRequest extends Partial<CreateBookRequest> {}

// Usage
const updatedBook = await bookService.updateBook('book-uuid-123', {
  description: 'Updated description...'
});
```

#### 6. Delete Book (Admin)
```typescript
// DELETE /api/books/:id

// Usage
await bookService.deleteBook('book-uuid-123');
```

## ⭐ Review System Integration

### Review Endpoints

#### 1. Get All Reviews
```typescript
// GET /api/reviews
interface ReviewSearchParams {
  bookId?: string;
  userId?: string;
  rating?: number;
  page?: number;
  limit?: number;
  sortBy?: 'rating' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

// Usage
const reviews = await reviewService.getReviews({
  bookId: 'book-uuid-123',
  rating: 5,
  page: 1,
  limit: 10
});
```

#### 2. Get Book Reviews
```typescript
// GET /api/books/:id/reviews
// Returns reviews for a specific book

// Usage
const bookReviews = await reviewService.getBookReviews('book-uuid-123', {
  page: 1,
  limit: 20,
  sortBy: 'createdAt',
  sortOrder: 'desc'
});
```

#### 3. Create Review
```typescript
// POST /api/reviews
interface CreateReviewRequest {
  bookId: string;
  text: string;
  rating: number;
}

// Usage
const newReview = await reviewService.createReview({
  bookId: 'book-uuid-123',
  text: 'This is an amazing book! Highly recommended.',
  rating: 5
});
```

#### 4. Update Review
```typescript
// PUT /api/reviews/:id
interface UpdateReviewRequest {
  text?: string;
  rating?: number;
}

// Usage
const updatedReview = await reviewService.updateReview('review-uuid-123', {
  text: 'Updated review text...',
  rating: 4
});
```

#### 5. Delete Review
```typescript
// DELETE /api/reviews/:id

// Usage
await reviewService.deleteReview('review-uuid-123');
```

## ❤️ Favorites Integration

### Favorite Endpoints

#### 1. Get User Favorites
```typescript
// GET /api/users/:id/favorites
interface Favorite {
  id: string;
  userId: string;
  bookId: string;
  book: Book;
  createdAt: string;
}

// Usage
const favorites = await favoriteService.getUserFavorites('user-uuid-123', {
  page: 1,
  limit: 20
});
```

#### 2. Add to Favorites
```typescript
// POST /api/favorites
interface AddFavoriteRequest {
  bookId: string;
}

// Usage
const favorite = await favoriteService.addToFavorites('book-uuid-123');
```

#### 3. Remove from Favorites
```typescript
// DELETE /api/favorites/:bookId

// Usage
await favoriteService.removeFromFavorites('book-uuid-123');
```

#### 4. Check Favorite Status
```typescript
// GET /api/favorites/:bookId
// Returns 200 if book is favorited, 404 if not

// Usage
const isFavorite = await favoriteService.checkIfFavorite('book-uuid-123');
```

## 🎯 Recommendation System Integration

### Recommendation Endpoints

#### 1. Get Personalized Recommendations
```typescript
// GET /api/recommendations
interface Recommendation {
  book: Book;
  reason: string;
  confidence: number;
}

interface RecommendationResponse {
  recommendations: Recommendation[];
  totalCount: number;
}

// Usage
const recommendations = await recommendationService.getPersonalizedRecommendations(10);
```

#### 2. Get Top Rated Books
```typescript
// GET /api/recommendations/top-rated

// Usage
const topRated = await recommendationService.getTopRatedBooks(20);
```

#### 3. Get Similar Books
```typescript
// GET /api/recommendations/similar/:bookId

// Usage
const similarBooks = await recommendationService.getSimilarBooks('book-uuid-123', 10);
```

#### 4. Get Trending Books
```typescript
// GET /api/recommendations/trending
// Query parameters: period (daily, weekly, monthly), limit

// Usage
const trending = await recommendationService.getTrendingBooks('weekly', 15);
```

## 👤 User Profile Integration

### User Endpoints

#### 1. Get User Profile
```typescript
// GET /api/users/profile
interface UserProfile extends User {
  reviewCount: number;
  averageRating: number;
  favoriteCount: number;
}

// Usage
const profile = await authService.getProfile();
```

#### 2. Update User Profile
```typescript
// PUT /api/users/profile
interface UpdateProfileRequest {
  name?: string;
  email?: string;
}

// Usage
const updatedProfile = await authService.updateProfile({
  name: 'John Smith',
  email: 'john.smith@example.com'
});
```

#### 3. Get User Reviews
```typescript
// GET /api/users/:id/reviews

// Usage
const userReviews = await reviewService.getUserReviews('user-uuid-123', {
  page: 1,
  limit: 20
});
```

#### 4. Get User Favorites
```typescript
// GET /api/users/:id/favorites

// Usage
const userFavorites = await favoriteService.getUserFavorites('user-uuid-123', {
  page: 1,
  limit: 20
});
```

## 🔄 Data Synchronization

### React Query Integration
```typescript
// Example: Fetching books with React Query
const { data: books, isLoading, error } = useQuery({
  queryKey: ['books', searchParams],
  queryFn: () => bookService.getBooks(searchParams),
  staleTime: 5 * 60 * 1000, // 5 minutes
  cacheTime: 10 * 60 * 1000, // 10 minutes
});

// Example: Mutating data
const createBookMutation = useMutation({
  mutationFn: (bookData: CreateBookRequest) => bookService.createBook(bookData),
  onSuccess: () => {
    queryClient.invalidateQueries(['books']);
    toast.success('Book created successfully!');
  },
  onError: (error) => {
    toast.error('Failed to create book');
  },
});
```

### Optimistic Updates
```typescript
// Example: Optimistic favorite toggle
const toggleFavoriteMutation = useMutation({
  mutationFn: (bookId: string) => 
    isFavorite ? favoriteService.removeFromFavorites(bookId) : favoriteService.addToFavorites(bookId),
  onMutate: async (bookId) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries(['favorites']);
    
    // Snapshot previous value
    const previousFavorites = queryClient.getQueryData(['favorites']);
    
    // Optimistically update
    queryClient.setQueryData(['favorites'], (old: Favorite[]) => 
      isFavorite 
        ? old.filter(fav => fav.bookId !== bookId)
        : [...old, { id: 'temp', bookId, userId: 'current', book: bookData, createdAt: new Date().toISOString() }]
    );
    
    return { previousFavorites };
  },
  onError: (err, bookId, context) => {
    queryClient.setQueryData(['favorites'], context?.previousFavorites);
  },
  onSettled: () => {
    queryClient.invalidateQueries(['favorites']);
  },
});
```

## 🚨 Error Handling

### Error Response Structure
```typescript
interface ApiError {
  success: false;
  error: string;
  message: string;
  statusCode?: number;
  details?: any;
}
```

### Error Handling Patterns
```typescript
// Service-level error handling
class BookService {
  async getBooks(params?: BookSearchParams): Promise<PaginatedResponse<Book>> {
    try {
      const response = await api.get('/books', { params });
      return response.data.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error('Books not found');
      }
      if (error.response?.status === 500) {
        throw new Error('Server error. Please try again later.');
      }
      throw new Error(error.response?.data?.message || 'Failed to fetch books');
    }
  }
}

// Component-level error handling
const { data: books, error, isLoading } = useQuery({
  queryKey: ['books'],
  queryFn: () => bookService.getBooks(),
  retry: 3,
  retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
});

if (error) {
  return <ErrorMessage message={error.message} />;
}
```

## 📊 Performance Optimization

### Request Optimization
```typescript
// Debounced search
const debouncedSearch = useMemo(
  () => debounce((query: string) => {
    if (query.trim()) {
      searchMutation.mutate(query);
    }
  }, 300),
  []
);

// Pagination with infinite scroll
const {
  data,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
} = useInfiniteQuery({
  queryKey: ['books', 'infinite'],
  queryFn: ({ pageParam = 1 }) => bookService.getBooks({ page: pageParam, limit: 20 }),
  getNextPageParam: (lastPage) => 
    lastPage.pagination.page < lastPage.pagination.totalPages 
      ? lastPage.pagination.page + 1 
      : undefined,
});
```

### Caching Strategy
```typescript
// Query client configuration
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Prefetching for better UX
const prefetchBook = async (bookId: string) => {
  await queryClient.prefetchQuery({
    queryKey: ['book', bookId],
    queryFn: () => bookService.getBookById(bookId),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};
```

## 🔧 Development Tools

### React Query DevTools
```typescript
// Only in development
{import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
```

### API Mocking (Development)
```typescript
// Mock service for development
if (import.meta.env.DEV && import.meta.env.VITE_MOCK_API === 'true') {
  const { worker } = await import('./mocks/browser');
  worker.start();
}
```

## 📱 Mobile Optimization

### Responsive API Calls
```typescript
// Adaptive request limits based on device
const getRequestLimit = () => {
  if (window.innerWidth < 768) return 10; // Mobile
  if (window.innerWidth < 1024) return 15; // Tablet
  return 20; // Desktop
};

const { data: books } = useQuery({
  queryKey: ['books', 'mobile-optimized'],
  queryFn: () => bookService.getBooks({ limit: getRequestLimit() }),
});
```

### Offline Support (Future)
```typescript
// Service worker integration for offline support
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}

// Offline-first data strategy
const { data: books } = useQuery({
  queryKey: ['books', 'offline'],
  queryFn: () => bookService.getBooks(),
  staleTime: Infinity, // Keep data fresh until explicitly invalidated
  cacheTime: Infinity,
});
```

## 🚀 Future Enhancements

### GraphQL Integration
```typescript
// Future GraphQL implementation
const GET_BOOKS = gql`
  query GetBooks($first: Int!, $after: String) {
    books(first: $first, after: $after) {
      edges {
        node {
          id
          title
          author
          averageRating
          reviewCount
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;
```

### Real-time Updates
```typescript
// WebSocket integration for live updates
const useBookUpdates = (bookId: string) => {
  useEffect(() => {
    const ws = new WebSocket(`ws://localhost:3000/books/${bookId}`);
    
    ws.onmessage = (event) => {
      const update = JSON.parse(event.data);
      queryClient.setQueryData(['book', bookId], update);
    };
    
    return () => ws.close();
  }, [bookId]);
};
```

---

This API integration guide provides a comprehensive overview of how the frontend communicates with the backend, ensuring robust, performant, and maintainable data flow throughout the application.
