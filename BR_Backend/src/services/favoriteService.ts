import { PrismaClient, Favorite, Prisma } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { 
  ValidationError, 
  NotFoundError, 
  ConflictError,
  AuthorizationError
} from '../middleware/errorHandler';

const prisma = new PrismaClient();

export interface CreateFavoriteData {
  userId: string;
  bookId: string;
  notes?: string;
}

export interface UpdateFavoriteData {
  notes?: string;
}

export interface FavoriteWithDetails extends Favorite {
  book: {
    id: string;
    title: string;
    author: string;
    coverImageUrl?: string;
    genres: string[];
    publishedYear?: number;
    pageCount?: number;
    averageRating?: number;
  };
  user: {
    id: string;
    name: string;
    username?: string;
    avatarUrl?: string;
  };
}

export interface FavoriteFilters {
  userId?: string;
  bookId?: string;
  hasNotes?: boolean;
}

export interface FavoriteSearchOptions {
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'bookTitle' | 'author';
  sortOrder?: 'asc' | 'desc';
}

export class FavoriteService {
  /**
   * Add book to favorites
   */
  async addToFavorites(favoriteData: CreateFavoriteData): Promise<FavoriteWithDetails> {
    try {
      // Check if book exists
      const book = await prisma.book.findUnique({
        where: { id: favoriteData.bookId, isDeleted: false }
      });

      if (!book) {
        throw new NotFoundError('Book not found');
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: favoriteData.userId }
      });

      if (!user) {
        throw new NotFoundError('User not found');
      }

      // Check if already in favorites
      const existingFavorite = await prisma.favorite.findUnique({
        where: {
          userId_bookId: {
            userId: favoriteData.userId,
            bookId: favoriteData.bookId
          }
        }
      });

      if (existingFavorite) {
        throw new ConflictError('Book is already in your favorites');
      }

