import api, { API_ENDPOINTS, buildUrl, ApiResponse, PaginationParams, PaginatedResponse, handleApiError } from './api';

// Types
export interface SearchResult<T = any> {
  type: 'book' | 'review' | 'user' | 'comment';
  data: T;
  relevance: number;
  highlights: string[];
}

export interface SearchFilters {
  type?: 'all' | 'books' | 'reviews' | 'users' | 'comments';
  genre?: string;
  language?: string;
  format?: string;
  author?: string;
  publicationYear?: number;
  minRating?: number;
  maxPrice?: number;
  isAvailable?: boolean;
  rating?: number;
  recommended?: boolean;
  helpful?: boolean;
  bookId?: string;
  userId?: string;
  parentId?: string;
  isReply?: boolean;
}

export interface SearchParams extends PaginationParams {
  q: string;
  type?: 'all' | 'books' | 'reviews' | 'users' | 'comments';
  genre?: string;
  language?: string;
  format?: string;
  author?: string;
  publicationYear?: number;
  minRating?: number;
  maxPrice?: number;
  isAvailable?: boolean;
  rating?: number;
  recommended?: boolean;
  helpful?: boolean;
  bookId?: string;
  userId?: string;
  parentId?: string;
  isReply?: boolean;
  sortBy?: 'relevance' | 'rating' | 'createdAt' | 'updatedAt' | 'helpfulCount';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchSuggestion {
  text: string;
  type: 'book' | 'author' | 'genre' | 'user';
  relevance: number;
}

export interface PopularSearchTerm {
  term: string;
  count: number;
  trend: 'up' | 'down' | 'stable';
}

export interface TrendingSearch {
  term: string;
  count: number;
  growth: number;
  category: string;
}

export interface SearchAnalytics {
  totalSearches: number;
  uniqueUsers: number;
  averageResults: number;
  topQueries: {
    query: string;
    count: number;
    successRate: number;
  }[];
  searchTrends: {
    date: string;
    searches: number;
    results: number;
  }[];
  categoryBreakdown: {
    books: number;
    reviews: number;
    users: number;
    comments: number;
  };
}

// Search Service
class SearchService {
  // Search across all content types
  async searchAll(params: SearchParams): Promise<ApiResponse<PaginatedResponse<SearchResult>>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.ALL, {
        params
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search books specifically
  async searchBooks(params: SearchParams): Promise<ApiResponse<PaginatedResponse<any>>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.BOOKS, {
        params: { ...params, type: 'books' }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search reviews specifically
  async searchReviews(params: SearchParams): Promise<ApiResponse<PaginatedResponse<any>>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.REVIEWS, {
        params: { ...params, type: 'reviews' }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search users specifically
  async searchUsers(params: SearchParams): Promise<ApiResponse<PaginatedResponse<any>>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.USERS, {
        params: { ...params, type: 'users' }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get autocomplete suggestions
  async getAutocompleteSuggestions(query: string, limit = 10): Promise<ApiResponse<SearchSuggestion[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.SUGGESTIONS, {
        params: { q: query, limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get popular search terms
  async getPopularSearchTerms(limit = 10): Promise<ApiResponse<PopularSearchTerm[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.POPULAR, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get trending searches
  async getTrendingSearches(limit = 10): Promise<ApiResponse<TrendingSearch[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.TRENDING, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get search analytics (admin only)
  async getSearchAnalytics(period: '7d' | '30d' | '90d' = '30d'): Promise<ApiResponse<SearchAnalytics>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.ANALYTICS, {
        params: { period }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Export search data (admin only)
  async exportSearchData(format: 'csv' | 'json' | 'xlsx', period: '7d' | '30d' | '90d' = '30d'): Promise<ApiResponse<{ downloadUrl: string }>> {
    try {
      const response = await api.get(API_ENDPOINTS.SEARCH.EXPORT, {
        params: { format, period }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Advanced search with multiple filters
  async advancedSearch(params: SearchParams): Promise<ApiResponse<PaginatedResponse<SearchResult>>> {
    try {
      // Build search query based on type
      switch (params.type) {
        case 'books':
          return await this.searchBooks(params);
        case 'reviews':
          return await this.searchReviews(params);
        case 'users':
          return await this.searchUsers(params);
        case 'comments':
          // Comments search would be implemented here
          return { success: true, data: { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } } };
        default:
          return await this.searchAll(params);
      }
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search with filters
  async searchWithFilters(query: string, filters: SearchFilters, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<SearchResult>>> {
    try {
      const searchParams: SearchParams = {
        q: query,
        ...filters,
        ...pagination
      };

      return await this.advancedSearch(searchParams);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get search suggestions for homepage
  async getHomepageSearchSuggestions(): Promise<ApiResponse<{
    popular: PopularSearchTerm[];
    trending: TrendingSearch[];
    recent: string[];
  }>> {
    try {
      const [popular, trending] = await Promise.all([
        this.getPopularSearchTerms(8),
        this.getTrendingSearches(8)
      ]);

      return {
        success: true,
        data: {
          popular: popular.data || [],
          trending: trending.data || [],
          recent: [] // Would be stored in localStorage or user preferences
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Save search query to user history
  async saveSearchQuery(query: string, results: number): Promise<void> {
    try {
      // This would typically call an API endpoint to save search history
      // For now, we'll store in localStorage
      const searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
      const newEntry = {
        query,
        results,
        timestamp: new Date().toISOString()
      };
      
      // Add to beginning and limit to 50 entries
      searchHistory.unshift(newEntry);
      if (searchHistory.length > 50) {
        searchHistory.pop();
      }
      
      localStorage.setItem('searchHistory', JSON.stringify(searchHistory));
    } catch (error) {
      console.error('Error saving search query:', error);
    }
  }

  // Get user search history
  async getUserSearchHistory(): Promise<string[]> {
    try {
      const searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
      return searchHistory.map((entry: any) => entry.query);
    } catch (error) {
      console.error('Error getting search history:', error);
      return [];
    }
  }

  // Clear user search history
  async clearSearchHistory(): Promise<void> {
    try {
      localStorage.removeItem('searchHistory');
    } catch (error) {
      console.error('Error clearing search history:', error);
    }
  }

  // Get search recommendations based on user history
  async getSearchRecommendations(): Promise<ApiResponse<SearchSuggestion[]>> {
    try {
      const searchHistory = await this.getUserSearchHistory();
      
      if (searchHistory.length === 0) {
        // Return popular searches if no history
        const popularResponse = await this.getPopularSearchTerms(5);
        return {
          success: true,
          data: popularResponse.data?.map(term => ({
            text: term.term,
            type: 'book' as const,
            relevance: term.count
          })) || []
        };
      }

      // Analyze search history and return recommendations
      const recommendations: SearchSuggestion[] = [];
      
      // Get unique queries from history
      const uniqueQueries = [...new Set(searchHistory)];
      
      // Convert to suggestions
      uniqueQueries.slice(0, 5).forEach(query => {
        recommendations.push({
          text: query,
          type: 'book',
          relevance: 1
        });
      });

      return {
        success: true,
        data: recommendations
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Perform semantic search (placeholder for Epic 8)
  async semanticSearch(query: string, filters: SearchFilters = {}, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<SearchResult>>> {
    try {
      // This would call the semantic search endpoint from Epic 8
      // For now, fall back to regular search
      return await this.searchWithFilters(query, filters, pagination);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Perform vector search (placeholder for Epic 8)
  async vectorSearch(query: string, filters: SearchFilters = {}, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<SearchResult>>> {
    try {
      // This would call the vector search endpoint from Epic 8
      // For now, fall back to regular search
      return await this.searchWithFilters(query, filters, pagination);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get search recommendations (placeholder for Epic 8)
  async getSearchRecommendations(query: string, limit = 5): Promise<ApiResponse<SearchSuggestion[]>> {
    try {
      // This would call the recommendations endpoint from Epic 8
      // For now, return empty array
      return {
        success: true,
        data: []
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }
}

export default new SearchService();
