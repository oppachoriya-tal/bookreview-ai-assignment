import api, { API_ENDPOINTS, buildUrl, ApiResponse, PaginationParams, PaginatedResponse, handleApiError } from './api';

// Types
export interface Review {
  id: string;
  bookId: string;
  userId: string;
  rating: number;
  title: string;
  content: string;
  recommended: boolean;
  helpfulCount: number;
  isLikedByUser?: boolean;
  user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  book: {
    id: string;
    title: string;
    author: string;
    coverImage?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ReviewStats {
  totalReviews: number;
  averageRating: number;
  ratingDistribution: {
    [key: number]: number;
  };
  totalHelpful: number;
  reviewTrend: {
    date: string;
    count: number;
  }[];
  recentActivity: {
    date: string;
    reviews: number;
    likes: number;
  }[];
}

export interface CreateReviewData {
  rating: number;
  title: string;
  content: string;
  recommended: boolean;
}

export interface UpdateReviewData {
  rating?: number;
  title?: string;
  content?: string;
  recommended?: boolean;
}

export interface ReviewFilters {
  rating?: number;
  recommended?: boolean;
  helpful?: boolean;
  bookId?: string;
  userId?: string;
}

export interface ReviewSearchParams extends PaginationParams {
  q?: string;
  rating?: number;
  recommended?: boolean;
  helpful?: boolean;
  bookId?: string;
  userId?: string;
  sortBy?: 'rating' | 'helpfulCount' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

// Review Service
class ReviewService {
  // Get all reviews with filtering and pagination
  async getAllReviews(filters: ReviewFilters = {}, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Review>>> {
    try {
      const response = await api.get(API_ENDPOINTS.REVIEWS.ALL, {
        params: { ...filters, ...pagination }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get review by ID
  async getReviewById(reviewId: string): Promise<ApiResponse<Review>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.BY_ID, { id: reviewId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Create a new review for a book
  async createReview(bookId: string, data: CreateReviewData): Promise<ApiResponse<Review>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.CREATE, { bookId });
      const response = await api.post(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all reviews for a specific book
  async getBookReviews(bookId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Review>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.BY_BOOK, { bookId });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all reviews by a specific user
  async getUserReviews(userId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Review>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.BY_USER, { userId });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get review statistics for a book
  async getBookReviewStats(bookId: string): Promise<ApiResponse<ReviewStats>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.BOOK_STATS, { bookId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get review statistics for a user
  async getUserReviewStats(userId: string): Promise<ApiResponse<ReviewStats>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.USER_STATS, { userId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get helpful reviews for a book
  async getHelpfulReviews(bookId: string, limit = 10): Promise<ApiResponse<Review[]>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.HELPFUL, { bookId });
      const response = await api.get(url, { params: { limit } });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Update review (Review owner only)
  async updateReview(reviewId: string, data: UpdateReviewData): Promise<ApiResponse<Review>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.UPDATE, { id: reviewId });
      const response = await api.put(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Delete review (Review owner or Admin)
  async deleteReview(reviewId: string): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.DELETE, { id: reviewId });
      const response = await api.delete(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Like a review
  async likeReview(reviewId: string): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.LIKE, { id: reviewId });
      const response = await api.post(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Unlike a review
  async unlikeReview(reviewId: string): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.REVIEWS.UNLIKE, { id: reviewId });
      const response = await api.delete(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get trending reviews
  async getTrendingReviews(limit = 10): Promise<ApiResponse<Review[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.REVIEWS.TRENDING, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get featured reviews
  async getFeaturedReviews(limit = 10): Promise<ApiResponse<Review[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.REVIEWS.FEATURED, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search reviews
  async searchReviews(params: ReviewSearchParams): Promise<ApiResponse<PaginatedResponse<Review>>> {
    try {
      const response = await api.get(API_ENDPOINTS.REVIEWS.ALL, {
        params
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get reviews for homepage
  async getHomepageReviews(): Promise<ApiResponse<{
    trending: Review[];
    featured: Review[];
    recent: Review[];
  }>> {
    try {
      const [trending, featured] = await Promise.all([
        this.getTrendingReviews(6),
        this.getFeaturedReviews(6)
      ]);

      return {
        success: true,
        data: {
          trending: trending.data || [],
          featured: featured.data || [],
          recent: [] // Will be implemented with recent reviews
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get review analytics for admin dashboard
  async getReviewAnalytics(period: '7d' | '30d' | '90d' = '30d'): Promise<ApiResponse<{
    totalReviews: number;
    averageRating: number;
    ratingTrend: { date: string; average: number }[];
    topGenres: { genre: string; count: number }[];
    reviewActivity: { date: string; count: number }[];
  }>> {
    try {
      // This would typically call a dedicated analytics endpoint
      // For now, we'll aggregate data from existing endpoints
      const [allReviews, topRated] = await Promise.all([
        this.getAllReviews({}, { limit: 1000 }),
        this.getTopRatedBooks(100)
      ]);

      if (!allReviews.success || !allReviews.data) {
        throw new Error('Failed to fetch review data');
      }

      const reviews = allReviews.data.data;
      const totalReviews = reviews.length;
      const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews;

      return {
        success: true,
        data: {
          totalReviews,
          averageRating: Math.round(averageRating * 100) / 100,
          ratingTrend: [], // Would be calculated from review dates
          topGenres: [], // Would be calculated from book genres
          reviewActivity: [] // Would be calculated from review creation dates
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Check if user has reviewed a book
  async hasUserReviewedBook(bookId: string, userId: string): Promise<ApiResponse<{ hasReviewed: boolean; review?: Review }>> {
    try {
      const response = await this.getUserReviews(userId, { limit: 1000 });
      
      if (!response.success || !response.data) {
        return { success: true, data: { hasReviewed: false } };
      }

      const userReview = response.data.data.find(review => review.bookId === bookId);
      
      return {
        success: true,
        data: {
          hasReviewed: !!userReview,
          review: userReview
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }
}

export default new ReviewService();