      // Create favorite
      const favorite = await prisma.favorite.create({
        data: {
          userId: favoriteData.userId,
          bookId: favoriteData.bookId,
          notes: favoriteData.notes?.trim()
        },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              coverImageUrl: true,
              genres: true,
              publishedYear: true,
              pageCount: true
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          }
        }
      });

      // Clear user favorites cache
      await this.clearUserFavoritesCache(favoriteData.userId);

      logger.info(`Book added to favorites: ${favoriteData.bookId} by user ${favoriteData.userId}`);
      return favorite;
    } catch (error) {
      logger.error('Error adding book to favorites:', error);
      throw error;
    }
  }

  /**
   * Remove book from favorites
   */
  async removeFromFavorites(userId: string, bookId: string): Promise<void> {
    try {
      // Check if favorite exists
      const favorite = await prisma.favorite.findUnique({
        where: {
          userId_bookId: {
            userId,
            bookId
          }
        }
      });

      if (!favorite) {
        throw new NotFoundError('Book is not in your favorites');
      }

      // Delete favorite
      await prisma.favorite.delete({
        where: {
          userId_bookId: {
            userId,
            bookId
          }
        }
      });

      // Clear user favorites cache
      await this.clearUserFavoritesCache(userId);

      logger.info(`Book removed from favorites: ${bookId} by user ${userId}`);
    } catch (error) {
      logger.error('Error removing book from favorites:', error);
      throw error;
    }
  }

  /**
   * Update favorite notes
   */
  async updateFavorite(userId: string, bookId: string, updateData: UpdateFavoriteData): Promise<FavoriteWithDetails> {
    try {
      // Check if favorite exists
      const existingFavorite = await prisma.favorite.findUnique({
        where: {
          userId_bookId: {
            userId,
            bookId
          }
        }
      });

      if (!existingFavorite) {
        throw new NotFoundError('Book is not in your favorites');
      }

      // Update favorite
      const updatedFavorite = await prisma.favorite.update({
        where: {
          userId_bookId: {
            userId,
            bookId
          }
        },
        data: {
          notes: updateData.notes?.trim(),
          updatedAt: new Date()
        },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              coverImageUrl: true,
              genres: true,
              publishedYear: true,
              pageCount: true
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          }
        }
      });

      // Clear user favorites cache
      await this.clearUserFavoritesCache(userId);

      logger.info(`Favorite updated: ${bookId} by user ${userId}`);
      return updatedFavorite;
    } catch (error) {
      logger.error('Error updating favorite:', error);
      throw error;
    }
  }

  /**
   * Get favorite by ID
   */
  async getFavoriteById(favoriteId: string): Promise<FavoriteWithDetails | null> {
    try {
      const favorite = await prisma.favorite.findUnique({
        where: { id: favoriteId },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              coverImageUrl: true,
              genres: true,
              publishedYear: true,
              pageCount: true
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          }
        }
      });

      if (favorite) {
        // Get average rating for the book
        const averageRating = await this.getBookAverageRating(favorite.bookId);
        favorite.book.averageRating = averageRating;
      }

      return favorite;
    } catch (error) {
      logger.error('Error getting favorite by ID:', error);
      throw error;
    }
  }

  /**
   * Check if book is in user's favorites
   */
  async isBookFavorited(userId: string, bookId: string): Promise<boolean> {
    try {
      const favorite = await prisma.favorite.findUnique({
        where: {
          userId_bookId: {
            userId,
            bookId
          }
        }
      });

      return !!favorite;
    } catch (error) {
      logger.error('Error checking if book is favorited:', error);
      throw error;
    }
  }

  /**
   * Get user favorites
   */
  async getUserFavorites(
    userId: string,
    filters: FavoriteFilters = {},
    options: FavoriteSearchOptions = {}
  ): Promise<{
    favorites: FavoriteWithDetails[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;

      const offset = (page - 1) * limit;

      // Try to get from cache first
      const cacheKey = `user:favorites:${userId}:${page}:${limit}:${sortBy}:${sortOrder}`;
      const cachedFavorites = await this.getCachedUserFavorites(cacheKey);
      if (cachedFavorites) {
        return cachedFavorites;
      }

      // Build where clause
      const where: Prisma.FavoriteWhereInput = {
        userId
      };

      if (filters.bookId) {
        where.bookId = filters.bookId;
      }

      if (filters.hasNotes !== undefined) {
        if (filters.hasNotes) {
          where.notes = { not: null };
        } else {
          where.notes = null;
        }
      }

      // Build order by
      const orderBy: Prisma.FavoriteOrderByWithRelationInput = {};
      if (sortBy === 'bookTitle') {
        orderBy.book = { title: sortOrder };
      } else if (sortBy === 'author') {
        orderBy.book = { author: sortOrder };
      } else {
        orderBy[sortBy as keyof Prisma.FavoriteOrderByWithRelationInput] = sortOrder;
      }

      // Execute query
      const [favorites, total] = await Promise.all([
        prisma.favorite.findMany({
          where,
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                coverImageUrl: true,
                genres: true,
                publishedYear: true,
                pageCount: true
              }
            },
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true
              }
            }
          },
          orderBy,
          take: limit,
          skip: offset
        }),
        prisma.favorite.count({ where })
      ]);

      // Get average ratings for books
      const favoritesWithRatings = await Promise.all(
        favorites.map(async (favorite) => {
          const averageRating = await this.getBookAverageRating(favorite.bookId);
          return { ...favorite, book: { ...favorite.book, averageRating } };
        })
      );

      const totalPages = Math.ceil(total / limit);

      const result = {
        favorites: favoritesWithRatings,
        total,
        page,
        totalPages
      };

      // Cache the result
      await this.cacheUserFavorites(cacheKey, result);

      return result;
    } catch (error) {
      logger.error('Error getting user favorites:', error);
      throw error;
    }
  }

  /**
   * Get book favorites (users who favorited this book)
   */
  async getBookFavorites(
    bookId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    favorites: FavoriteWithDetails[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const offset = (page - 1) * limit;

      const [favorites, total] = await Promise.all([
        prisma.favorite.findMany({
          where: { bookId },
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                coverImageUrl: true,
                genres: true,
                publishedYear: true,
                pageCount: true
              }
            },
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset
        }),
        prisma.favorite.count({ where: { bookId } })
      ]);

      // Get average ratings for books
      const favoritesWithRatings = await Promise.all(
        favorites.map(async (favorite) => {
          const averageRating = await this.getBookAverageRating(favorite.bookId);
          return { ...favorite, book: { ...favorite.book, averageRating } };
        })
      );

      const totalPages = Math.ceil(total / limit);

      return {
        favorites: favoritesWithRatings,
        total,
        page,
        totalPages
      };
    } catch (error) {
      logger.error('Error getting book favorites:', error);
      throw error;
    }
  }

  /**
   * Get all favorites with filters
   */
  async getAllFavorites(
    filters: FavoriteFilters = {},
    options: FavoriteSearchOptions = {}
  ): Promise<{
    favorites: FavoriteWithDetails[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;

      const offset = (page - 1) * limit;

      // Build where clause
      const where: Prisma.FavoriteWhereInput = {};

      if (filters.userId) {
        where.userId = filters.userId;
      }

      if (filters.bookId) {
        where.bookId = filters.bookId;
      }

      if (filters.hasNotes !== undefined) {
        if (filters.hasNotes) {
          where.notes = { not: null };
        } else {
          where.notes = null;
        }
      }

      // Build order by
      const orderBy: Prisma.FavoriteOrderByWithRelationInput = {};
      if (sortBy === 'bookTitle') {
        orderBy.book = { title: sortOrder };
      } else if (sortBy === 'author') {
        orderBy.book = { author: sortOrder };
      } else {
        orderBy[sortBy as keyof Prisma.FavoriteOrderByWithRelationInput] = sortOrder;
      }

      // Execute query
      const [favorites, total] = await Promise.all([
        prisma.favorite.findMany({
          where,
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                coverImageUrl: true,
                genres: true,
                publishedYear: true,
                pageCount: true
              }
            },
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true
              }
            }
          },
          orderBy,
          take: limit,
          skip: offset
        }),
        prisma.favorite.count({ where })
      ]);

      // Get average ratings for books
      const favoritesWithRatings = await Promise.all(
        favorites.map(async (favorite) => {
          const averageRating = await this.getBookAverageRating(favorite.bookId);
          return { ...favorite, book: { ...favorite.book, averageRating } };
        })
      );

      const totalPages = Math.ceil(total / limit);

      return {
        favorites: favoritesWithRatings,
        total,
        page,
        totalPages
      };
    } catch (error) {
      logger.error('Error getting all favorites:', error);
      throw error;
    }
  }

  /**
   * Get recent favorites
   */
  async getRecentFavorites(limit: number = 10): Promise<FavoriteWithDetails[]> {
    try {
      const favorites = await prisma.favorite.findMany({
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              coverImageUrl: true,
              genres: true,
              publishedYear: true,
              pageCount: true
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: limit
      });

      // Get average ratings for books
      const favoritesWithRatings = await Promise.all(
        favorites.map(async (favorite) => {
          const averageRating = await this.getBookAverageRating(favorite.bookId);
          return { ...favorite, book: { ...favorite.book, averageRating } };
        })
      );

      return favoritesWithRatings;
    } catch (error) {
      logger.error('Error getting recent favorites:', error);
      throw error;
    }
  }

  /**
   * Get favorite statistics
   */
  async getFavoriteStats(): Promise<{
    totalFavorites: number;
    totalUsers: number;
    totalBooks: number;
    averageFavoritesPerUser: number;
    mostFavoritedBooks: Array<{
      bookId: string;
      bookTitle: string;
      bookAuthor: string;
      favoriteCount: number;
    }>;
    mostActiveUsers: Array<{
      userId: string;
      userName: string;
      favoriteCount: number;
    }>;
  }> {
    try {
      const [
        totalFavorites,
        totalUsers,
        totalBooks,
        bookStats,
        userStats
      ] = await Promise.all([
        prisma.favorite.count(),
        prisma.user.count(),
        prisma.book.count({ where: { isDeleted: false } }),
        prisma.favorite.groupBy({
          by: ['bookId'],
          _count: {
            id: true
          },
          orderBy: {
            _count: {
              id: 'desc'
            }
          },
          take: 10
        }),
        prisma.favorite.groupBy({
          by: ['userId'],
          _count: {
            id: true
          },
          orderBy: {
            _count: {
              id: 'desc'
            }
          },
          take: 10
        })
      ]);

      // Get book details for most favorited books
      const mostFavoritedBooks = await Promise.all(
        bookStats.map(async (book) => {
          const bookData = await prisma.book.findUnique({
            where: { id: book.bookId },
            select: { title: true, author: true }
          });
          return {
            bookId: book.bookId,
            bookTitle: bookData?.title || 'Unknown Book',
            bookAuthor: bookData?.author || 'Unknown Author',
            favoriteCount: book._count.id
          };
        })
      );

      // Get user details for most active users
      const mostActiveUsers = await Promise.all(
        userStats.map(async (user) => {
          const userData = await prisma.user.findUnique({
            where: { id: user.userId },
            select: { name: true }
          });
          return {
            userId: user.userId,
            userName: userData?.name || 'Unknown User',
            favoriteCount: user._count.id
          };
        })
      );

      const averageFavoritesPerUser = totalUsers > 0 
        ? Math.round((totalFavorites / totalUsers) * 100) / 100 
        : 0;

      return {
        totalFavorites,
        totalUsers,
        totalBooks,
        averageFavoritesPerUser,
        mostFavoritedBooks,
        mostActiveUsers
      };
    } catch (error) {
      logger.error('Error getting favorite stats:', error);
      throw error;
    }
  }

  /**
   * Get user favorite statistics
   */
  async getUserFavoriteStats(userId: string): Promise<{
    totalFavorites: number;
    favoriteGenres: Array<{ genre: string; count: number }>;
    favoriteAuthors: Array<{ author: string; count: number }>;
    averageRating: number;
    totalPages: number;
  }> {
    try {
      const favorites = await prisma.favorite.findMany({
        where: { userId },
        include: {
          book: {
            select: {
              genres: true,
              author: true,
              pageCount: true
            }
          }
        }
      });

      const totalFavorites = favorites.length;
      const genreCount: Record<string, number> = {};
      const authorCount: Record<string, number> = {};
      let totalPages = 0;

      favorites.forEach(favorite => {
        // Count genres
        favorite.book.genres.forEach(genre => {
          genreCount[genre] = (genreCount[genre] || 0) + 1;
        });

        // Count authors
        authorCount[favorite.book.author] = (authorCount[favorite.book.author] || 0) + 1;

        // Sum pages
        if (favorite.book.pageCount) {
          totalPages += favorite.book.pageCount;
        }
      });

      // Get top genres
      const favoriteGenres = Object.entries(genreCount)
        .map(([genre, count]) => ({ genre, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Get top authors
      const favoriteAuthors = Object.entries(authorCount)
        .map(([author, count]) => ({ author, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Calculate average rating (this would require joining with reviews)
      const averageRating = 0; // TODO: Implement rating calculation

      return {
        totalFavorites,
        favoriteGenres,
        favoriteAuthors,
        averageRating,
        totalPages
      };
    } catch (error) {
      logger.error('Error getting user favorite stats:', error);
      throw error;
    }
  }

  // Private helper methods

  private async getBookAverageRating(bookId: string): Promise<number | null> {
    try {
      const reviews = await prisma.review.findMany({
        where: { bookId },
        select: { rating: true }
      });

      if (reviews.length === 0) {
        return null;
      }

      const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
      return Math.round((totalRating / reviews.length) * 10) / 10;
    } catch (error) {
      logger.warn('Error calculating book average rating:', error);
      return null;
    }
  }

  private async clearUserFavoritesCache(userId: string): Promise<void> {
    try {
      const keys = await redisManager.keys(`user:favorites:${userId}:*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
      }
    } catch (error) {
      logger.warn('Failed to clear user favorites cache:', error);
    }
  }

  private async getCachedUserFavorites(cacheKey: string): Promise<any> {
    try {
      const cached = await redisManager.get(cacheKey);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      logger.warn('Failed to get cached user favorites:', error);
      return null;
    }
  }

  private async cacheUserFavorites(cacheKey: string, data: any): Promise<void> {
    try {
      await redisManager.set(cacheKey, JSON.stringify(data), 1800); // 30 minutes
    } catch (error) {
      logger.warn('Failed to cache user favorites:', error);
    }
  }
}

export const favoriteService = new FavoriteService();
export default favoriteService;
