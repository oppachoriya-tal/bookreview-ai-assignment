import { PrismaClient, Prisma } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';

const prisma = new PrismaClient();

export interface SearchQuery {
  query: string;
  filters?: SearchFilters;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  userId?: string;
}

export interface SearchFilters {
  type?: 'book' | 'review' | 'user' | 'all';
  genres?: string[];
  authors?: string[];
  rating?: {
    min?: number;
    max?: number;
  };
  dateRange?: {
    start?: Date;
    end?: Date;
  };
  language?: string;
  format?: string;
  price?: {
    min?: number;
    max?: number;
  };
  tags?: string[];
  userRole?: string;
  isVerified?: boolean;
}

export interface SearchResult {
  id: string;
  type: 'book' | 'review' | 'user';
  title: string;
  description?: string;
  score: number;
  highlights: string[];
  metadata: Record<string, any>;
  url: string;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  totalPages: number;
  query: string;
  filters: SearchFilters;
  suggestions: string[];
  facets: SearchFacets;
  executionTime: number;
}

export interface SearchFacets {
  genres: Array<{ value: string; count: number }>;
  authors: Array<{ value: string; count: number }>;
  ratings: Array<{ value: number; count: number }>;
  dates: Array<{ value: string; count: number }>;
  languages: Array<{ value: string; count: number }>;
}

export interface SearchSuggestion {
  text: string;
  type: 'book' | 'author' | 'genre' | 'tag';
  score: number;
}

export interface SearchAnalytics {
  query: string;
  resultsCount: number;
  filters: SearchFilters;
  userId?: string;
  timestamp: Date;
  executionTime: number;
  clickedResults: string[];
  timeSpent?: number;
}

export class SearchService {
  private readonly defaultLimit = 20;
  private readonly maxLimit = 100;
  private readonly searchIndex: Map<string, any> = new Map();

  constructor() {
    this.initializeSearchIndex();
  }

  /**
   * Initialize search index
   */
  private async initializeSearchIndex(): Promise<void> {
    try {
      // This would typically load from a search engine like Elasticsearch
      // For now, we'll use a simple in-memory index
      logger.debug('Search index initialized');
    } catch (error) {
      logger.error('Error initializing search index:', error);
    }
  }

