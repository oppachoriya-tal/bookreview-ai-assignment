import api, { API_ENDPOINTS, buildUrl, ApiResponse, PaginationParams, PaginatedResponse, handleApiError } from './api';

// Types
export interface Favorite {
  id: string;
  bookId: string;
  userId: string;
  notes?: string;
  rating?: number;
  isRead: boolean;
  readDate?: string;
  book: {
    id: string;
    title: string;
    author: string;
    coverImage?: string;
    genre: string;
    averageRating: number;
  };
  user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateFavoriteData {
  bookId: string;
  notes?: string;
  rating?: number;
  isRead?: boolean;
  readDate?: string;
}

export interface UpdateFavoriteData {
  notes?: string;
  rating?: number;
  isRead?: boolean;
  readDate?: string;
}

export interface FavoriteFilters {
  bookId?: string;
  userId?: string;
  isRead?: boolean;
  hasRating?: boolean;
  hasNotes?: boolean;
}

export interface FavoriteSearchParams extends PaginationParams {
  q?: string;
  bookId?: string;
  userId?: string;
  isRead?: boolean;
  hasRating?: boolean;
  hasNotes?: boolean;
  sortBy?: 'rating' | 'createdAt' | 'updatedAt' | 'readDate';
  sortOrder?: 'asc' | 'desc';
}

export interface FavoriteStats {
  totalFavorites: number;
  totalRead: number;
  totalUnread: number;
  averageRating: number;
  topGenres: {
    genre: string;
    count: number;
  }[];
  readingProgress: {
    date: string;
    added: number;
    read: number;
  }[];
}

// Favorite Service
class FavoriteService {
  // Add a book to favorites
  async addToFavorites(data: CreateFavoriteData): Promise<ApiResponse<Favorite>> {
    try {
      const response = await api.post(API_ENDPOINTS.FAVORITES.CREATE, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Remove a book from favorites
  async removeFromFavorites(bookId: string): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.FAVORITES.DELETE, { bookId });
      const response = await api.delete(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Update favorite information
  async updateFavorite(bookId: string, data: UpdateFavoriteData): Promise<ApiResponse<Favorite>> {
    try {
      const url = buildUrl(API_ENDPOINTS.FAVORITES.UPDATE, { bookId });
      const response = await api.put(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get favorite by ID
  async getFavoriteById(favoriteId: string): Promise<ApiResponse<Favorite>> {
    try {
      const url = buildUrl(API_ENDPOINTS.FAVORITES.BY_ID, { id: favoriteId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all favorites for a specific user
  async getUserFavorites(userId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Favorite>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.FAVORITES.BY_USER, { userId });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get current user's favorites
  async getCurrentUserFavorites(pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Favorite>>> {
    try {
      // Get current user ID from auth service or token
      const userId = this.getCurrentUserId();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      
      return await this.getUserFavorites(userId, pagination);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search user favorites
  async searchFavorites(params: FavoriteSearchParams): Promise<ApiResponse<PaginatedResponse<Favorite>>> {
    try {
      const response = await api.get(API_ENDPOINTS.FAVORITES.SEARCH, {
        params
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get favorite statistics
  async getFavoriteStats(): Promise<ApiResponse<FavoriteStats>> {
    try {
      const response = await api.get(API_ENDPOINTS.FAVORITES.STATS);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get user's reading list (unread favorites)
  async getReadingList(userId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Favorite>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.FAVORITES.BY_USER, { userId });
      const response = await api.get(url, { 
        params: { ...pagination, isRead: false }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get user's completed reads
  async getCompletedReads(userId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Favorite>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.FAVORITES.BY_USER, { userId });
      const response = await api.get(url, { 
        params: { ...pagination, isRead: true }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Mark book as read
  async markAsRead(bookId: string, readDate?: string): Promise<ApiResponse<Favorite>> {
    try {
      const data: UpdateFavoriteData = {
        isRead: true,
        readDate: readDate || new Date().toISOString()
      };
      
      return await this.updateFavorite(bookId, data);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Mark book as unread
  async markAsUnread(bookId: string): Promise<ApiResponse<Favorite>> {
    try {
      const data: UpdateFavoriteData = {
        isRead: false,
        readDate: undefined
      };
      
      return await this.updateFavorite(bookId, data);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Add rating to favorite
  async addRating(bookId: string, rating: number): Promise<ApiResponse<Favorite>> {
    try {
      const data: UpdateFavoriteData = { rating };
      return await this.updateFavorite(bookId, data);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Add notes to favorite
  async addNotes(bookId: string, notes: string): Promise<ApiResponse<Favorite>> {
    try {
      const data: UpdateFavoriteData = { notes };
      return await this.updateFavorite(bookId, data);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Check if book is in user's favorites
  async isBookFavorited(bookId: string, userId: string): Promise<ApiResponse<{ isFavorited: boolean; favorite?: Favorite }>> {
    try {
      const response = await this.getUserFavorites(userId, { limit: 1000 });
      
      if (!response.success || !response.data) {
        return { success: true, data: { isFavorited: false } };
      }

      const favorite = response.data.data.find(fav => fav.bookId === bookId);
      
      return {
        success: true,
        data: {
          isFavorited: !!favorite,
          favorite
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get favorites for homepage
  async getHomepageFavorites(): Promise<ApiResponse<{
    recent: Favorite[];
    popular: Favorite[];
    recommendations: Favorite[];
  }>> {
    try {
      const [recent, stats] = await Promise.all([
        this.getCurrentUserFavorites({ limit: 6, sortBy: 'createdAt', sortOrder: 'desc' }),
        this.getFavoriteStats()
      ]);

      return {
        success: true,
        data: {
          recent: recent.data?.data || [],
          popular: [], // Will be calculated from rating and read count
          recommendations: [] // Will be implemented in Epic 8
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get favorite analytics for user dashboard
  async getFavoriteAnalytics(userId: string, period: '7d' | '30d' | '90d' = '30d'): Promise<ApiResponse<{
    totalFavorites: number;
    totalRead: number;
    totalUnread: number;
    averageRating: number;
    topGenres: { genre: string; count: number }[];
    readingProgress: { date: string; added: number; read: number }[];
  }>> {
    try {
      const [allFavorites, stats] = await Promise.all([
        this.getUserFavorites(userId, { limit: 1000 }),
        this.getFavoriteStats()
      ]);

      if (!allFavorites.success || !allFavorites.data) {
        throw new Error('Failed to fetch favorite data');
      }

      const favorites = allFavorites.data.data;
      const totalFavorites = favorites.length;
      const totalRead = favorites.filter(fav => fav.isRead).length;
      const totalUnread = totalFavorites - totalRead;
      const ratedFavorites = favorites.filter(fav => fav.rating);
      const averageRating = ratedFavorites.length > 0 
        ? ratedFavorites.reduce((sum, fav) => sum + (fav.rating || 0), 0) / ratedFavorites.length
        : 0;

      return {
        success: true,
        data: {
          totalFavorites,
          totalRead,
          totalUnread,
          averageRating: Math.round(averageRating * 100) / 100,
          topGenres: [], // Would be calculated from book genres
          readingProgress: [] // Would be calculated from favorite dates
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get reading recommendations based on favorites
  async getReadingRecommendations(userId: string, limit = 10): Promise<ApiResponse<Favorite[]>> {
    try {
      // Get user's favorite genres
      const favoritesResponse = await this.getUserFavorites(userId, { limit: 1000 });
      
      if (!favoritesResponse.success || !favoritesResponse.data) {
        return { success: true, data: [] };
      }

      const favorites = favoritesResponse.data.data;
      const favoriteGenres = [...new Set(favorites.map(fav => fav.book.genre))];
      
      // This would typically call a recommendation API endpoint
      // For now, return empty array
      return {
        success: true,
        data: []
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Helper method to get current user ID
  private getCurrentUserId(): string | null {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) return null;
      
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.userId || payload.sub;
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }
}

export default new FavoriteService();
