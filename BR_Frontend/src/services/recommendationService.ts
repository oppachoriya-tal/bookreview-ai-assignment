import api, { API_ENDPOINTS, buildUrl, ApiResponse, PaginationParams, PaginatedResponse, handleApiError } from './api';
import { Book } from './bookService';
import { Review } from './reviewService';
import { Favorite } from './favoriteService';

// Types
export interface Recommendation {
  id: string;
  type: 'book' | 'review' | 'user' | 'genre';
  itemId: string;
  userId: string;
  score: number;
  reason: string;
  algorithm: string;
  metadata: Record<string, any>;
  createdAt: string;
  expiresAt?: string;
}

export interface BookRecommendation {
  book: Book;
  score: number;
  reason: string;
  algorithm: string;
  confidence: number;
}

export interface ReviewRecommendation {
  review: Review;
  score: number;
  reason: string;
  algorithm: string;
  confidence: number;
}

export interface UserRecommendation {
  user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    bio?: string;
  };
  score: number;
  reason: string;
  algorithm: string;
  confidence: number;
}

export interface GenreRecommendation {
  genre: string;
  score: number;
  reason: string;
  algorithm: string;
  confidence: number;
  bookCount: number;
}

export interface RecommendationFilters {
  type?: 'book' | 'review' | 'user' | 'genre';
  algorithm?: string;
  minScore?: number;
  maxScore?: number;
  userId?: string;
}

export interface RecommendationParams extends PaginationParams {
  type?: 'book' | 'review' | 'user' | 'genre';
  algorithm?: string;
  minScore?: number;
  maxScore?: number;
  userId?: string;
  sortBy?: 'score' | 'createdAt' | 'confidence';
  sortOrder?: 'asc' | 'desc';
}

export interface RecommendationStats {
  totalRecommendations: number;
  averageScore: number;
  algorithmBreakdown: {
    algorithm: string;
    count: number;
    averageScore: number;
  }[];
  typeBreakdown: {
    type: string;
    count: number;
    averageScore: number;
  }[];
  userEngagement: {
    userId: string;
    username: string;
    recommendationsReceived: number;
    averageScore: number;
  }[];
}