  /**
   * Perform search across all content types
   */
  async search(query: SearchQuery): Promise<SearchResponse> {
    const startTime = Date.now();
    
    try {
      // Validate and normalize query
      const normalizedQuery = this.normalizeQuery(query);
      
      // Check cache first
      const cacheKey = this.generateCacheKey(normalizedQuery);
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        const response = JSON.parse(cached);
        response.executionTime = Date.now() - startTime;
        return response;
      }

      // Perform search based on type
      let results: SearchResult[] = [];
      let total = 0;

      if (normalizedQuery.filters?.type === 'book' || !normalizedQuery.filters?.type) {
        const bookResults = await this.searchBooks(normalizedQuery);
        results.push(...bookResults.results);
        total += bookResults.total;
      }

      if (normalizedQuery.filters?.type === 'review' || !normalizedQuery.filters?.type) {
        const reviewResults = await this.searchReviews(normalizedQuery);
        results.push(...reviewResults.results);
        total += reviewResults.total;
      }

      if (normalizedQuery.filters?.type === 'user' || !normalizedQuery.filters?.type) {
        const userResults = await this.searchUsers(normalizedQuery);
        results.push(...userResults.results);
        total += userResults.total;
      }

      // Sort and paginate results
      const sortedResults = this.sortResults(results, normalizedQuery.sortBy, normalizedQuery.sortOrder);
      const paginatedResults = this.paginateResults(sortedResults, normalizedQuery.page, normalizedQuery.limit);

      // Generate facets
      const facets = await this.generateFacets(results, normalizedQuery.filters);

      // Generate suggestions
      const suggestions = await this.generateSuggestions(normalizedQuery.query);

      // Create response
      const response: SearchResponse = {
        results: paginatedResults,
        total,
        page: normalizedQuery.page || 1,
        totalPages: Math.ceil(total / (normalizedQuery.limit || this.defaultLimit)),
        query: normalizedQuery.query,
        filters: normalizedQuery.filters || {},
        suggestions,
        facets,
        executionTime: Date.now() - startTime
      };

      // Cache response for 5 minutes
      await redisManager.set(cacheKey, JSON.stringify(response), 300);

      // Track search analytics
      await this.trackSearchAnalytics(normalizedQuery, response);

      return response;
    } catch (error) {
      logger.error('Error performing search:', error);
      throw error;
    }
  }

  /**
   * Search books
   */
  private async searchBooks(query: SearchQuery): Promise<{ results: SearchResult[]; total: number }> {
    try {
      const where: Prisma.BookWhereInput = {
        isDeleted: false
      };

      // Apply text search
      if (query.query) {
        where.OR = [
          { title: { contains: query.query, mode: 'insensitive' } },
          { author: { contains: query.query, mode: 'insensitive' } },
          { description: { contains: query.query, mode: 'insensitive' } },
          { genres: { hasSome: [query.query] } },
          { tags: { hasSome: [query.query] } }
        ];
      }

      // Apply filters
      if (query.filters) {
        if (query.filters.genres?.length) {
          where.genres = { hasSome: query.filters.genres };
        }
        if (query.filters.authors?.length) {
          where.author = { in: query.filters.authors };
        }
        if (query.filters.rating) {
          where.reviews = {
            some: {
              rating: {
                gte: query.filters.rating.min || 1,
                lte: query.filters.rating.max || 5
              }
            }
          };
        }
        if (query.filters.dateRange) {
          where.createdAt = {};
          if (query.filters.dateRange.start) {
            where.createdAt.gte = query.filters.dateRange.start;
          }
          if (query.filters.dateRange.end) {
            where.createdAt.lte = query.filters.dateRange.end;
          }
        }
        if (query.filters.language) {
          where.language = query.filters.language;
        }
        if (query.filters.format) {
          where.format = query.filters.format;
        }
        if (query.filters.price) {
          where.price = {};
          if (query.filters.price.min !== undefined) {
            where.price.gte = query.filters.price.min;
          }
          if (query.filters.price.max !== undefined) {
            where.price.lte = query.filters.price.max;
          }
        }
        if (query.filters.tags?.length) {
          where.tags = { hasSome: query.filters.tags };
        }
      }

      // Get total count
      const total = await prisma.book.count({ where });

      // Get books with pagination
      const books = await prisma.book.findMany({
        where,
        include: {
          _count: {
            select: {
              reviews: true,
              favorites: true
            }
          },
          reviews: {
            select: { rating: true }
          }
        },
        skip: ((query.page || 1) - 1) * (query.limit || this.defaultLimit),
        take: query.limit || this.defaultLimit,
        orderBy: this.getBookOrderBy(query.sortBy, query.sortOrder)
      });

      // Convert to search results
      const results: SearchResult[] = books.map(book => {
        const averageRating = book.reviews.length > 0
          ? book.reviews.reduce((sum, r) => sum + r.rating, 0) / book.reviews.length
          : 0;

        const score = this.calculateBookSearchScore(book, query.query, averageRating);
        const highlights = this.generateHighlights(book, query.query);

        return {
          id: book.id,
          type: 'book' as const,
          title: book.title,
          description: book.description,
          score,
          highlights,
          metadata: {
            author: book.author,
            genres: book.genres,
            averageRating,
            reviewCount: book._count.reviews,
            favoriteCount: book._count.favorites,
            language: book.language,
            format: book.format,
            price: book.price,
            publishedDate: book.publishedDate,
            isbn: book.isbn
          },
          url: `/books/${book.id}`
        };
      });

      return { results, total };
    } catch (error) {
      logger.error('Error searching books:', error);
      return { results: [], total: 0 };
    }
  }

  /**
   * Search reviews
   */
  private async searchReviews(query: SearchQuery): Promise<{ results: SearchResult[]; total: number }> {
    try {
      const where: Prisma.ReviewWhereInput = {};

      // Apply text search
      if (query.query) {
        where.OR = [
          { title: { contains: query.query, mode: 'insensitive' } },
          { content: { contains: query.query, mode: 'insensitive' } }
        ];
      }

      // Apply filters
      if (query.filters) {
        if (query.filters.rating) {
          where.rating = {
            gte: query.filters.rating.min || 1,
            lte: query.filters.rating.max || 5
          };
        }
        if (query.filters.dateRange) {
          where.createdAt = {};
          if (query.filters.dateRange.start) {
            where.createdAt.gte = query.filters.dateRange.start;
          }
          if (query.filters.dateRange.end) {
            where.createdAt.lte = query.filters.dateRange.end;
          }
        }
      }

      // Get total count
      const total = await prisma.review.count({ where });

      // Get reviews with pagination
      const reviews = await prisma.review.findMany({
        where,
        include: {
          user: {
            select: { name: true, avatar: true }
          },
          book: {
            select: { title: true, author: true, coverImage: true }
          },
          _count: {
            select: {
              likes: true,
              comments: true
            }
          }
        },
        skip: ((query.page || 1) - 1) * (query.limit || this.defaultLimit),
        take: query.limit || this.defaultLimit,
        orderBy: this.getReviewOrderBy(query.sortBy, query.sortOrder)
      });

      // Convert to search results
      const results: SearchResult[] = reviews.map(review => {
        const score = this.calculateReviewSearchScore(review, query.query);
        const highlights = this.generateReviewHighlights(review, query.query);

        return {
          id: review.id,
          type: 'review' as const,
          title: review.title || `Review of ${review.book.title}`,
          description: review.content,
          score,
          highlights,
          metadata: {
            author: review.user.name,
            bookTitle: review.book.title,
            bookAuthor: review.book.author,
            rating: review.rating,
            likeCount: review._count.likes,
            commentCount: review._count.comments,
            createdAt: review.createdAt
          },
          url: `/reviews/${review.id}`
        };
      });

      return { results, total };
    } catch (error) {
      logger.error('Error searching reviews:', error);
      return { results: [], total: 0 };
    }
  }

  /**
   * Search users
   */
  private async searchUsers(query: SearchQuery): Promise<{ results: SearchResult[]; total: number }> {
    try {
      const where: Prisma.UserWhereInput = {};

      // Apply text search
      if (query.query) {
        where.OR = [
          { name: { contains: query.query, mode: 'insensitive' } },
          { email: { contains: query.query, mode: 'insensitive' } },
          { bio: { contains: query.query, mode: 'insensitive' } },
          { interests: { hasSome: [query.query] } }
        ];
      }

      // Apply filters
      if (query.filters) {
        if (query.filters.userRole) {
          where.role = query.filters.userRole;
        }
        if (query.filters.isVerified !== undefined) {
          where.isVerified = query.filters.isVerified;
        }
        if (query.filters.dateRange) {
          where.createdAt = {};
          if (query.filters.dateRange.start) {
            where.createdAt.gte = query.filters.dateRange.start;
          }
          if (query.filters.dateRange.end) {
            where.createdAt.lte = query.filters.dateRange.end;
          }
        }
      }

      // Get total count
      const total = await prisma.user.count({ where });

      // Get users with pagination
      const users = await prisma.user.findMany({
        where,
        include: {
          _count: {
            select: {
              reviews: true,
              favorites: true,
              followers: true,
              following: true
            }
          }
        },
        skip: ((query.page || 1) - 1) * (query.limit || this.defaultLimit),
        take: query.limit || this.defaultLimit,
        orderBy: this.getUserOrderBy(query.sortBy, query.sortOrder)
      });

      // Convert to search results
      const results: SearchResult[] = users.map(user => {
        const score = this.calculateUserSearchScore(user, query.query);
        const highlights = this.generateUserHighlights(user, query.query);

        return {
          id: user.id,
          type: 'user' as const,
          title: user.name,
          description: user.bio,
          score,
          highlights,
          metadata: {
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            reviewCount: user._count.reviews,
            favoriteCount: user._count.favorites,
            followerCount: user._count.followers,
            followingCount: user._count.following,
            interests: user.interests,
            createdAt: user.createdAt
          },
          url: `/users/${user.id}`
        };
      });

      return { results, total };
    } catch (error) {
      logger.error('Error searching users:', error);
      return { results: [], total: 0 };
    }
  }

  /**
   * Generate search facets
   */
  private async generateFacets(results: SearchResult[], filters: SearchFilters): Promise<SearchFacets> {
    try {
      const facets: SearchFacets = {
        genres: [],
        authors: [],
        ratings: [],
        dates: [],
        languages: []
      };

      // Count genres
      const genreCount: Record<string, number> = {};
      results.forEach(result => {
        if (result.type === 'book' && result.metadata.genres) {
          result.metadata.genres.forEach((genre: string) => {
            genreCount[genre] = (genreCount[genre] || 0) + 1;
          });
        }
      });

      facets.genres = Object.entries(genreCount)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Count authors
      const authorCount: Record<string, number> = {};
      results.forEach(result => {
        if (result.type === 'book' && result.metadata.author) {
          authorCount[result.metadata.author] = (authorCount[result.metadata.author] || 0) + 1;
        }
      });

      facets.authors = Object.entries(authorCount)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Count ratings
      const ratingCount: Record<number, number> = {};
      results.forEach(result => {
        if (result.metadata.averageRating !== undefined) {
          const rating = Math.floor(result.metadata.averageRating);
          ratingCount[rating] = (ratingCount[rating] || 0) + 1;
        }
      });

      facets.ratings = Object.entries(ratingCount)
        .map(([value, count]) => ({ value: parseInt(value), count }))
        .sort((a, b) => a.value - b.value);

      // Count dates (by month)
      const dateCount: Record<string, number> = {};
      results.forEach(result => {
        if (result.metadata.createdAt) {
          const date = new Date(result.metadata.createdAt);
          const monthKey = date.toISOString().slice(0, 7);
          dateCount[monthKey] = (dateCount[monthKey] || 0) + 1;
        }
      });

      facets.dates = Object.entries(dateCount)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.value.localeCompare(a.value))
        .slice(0, 12);

      // Count languages
      const languageCount: Record<string, number> = {};
      results.forEach(result => {
        if (result.type === 'book' && result.metadata.language) {
          languageCount[result.metadata.language] = (languageCount[result.metadata.language] || 0) + 1;
        }
      });

      facets.languages = Object.entries(languageCount)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      return facets;
    } catch (error) {
      logger.error('Error generating facets:', error);
      return {
        genres: [],
        authors: [],
        ratings: [],
        dates: [],
        languages: []
      };
    }
  }

  /**
   * Generate search suggestions
   */
  private async generateSuggestions(query: string): Promise<string[]> {
    try {
      if (!query || query.length < 2) return [];

      const suggestions: string[] = [];

      // Get book title suggestions
      const bookTitles = await prisma.book.findMany({
        where: {
          title: { contains: query, mode: 'insensitive' },
          isDeleted: false
        },
        select: { title: true },
        take: 5
      });

      suggestions.push(...bookTitles.map(b => b.title));

      // Get author suggestions
      const authors = await prisma.book.findMany({
        where: {
          author: { contains: query, mode: 'insensitive' },
          isDeleted: false
        },
        select: { author: true },
        take: 5
      });

      suggestions.push(...authors.map(a => a.author));

      // Get genre suggestions
      const genres = await prisma.book.findMany({
        where: {
          genres: { hasSome: [query] },
          isDeleted: false
        },
        select: { genres: true },
        take: 5
      });

      genres.forEach(book => {
        book.genres.forEach(genre => {
          if (genre.toLowerCase().includes(query.toLowerCase()) && !suggestions.includes(genre)) {
            suggestions.push(genre);
          }
        });
      });

      // Remove duplicates and limit
      return [...new Set(suggestions)].slice(0, 10);
    } catch (error) {
      logger.error('Error generating suggestions:', error);
      return [];
    }
  }

  /**
   * Track search analytics
   */
  private async trackSearchAnalytics(query: SearchQuery, response: SearchResponse): Promise<void> {
    try {
      if (!query.userId) return;

      const analytics: SearchAnalytics = {
        query: query.query,
        resultsCount: response.total,
        filters: query.filters || {},
        userId: query.userId,
        timestamp: new Date(),
        executionTime: response.executionTime,
        clickedResults: []
      };

      // Store in Redis for analytics processing
      const analyticsKey = `search_analytics:${Date.now()}`;
      await redisManager.set(analyticsKey, JSON.stringify(analytics), 86400); // 24 hours TTL

      logger.debug(`Search analytics tracked: ${query.query}`);
    } catch (error) {
      logger.error('Error tracking search analytics:', error);
    }
  }

  /**
   * Normalize search query
   */
  private normalizeQuery(query: SearchQuery): SearchQuery {
    return {
      ...query,
      query: query.query?.trim() || '',
      page: Math.max(1, query.page || 1),
      limit: Math.min(this.maxLimit, Math.max(1, query.limit || this.defaultLimit)),
      sortOrder: query.sortOrder || 'desc'
    };
  }

  /**
   * Generate cache key for search results
   */
  private generateCacheKey(query: SearchQuery): string {
    const key = `search:${query.query}:${JSON.stringify(query.filters)}:${query.sortBy}:${query.sortOrder}:${query.page}:${query.limit}`;
    return Buffer.from(key).toString('base64').slice(0, 64);
  }

  /**
   * Sort search results
   */
  private sortResults(results: SearchResult[], sortBy?: string, sortOrder: 'asc' | 'desc' = 'desc'): SearchResult[] {
    if (!sortBy) {
      // Default sort by relevance score
      return results.sort((a, b) => sortOrder === 'desc' ? b.score - a.score : a.score - b.score);
    }

    return results.sort((a, b) => {
      let aValue: any = a.metadata[sortBy];
      let bValue: any = b.metadata[sortBy];

      if (aValue === undefined || bValue === undefined) {
        return 0;
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }

  /**
   * Paginate search results
   */
  private paginateResults(results: SearchResult[], page: number, limit: number): SearchResult[] {
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    return results.slice(startIndex, endIndex);
  }

  /**
   * Calculate book search score
   */
  private calculateBookSearchScore(book: any, query: string, averageRating: number): number {
    let score = 0;

    // Title match (highest weight)
    if (book.title.toLowerCase().includes(query.toLowerCase())) {
      score += 10;
    }

    // Author match
    if (book.author.toLowerCase().includes(query.toLowerCase())) {
      score += 8;
    }

    // Description match
    if (book.description?.toLowerCase().includes(query.toLowerCase())) {
      score += 5;
    }

    // Genre match
    if (book.genres.some((genre: string) => genre.toLowerCase().includes(query.toLowerCase()))) {
      score += 6;
    }

    // Rating boost
    score += averageRating * 0.5;

    // Popularity boost
    score += Math.min(book._count.reviews, 100) * 0.01;
    score += Math.min(book._count.favorites, 50) * 0.02;

    return Math.round(score * 100) / 100;
  }

  /**
   * Calculate review search score
   */
  private calculateReviewSearchScore(review: any, query: string): number {
    let score = 0;

    // Title match
    if (review.title?.toLowerCase().includes(query.toLowerCase())) {
      score += 8;
    }

    // Content match
    if (review.content.toLowerCase().includes(query.toLowerCase())) {
      score += 6;
    }

    // Rating boost
    score += review.rating * 0.5;

    // Engagement boost
    score += Math.min(review._count.likes, 50) * 0.02;
    score += Math.min(review._count.comments, 20) * 0.03;

    return Math.round(score * 100) / 100;
  }

  /**
   * Calculate user search score
   */
  private calculateUserSearchScore(user: any, query: string): number {
    let score = 0;

    // Name match
    if (user.name.toLowerCase().includes(query.toLowerCase())) {
      score += 10;
    }

    // Bio match
    if (user.bio?.toLowerCase().includes(query.toLowerCase())) {
      score += 6;
    }

    // Interest match
    if (user.interests?.some((interest: string) => interest.toLowerCase().includes(query.toLowerCase()))) {
      score += 5;
    }

    // Activity boost
    score += Math.min(user._count.reviews, 100) * 0.01;
    score += Math.min(user._count.followers, 100) * 0.02;

    return Math.round(score * 100) / 100;
  }

  /**
   * Generate highlights for books
   */
  private generateHighlights(book: any, query: string): string[] {
    const highlights: string[] = [];
    const queryLower = query.toLowerCase();

    if (book.title.toLowerCase().includes(queryLower)) {
      highlights.push(`Title: ${book.title}`);
    }

    if (book.author.toLowerCase().includes(queryLower)) {
      highlights.push(`Author: ${book.author}`);
    }

    if (book.description?.toLowerCase().includes(queryLower)) {
      const excerpt = this.extractExcerpt(book.description, query);
      highlights.push(`Description: ${excerpt}`);
    }

    const matchingGenres = book.genres.filter((genre: string) => 
      genre.toLowerCase().includes(queryLower)
    );
    if (matchingGenres.length > 0) {
      highlights.push(`Genres: ${matchingGenres.join(', ')}`);
    }

    return highlights.slice(0, 3);
  }

  /**
   * Generate highlights for reviews
   */
  private generateReviewHighlights(review: any, query: string): string[] {
    const highlights: string[] = [];
    const queryLower = query.toLowerCase();

    if (review.title?.toLowerCase().includes(queryLower)) {
      highlights.push(`Title: ${review.title}`);
    }

    if (review.content.toLowerCase().includes(queryLower)) {
      const excerpt = this.extractExcerpt(review.content, query);
      highlights.push(`Content: ${excerpt}`);
    }

    highlights.push(`Book: ${review.book.title} by ${review.book.author}`);

    return highlights.slice(0, 3);
  }

  /**
   * Generate highlights for users
   */
  private generateUserHighlights(user: any, query: string): string[] {
    const highlights: string[] = [];
    const queryLower = query.toLowerCase();

    if (user.name.toLowerCase().includes(queryLower)) {
      highlights.push(`Name: ${user.name}`);
    }

    if (user.bio?.toLowerCase().includes(queryLower)) {
      const excerpt = this.extractExcerpt(user.bio, query);
      highlights.push(`Bio: ${excerpt}`);
    }

    const matchingInterests = user.interests?.filter((interest: string) => 
      interest.toLowerCase().includes(queryLower)
    );
    if (matchingInterests?.length > 0) {
      highlights.push(`Interests: ${matchingInterests.join(', ')}`);
    }

    return highlights.slice(0, 3);
  }

  /**
   * Extract excerpt with query highlighted
   */
  private extractExcerpt(text: string, query: string, maxLength: number = 150): string {
    const queryLower = query.toLowerCase();
    const textLower = text.toLowerCase();
    const index = textLower.indexOf(queryLower);

    if (index === -1) {
      return text.slice(0, maxLength) + (text.length > maxLength ? '...' : '');
    }

    const start = Math.max(0, index - 50);
    const end = Math.min(text.length, index + query.length + 50);
    
    let excerpt = text.slice(start, end);
    if (start > 0) excerpt = '...' + excerpt;
    if (end < text.length) excerpt = excerpt + '...';

    return excerpt;
  }

  /**
   * Get book order by clause
   */
  private getBookOrderBy(sortBy?: string, sortOrder: 'asc' | 'desc' = 'desc') {
    switch (sortBy) {
      case 'title':
        return { title: sortOrder };
      case 'author':
        return { author: sortOrder };
      case 'rating':
        return { reviews: { _avg: { rating: sortOrder } } };
      case 'reviews':
        return { reviews: { _count: sortOrder } };
      case 'favorites':
        return { favorites: { _count: sortOrder } };
      case 'date':
        return { createdAt: sortOrder };
      case 'price':
        return { price: sortOrder };
      default:
        return { createdAt: 'desc' };
    }
  }

  /**
   * Get review order by clause
   */
  private getReviewOrderBy(sortBy?: string, sortOrder: 'asc' | 'desc' = 'desc') {
    switch (sortBy) {
      case 'rating':
        return { rating: sortOrder };
      case 'likes':
        return { likes: { _count: sortOrder } };
      case 'comments':
        return { comments: { _count: sortOrder } };
      case 'date':
        return { createdAt: sortOrder };
      default:
        return { createdAt: 'desc' };
    }
  }

  /**
   * Get user order by clause
   */
  private getUserOrderBy(sortBy?: string, sortOrder: 'asc' | 'desc' = 'desc') {
    switch (sortBy) {
      case 'name':
        return { name: sortOrder };
      case 'reviews':
        return { reviews: { _count: sortOrder } };
      case 'followers':
        return { followers: { _count: sortOrder } };
      case 'date':
        return { createdAt: sortOrder };
      default:
        return { createdAt: 'desc' };
    }
  }

  /**
   * Get search suggestions for autocomplete
   */
  async getAutocompleteSuggestions(query: string, limit: number = 10): Promise<SearchSuggestion[]> {
    try {
      if (!query || query.length < 2) return [];

      const suggestions: SearchSuggestion[] = [];

      // Book title suggestions
      const bookTitles = await prisma.book.findMany({
        where: {
          title: { contains: query, mode: 'insensitive' },
          isDeleted: false
        },
        select: { title: true },
        take: limit
      });

      suggestions.push(...bookTitles.map(book => ({
        text: book.title,
        type: 'book',
        score: 1.0
      })));

      // Author suggestions
      const authors = await prisma.book.findMany({
        where: {
          author: { contains: query, mode: 'insensitive' },
          isDeleted: false
        },
        select: { author: true },
        take: limit
      });

      suggestions.push(...authors.map(book => ({
        text: book.author,
        type: 'author',
        score: 0.9
      })));

      // Genre suggestions
      const genres = await prisma.book.findMany({
        where: {
          genres: { hasSome: [query] },
          isDeleted: false
        },
        select: { genres: true },
        take: limit
      });

      genres.forEach(book => {
        book.genres.forEach(genre => {
          if (genre.toLowerCase().includes(query.toLowerCase()) && 
              !suggestions.some(s => s.text === genre)) {
            suggestions.push({
              text: genre,
              type: 'genre',
              score: 0.8
            });
          }
        });
      });

      // Remove duplicates and sort by score
      const uniqueSuggestions = suggestions.filter((suggestion, index, self) => 
        index === self.findIndex(s => s.text === suggestion.text)
      );

      return uniqueSuggestions
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
    } catch (error) {
      logger.error('Error getting autocomplete suggestions:', error);
      return [];
    }
  }

  /**
   * Get popular search terms
   */
  async getPopularSearchTerms(limit: number = 10): Promise<Array<{ term: string; count: number }>> {
    try {
      // This would typically come from search analytics
      // For now, return some mock data
      return [
        { term: 'fiction', count: 1250 },
        { term: 'technology', count: 890 },
        { term: 'science', count: 756 },
        { term: 'history', count: 654 },
        { term: 'philosophy', count: 543 },
        { term: 'biography', count: 432 },
        { term: 'mystery', count: 398 },
        { term: 'romance', count: 345 },
        { term: 'fantasy', count: 298 },
        { term: 'self-help', count: 267 }
      ].slice(0, limit);
    } catch (error) {
      logger.error('Error getting popular search terms:', error);
      return [];
    }
  }

  /**
   * Clear search cache
   */
  async clearSearchCache(): Promise<void> {
    try {
      const keys = await redisManager.keys('search:*');
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} search cache entries`);
      }
    } catch (error) {
      logger.error('Error clearing search cache:', error);
    }
  }
}

export const searchService = new SearchService();
export default searchService;
