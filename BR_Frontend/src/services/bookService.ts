import api, { API_ENDPOINTS, buildUrl, ApiResponse, PaginationParams, PaginatedResponse, handleApiError } from './api';

// Types
export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  genre: string;
  description: string;
  publicationYear: number;
  language: string;
  format: string;
  coverImage?: string;
  averageRating: number;
  totalReviews: number;
  totalPages?: number;
  publisher?: string;
  price?: number;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookStats {
  totalReviews: number;
  averageRating: number;
  ratingDistribution: {
    [key: number]: number;
  };
  totalFavorites: number;
  totalViews: number;
  reviewTrend: {
    date: string;
    count: number;
  }[];
}

export interface BookFilters {
  genre?: string;
  language?: string;
  format?: string;
  author?: string;
  publicationYear?: number;
  minRating?: number;
  maxPrice?: number;
  isAvailable?: boolean;
}

export interface BookSearchParams extends PaginationParams {
  q?: string;
  genre?: string;
  language?: string;
  format?: string;
  author?: string;
  publicationYear?: number;
  minRating?: number;
  maxPrice?: number;
  isAvailable?: boolean;
  sortBy?: 'title' | 'author' | 'publicationYear' | 'averageRating' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateBookData {
  title: string;
  author: string;
  isbn: string;
  genre: string;
  description: string;
  publicationYear: number;
  language: string;
  format: string;
  coverImage?: string;
  totalPages?: number;
  publisher?: string;
  price?: number;
}

export interface UpdateBookData {
  title?: string;
  author?: string;
  isbn?: string;
  genre?: string;
  description?: string;
  publicationYear?: number;
  language?: string;
  format?: string;
  coverImage?: string;
  totalPages?: number;
  publisher?: string;
  price?: number;
  isAvailable?: boolean;
}

export interface Genre {
  id: string;
  name: string;
  description?: string;
  bookCount: number;
}

export interface Language {
  id: string;
  code: string;
  name: string;
  bookCount: number;
}

export interface Format {
  id: string;
  name: string;
  description?: string;
  bookCount: number;
}

// Book Service
class BookService {
  // Get all books with filtering and pagination
  async getAllBooks(filters: BookFilters = {}, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Book>>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.ALL, {
        params: { ...filters, ...pagination }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search books
  async searchBooks(params: BookSearchParams): Promise<ApiResponse<PaginatedResponse<Book>>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.SEARCH, {
        params
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get top rated books
  async getTopRatedBooks(limit = 10): Promise<ApiResponse<Book[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.TOP_RATED, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get recently added books
  async getRecentBooks(limit = 10): Promise<ApiResponse<Book[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.RECENT, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all available genres
  async getGenres(): Promise<ApiResponse<Genre[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.GENRES);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all available languages
  async getLanguages(): Promise<ApiResponse<Language[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.LANGUAGES);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all available formats
  async getFormats(): Promise<ApiResponse<Format[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.FORMATS);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get books by genre
  async getBooksByGenre(genre: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Book>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.BOOKS.BY_GENRE, { genre });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get books by author
  async getBooksByAuthor(author: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Book>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.BOOKS.BY_AUTHOR, { author });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get book by ID
  async getBookById(bookId: string): Promise<ApiResponse<Book>> {
    try {
      const url = buildUrl(API_ENDPOINTS.BOOKS.BY_ID, { id: bookId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get book statistics
  async getBookStats(bookId: string): Promise<ApiResponse<BookStats>> {
    try {
      const url = buildUrl(API_ENDPOINTS.BOOKS.STATS, { id: bookId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Create new book (Admin/Moderator only)
  async createBook(data: CreateBookData): Promise<ApiResponse<Book>> {
    try {
      const response = await api.post(API_ENDPOINTS.BOOKS.CREATE, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Update book (Admin/Moderator only)
  async updateBook(bookId: string, data: UpdateBookData): Promise<ApiResponse<Book>> {
    try {
      const url = buildUrl(API_ENDPOINTS.BOOKS.UPDATE, { id: bookId });
      const response = await api.put(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Delete book (Admin/Moderator only)
  async deleteBook(bookId: string): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.BOOKS.DELETE, { id: bookId });
      const response = await api.delete(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get books by multiple criteria
  async getBooksByCriteria(criteria: BookFilters, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Book>>> {
    try {
      const response = await api.get(API_ENDPOINTS.BOOKS.ALL, {
        params: { ...criteria, ...pagination }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get featured books (combination of top rated and recent)
  async getFeaturedBooks(limit = 20): Promise<ApiResponse<{ topRated: Book[]; recent: Book[] }>> {
    try {
      const [topRatedResponse, recentResponse] = await Promise.all([
        this.getTopRatedBooks(Math.ceil(limit / 2)),
        this.getRecentBooks(Math.ceil(limit / 2))
      ]);

      return {
        success: true,
        data: {
          topRated: topRatedResponse.data || [],
          recent: recentResponse.data || []
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get book recommendations based on genre and rating
  async getBookRecommendations(bookId: string, limit = 10): Promise<ApiResponse<Book[]>> {
    try {
      // First get the book to understand its genre and rating
      const bookResponse = await this.getBookById(bookId);
      if (!bookResponse.success || !bookResponse.data) {
        throw new Error('Book not found');
      }

      const book = bookResponse.data;
      
      // Get similar books by genre and rating
      const response = await api.get(API_ENDPOINTS.BOOKS.SEARCH, {
        params: {
          genre: book.genre,
          minRating: Math.max(0, book.averageRating - 1),
          limit,
          exclude: bookId
        }
      });
      
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get books for homepage carousel
  async getHomepageBooks(): Promise<ApiResponse<{
    featured: Book[];
    topRated: Book[];
    recent: Book[];
    trending: Book[];
  }>> {
    try {
      const [featured, topRated, recent] = await Promise.all([
        this.getFeaturedBooks(8),
        this.getTopRatedBooks(6),
        this.getRecentBooks(6)
      ]);

      return {
        success: true,
        data: {
          featured: featured.data?.topRated.concat(featured.data?.recent) || [],
          topRated: topRated.data || [],
          recent: recent.data || [],
          trending: [] // Will be implemented in Epic 8
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }
}

export default new BookService();