// Recommendation Service
class RecommendationService {
  // Get book recommendations for a user
  async getBookRecommendations(userId: string, limit = 10, algorithm?: string): Promise<ApiResponse<BookRecommendation[]>> {
    try {
      // This would typically call a dedicated recommendations API endpoint
      // For now, we'll implement basic collaborative filtering logic
      
      // Get user's favorites and reviews to understand preferences
      const userFavorites = await this.getUserFavorites(userId);
      const userReviews = await this.getUserReviews(userId);
      
      if (!userFavorites.success || !userReviews.success) {
        return { success: true, data: [] };
      }

      const favorites = userFavorites.data?.data || [];
      const reviews = userReviews.data?.data || [];
      
      // Extract user preferences
      const favoriteGenres = [...new Set(favorites.map(fav => fav.book.genre))];
      const favoriteAuthors = [...new Set(favorites.map(fav => fav.book.author))];
      const ratedBooks = reviews.filter(review => review.rating >= 4);
      
      // Get recommendations based on preferences
      const recommendations: BookRecommendation[] = [];
      
      // Genre-based recommendations
      for (const genre of favoriteGenres) {
        const genreBooks = await this.getBooksByGenre(genre, { limit: Math.ceil(limit / favoriteGenres.length) });
        if (genreBooks.success && genreBooks.data) {
          const books = genreBooks.data.data.filter(book => 
            !favorites.some(fav => fav.bookId === book.id) &&
            !reviews.some(review => review.bookId === book.id)
          );
          
          books.forEach(book => {
            recommendations.push({
              book,
              score: 0.8,
              reason: `Based on your interest in ${genre}`,
              algorithm: 'genre-based',
              confidence: 0.7
            });
          });
        }
      }
      
      // Author-based recommendations
      for (const author of favoriteAuthors) {
        const authorBooks = await this.getBooksByAuthor(author, { limit: Math.ceil(limit / favoriteAuthors.length) });
        if (authorBooks.success && authorBooks.data) {
          const books = authorBooks.data.data.filter(book => 
            !favorites.some(fav => fav.bookId === book.id) &&
            !reviews.some(review => review.bookId === book.id)
          );
          
          books.forEach(book => {
            recommendations.push({
              book,
              score: 0.9,
              reason: `By ${author}, an author you enjoy`,
              algorithm: 'author-based',
              confidence: 0.8
            });
          });
        }
      }
      
      // Rating-based recommendations
      for (const review of ratedBooks) {
        const similarBooks = await this.getSimilarBooks(review.bookId, { limit: Math.ceil(limit / ratedBooks.length) });
        if (similarBooks.success && similarBooks.data) {
          const books = similarBooks.data.filter(book => 
            !favorites.some(fav => fav.bookId === book.id) &&
            !reviews.some(review => review.bookId === book.id)
          );
          
          books.forEach(book => {
            recommendations.push({
              book,
              score: 0.85,
              reason: `Similar to books you rated highly`,
              algorithm: 'rating-based',
              confidence: 0.75
            });
          });
        }
      }
      
      // Remove duplicates and sort by score
      const uniqueRecommendations = recommendations.filter((rec, index, self) => 
        index === self.findIndex(r => r.book.id === rec.book.id)
      );
      
      return {
        success: true,
        data: uniqueRecommendations
          .sort((a, b) => b.score - a.score)
          .slice(0, limit)
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get review recommendations for a user
  async getReviewRecommendations(userId: string, limit = 10): Promise<ApiResponse<ReviewRecommendation[]>> {
    try {
      // Get user's reading preferences
      const userFavorites = await this.getUserFavorites(userId);
      
      if (!userFavorites.success || !userFavorites.data) {
        return { success: true, data: [] };
      }

      const favorites = userFavorites.data.data;
      const favoriteGenres = [...new Set(favorites.map(fav => fav.book.genre))];
      
      // Get helpful reviews from favorite genres
      const recommendations: ReviewRecommendation[] = [];
      
      for (const genre of favoriteGenres) {
        const genreBooks = await this.getBooksByGenre(genre, { limit: 5 });
        if (genreBooks.success && genreBooks.data) {
          for (const book of genreBooks.data.data) {
            const helpfulReviews = await this.getHelpfulReviews(book.id, 2);
            if (helpfulReviews.success && helpfulReviews.data) {
              helpfulReviews.data.forEach(review => {
                recommendations.push({
                  review,
                  score: 0.8,
                  reason: `Helpful review for a ${genre} book`,
                  algorithm: 'genre-based',
                  confidence: 0.7
                });
              });
            }
          }
        }
      }
      
      return {
        success: true,
        data: recommendations
          .sort((a, b) => b.score - a.score)
          .slice(0, limit)
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get user recommendations (people to follow)
  async getUserRecommendations(userId: string, limit = 10): Promise<ApiResponse<UserRecommendation[]>> {
    try {
      // Get user's reading preferences
      const userFavorites = await this.getUserFavorites(userId);
      const userReviews = await this.getUserReviews(userId);
      
      if (!userFavorites.success || !userReviews.success) {
        return { success: true, data: [] };
      }

      const favorites = userFavorites.data.data;
      const reviews = userReviews.data.data;
      
      // Find users with similar reading tastes
      const favoriteGenres = [...new Set(favorites.map(fav => fav.book.genre))];
      const recommendations: UserRecommendation[] = [];
      
      // This would typically call a user similarity API
      // For now, return empty array
      return {
        success: true,
        data: []
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get genre recommendations for a user
  async getGenreRecommendations(userId: string, limit = 5): Promise<ApiResponse<GenreRecommendation[]>> {
    try {
      // Get user's current genre preferences
      const userFavorites = await this.getUserFavorites(userId);
      
      if (!userFavorites.success || !userFavorites.data) {
        return { success: true, data: [] };
      }

      const favorites = userFavorites.data.data;
      const currentGenres = [...new Set(favorites.map(fav => fav.book.genre))];
      
      // Get all available genres
      const allGenres = await this.getAllGenres();
      if (!allGenres.success || !allGenres.data) {
        return { success: true, data: [] };
      }
      
      // Find genres the user hasn't explored much
      const recommendations: GenreRecommendation[] = [];
      
      for (const genre of allGenres.data) {
        if (!currentGenres.includes(genre.name)) {
          recommendations.push({
            genre: genre.name,
            score: 0.7,
            reason: 'New genre to explore',
            algorithm: 'diversity-based',
            confidence: 0.6,
            bookCount: genre.bookCount
          });
        }
      }
      
      return {
        success: true,
        data: recommendations
          .sort((a, b) => b.score - a.score)
          .slice(0, limit)
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get personalized homepage recommendations
  async getHomepageRecommendations(userId: string): Promise<ApiResponse<{
    books: BookRecommendation[];
    reviews: ReviewRecommendation[];
    genres: GenreRecommendation[];
    trending: BookRecommendation[];
  }>> {
    try {
      const [books, reviews, genres] = await Promise.all([
        this.getBookRecommendations(userId, 6),
        this.getReviewRecommendations(userId, 4),
        this.getGenreRecommendations(userId, 3)
      ]);

      return {
        success: true,
        data: {
          books: books.data || [],
          reviews: reviews.data || [],
          genres: genres.data || [],
          trending: [] // Will be implemented in Epic 8
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get recommendations for a specific book
  async getBookSpecificRecommendations(bookId: string, userId?: string, limit = 10): Promise<ApiResponse<BookRecommendation[]>> {
    try {
      // Get the book details
      const bookResponse = await this.getBookById(bookId);
      if (!bookResponse.success || !bookResponse.data) {
        return { success: true, data: [] };
      }

      const book = bookResponse.data;
      
      // Get similar books by genre and author
      const recommendations: BookRecommendation[] = [];
      
      // Genre-based recommendations
      const genreBooks = await this.getBooksByGenre(book.genre, { limit: Math.ceil(limit / 2) });
      if (genreBooks.success && genreBooks.data) {
        const books = genreBooks.data.data.filter(b => b.id !== bookId);
        books.forEach(b => {
          recommendations.push({
            book: b,
            score: 0.8,
            reason: `Similar genre: ${book.genre}`,
            algorithm: 'genre-based',
            confidence: 0.7
          });
        });
      }
      
      // Author-based recommendations
      const authorBooks = await this.getBooksByAuthor(book.author, { limit: Math.ceil(limit / 2) });
      if (authorBooks.success && authorBooks.data) {
        const books = authorBooks.data.data.filter(b => b.id !== bookId);
        books.forEach(b => {
          recommendations.push({
            book: b,
            score: 0.9,
            reason: `By the same author: ${book.author}`,
            algorithm: 'author-based',
            confidence: 0.8
          });
        });
      }
      
      // Remove duplicates and sort by score
      const uniqueRecommendations = recommendations.filter((rec, index, self) => 
        index === self.findIndex(r => r.book.id === rec.book.id)
      );
      
      return {
        success: true,
        data: uniqueRecommendations
          .sort((a, b) => b.score - a.score)
          .slice(0, limit)
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get recommendation statistics
  async getRecommendationStats(userId?: string): Promise<ApiResponse<RecommendationStats>> {
    try {
      // This would typically call a dedicated analytics endpoint
      // For now, return basic stats
      return {
        success: true,
        data: {
          totalRecommendations: 0,
          averageScore: 0,
          algorithmBreakdown: [],
          typeBreakdown: [],
          userEngagement: []
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Helper methods (these would be imported from other services)
  private async getUserFavorites(userId: string) {
    // This would be imported from favoriteService
    return { success: true, data: { data: [] } };
  }

  private async getUserReviews(userId: string) {
    // This would be imported from reviewService
    return { success: true, data: { data: [] } };
  }

  private async getBooksByGenre(genre: string, pagination: PaginationParams) {
    // This would be imported from bookService
    return { success: true, data: { data: [] } };
  }

  private async getBooksByAuthor(author: string, pagination: PaginationParams) {
    // This would be imported from bookService
    return { success: true, data: { data: [] } };
  }

  private async getBookById(bookId: string) {
    // This would be imported from bookService
    return { success: true, data: null };
  }

  private async getSimilarBooks(bookId: string, pagination: PaginationParams) {
    // This would be imported from bookService
    return { success: true, data: [] };
  }

  private async getHelpfulReviews(bookId: string, limit: number) {
    // This would be imported from reviewService
    return { success: true, data: [] };
  }

  private async getAllGenres() {
    // This would be imported from bookService
    return { success: true, data: [] };
  }
}

export default new RecommendationService();
