import { PrismaClient } from '@prisma/client';
import OpenAI from 'openai';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';

const prisma = new PrismaClient();

export interface AIRecommendationRequest {
  userId: string;
  context?: 'discovery' | 'similar' | 'trending' | 'personalized';
  limit?: number;
  preferences?: {
    genres?: string[];
    authors?: string[];
    themes?: string[];
    readingLevel?: 'beginner' | 'intermediate' | 'advanced';
  };
}

export interface AIBookAnalysis {
  summary: string;
  keyThemes: string[];
  readingLevel: string;
  targetAudience: string;
  contentWarnings?: string[];
  discussionPoints: string[];
  relatedTopics: string[];
}

export interface AIUserInsights {
  readingPatterns: string[];
  genrePreferences: Array<{ genre: string; confidence: number }>;
  readingGoals: string[];
  recommendations: string[];
  improvementAreas: string[];
}

export interface AIContentModeration {
  isAppropriate: boolean;
  contentWarnings: string[];
  moderationScore: number;
  flaggedContent: string[];
  suggestions: string[];
}

export class AIService {
  private openai: OpenAI;
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor() {
    this.openai = new OpenAI({
      apiKey: config.OPENAI.API_KEY,
      organization: config.OPENAI.ORGANIZATION_ID,
    });
  }

  /**
   * Generate personalized book recommendations using AI
   */
  async generatePersonalizedRecommendations(request: AIRecommendationRequest): Promise<any[]> {
    try {
      const cacheKey = `ai_recommendations:${request.userId}:${request.context}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        logger.info(`AI recommendations retrieved from cache for user ${request.userId}`);
        return JSON.parse(cached);
      }

      // Get user data for context
      const userData = await this.getUserDataForRecommendations(request.userId);
      
      // Generate AI prompt
      const prompt = this.buildRecommendationPrompt(userData, request);
      
      // Get AI response
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert book recommendation AI. Provide personalized book suggestions based on user preferences and reading history.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1000,
        temperature: 0.7,
      });

      const aiResponse = completion.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from OpenAI');
      }

      // Parse AI response and get book recommendations
      const recommendations = await this.parseAIRecommendations(aiResponse, request.limit || 10);
      
      // Cache the results
      await redisManager.set(cacheKey, JSON.stringify(recommendations), this.CACHE_TTL);
      
      logger.info(`AI recommendations generated for user ${request.userId}`);
      return recommendations;

    } catch (error) {
      logger.error('Error generating AI recommendations:', error);
      // Fallback to rule-based recommendations
      return this.getFallbackRecommendations(request);
    }
  }

  /**
   * Analyze book content using AI
   */
  async analyzeBookContent(bookId: string): Promise<AIBookAnalysis> {
    try {
      const cacheKey = `ai_analysis:book:${bookId}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Get book data
      const book = await prisma.book.findUnique({
        where: { id: bookId },
        include: { reviews: { include: { user: true } } }
      });

      if (!book) {
        throw new Error('Book not found');
      }

      // Build analysis prompt
      const prompt = this.buildBookAnalysisPrompt(book);
      
      // Get AI analysis
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert literary analyst. Provide comprehensive analysis of books including themes, reading level, and discussion points.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1500,
        temperature: 0.5,
      });

      const aiResponse = completion.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from OpenAI');
      }

      // Parse AI response
      const analysis = this.parseBookAnalysis(aiResponse);
      
      // Cache the results
      await redisManager.set(cacheKey, JSON.stringify(analysis), this.CACHE_TTL * 2); // Longer cache for analysis
      
      logger.info(`AI analysis completed for book ${bookId}`);
      return analysis;

    } catch (error) {
      logger.error('Error analyzing book content:', error);
      return this.getDefaultBookAnalysis();
    }
  }

  /**
   * Generate user insights using AI
   */
  async generateUserInsights(userId: string): Promise<AIUserInsights> {
    try {
      const cacheKey = `ai_insights:user:${userId}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Get user data
      const userData = await this.getUserDataForInsights(userId);
      
      // Build insights prompt
      const prompt = this.buildUserInsightsPrompt(userData);
      
      // Get AI insights
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert reading coach. Analyze user reading patterns and provide personalized insights and recommendations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1200,
        temperature: 0.6,
      });

      const aiResponse = completion.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from OpenAI');
      }

      // Parse AI response
      const insights = this.parseUserInsights(aiResponse);
      
      // Cache the results
      await redisManager.set(cacheKey, JSON.stringify(insights), this.CACHE_TTL);
      
      logger.info(`AI insights generated for user ${userId}`);
      return insights;

    } catch (error) {
      logger.error('Error generating user insights:', error);
      return this.getDefaultUserInsights();
    }
  }

  /**
   * Moderate content using AI
   */
  async moderateContent(content: string, contentType: 'review' | 'comment' | 'book'): Promise<AIContentModeration> {
    try {
      // Build moderation prompt
      const prompt = this.buildModerationPrompt(content, contentType);
      
      // Get AI moderation
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a content moderation expert. Analyze content for appropriateness, identify potential issues, and provide moderation scores.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 800,
        temperature: 0.3,
      });

      const aiResponse = completion.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from OpenAI');
      }

      // Parse AI response
      const moderation = this.parseContentModeration(aiResponse);
      
      logger.info(`AI content moderation completed for ${contentType}`);
      return moderation;

    } catch (error) {
      logger.error('Error moderating content:', error);
      return this.getDefaultContentModeration();
    }
  }

  /**
   * Generate reading suggestions based on current book
   */
  async generateReadingSuggestions(currentBookId: string, userId?: string): Promise<any[]> {
    try {
      const cacheKey = `ai_suggestions:book:${currentBookId}:${userId || 'anonymous'}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Get current book data
      const currentBook = await prisma.book.findUnique({
        where: { id: currentBookId },
        include: { reviews: true }
      });

      if (!currentBook) {
        throw new Error('Book not found');
      }

      // Get user preferences if available
      let userPreferences = null;
      if (userId) {
        userPreferences = await this.getUserPreferences(userId);
      }

      // Build suggestion prompt
      const prompt = this.buildReadingSuggestionsPrompt(currentBook, userPreferences);
      
      // Get AI suggestions
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert reading guide. Suggest books that would be great to read next based on the current book and user preferences.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1000,
        temperature: 0.7,
      });

      const aiResponse = completion.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from OpenAI');
      }

      // Parse AI response and get book suggestions
      const suggestions = await this.parseReadingSuggestions(aiResponse);
      
      // Cache the results
      await redisManager.set(cacheKey, JSON.stringify(suggestions), this.CACHE_TTL);
      
      logger.info(`AI reading suggestions generated for book ${currentBookId}`);
      return suggestions;

    } catch (error) {
      logger.error('Error generating reading suggestions:', error);
      return this.getFallbackReadingSuggestions(currentBookId);
    }
  }

  // Private helper methods
  private async getUserDataForRecommendations(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        reviews: { include: { book: true } },
        favorites: { include: { book: true } },
        readingGoals: true,
        achievements: true,
      }
    });

    if (!user) throw new Error('User not found');

    return {
      user,
      readingHistory: user.reviews,
      favorites: user.favorites,
      goals: user.readingGoals,
      achievements: user.achievements,
    };
  }

  private async getUserDataForInsights(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        reviews: { include: { book: true } },
        favorites: { include: { book: true } },
        readingGoals: true,
        achievements: true,
        bookProgress: true,
        searchHistory: true,
      }
    });

    if (!user) throw new Error('User not found');

    return {
      user,
      readingHistory: user.reviews,
      favorites: user.favorites,
      goals: user.readingGoals,
      achievements: user.achievements,
      progress: user.bookProgress,
      searches: user.searchHistory,
    };
  }

  private async getUserPreferences(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        favorites: { include: { book: true } },
        reviews: { include: { book: true } },
      }
    });

    if (!user) return null;

    return {
      favoriteGenres: this.extractGenres(user.favorites.map(f => f.book)),
      favoriteAuthors: this.extractAuthors(user.favorites.map(f => f.book)),
      readingLevel: this.assessReadingLevel(user.reviews),
    };
  }

  private buildRecommendationPrompt(userData: any, request: AIRecommendationRequest): string {
    const { user, readingHistory, favorites, goals } = userData;
    
    return `
Generate personalized book recommendations for ${user.name} (${user.username}).

User Profile:
- Bio: ${user.bio}
- Location: ${user.location}
- Reading Level: ${this.assessReadingLevel(readingHistory)}

Reading History (${readingHistory.length} books):
${readingHistory.slice(0, 10).map(r => `- ${r.book.title} by ${r.book.author} (${r.rating}/5)`).join('\n')}

Favorite Books (${favorites.length}):
${favorites.slice(0, 10).map(f => `- ${f.book.title} by ${f.book.author}`).join('\n')}

Reading Goals:
${goals.map(g => `- ${g.title}: ${g.description}`).join('\n')}

Context: ${request.context}
Preferences: ${JSON.stringify(request.preferences)}

Generate ${request.limit || 10} personalized book recommendations with explanations for why each book would be perfect for this user.
Format: Return a JSON array with objects containing: title, author, genre, reason, confidence (1-10)
    `;
  }

  private buildBookAnalysisPrompt(book: any): string {
    return `
Analyze the following book and provide comprehensive insights:

Book: ${book.title} by ${book.author}
Genre: ${book.genre}
Description: ${book.description}
Pages: ${book.pages}
Language: ${book.language}

Reviews (${book.reviews.length}):
${book.reviews.slice(0, 5).map(r => `- ${r.rating}/5: ${r.content.substring(0, 100)}...`).join('\n')}

Provide analysis in the following JSON format:
{
  "summary": "Brief summary",
  "keyThemes": ["theme1", "theme2"],
  "readingLevel": "beginner/intermediate/advanced",
  "targetAudience": "Description",
  "contentWarnings": ["warning1", "warning2"],
  "discussionPoints": ["point1", "point2"],
  "relatedTopics": ["topic1", "topic2"]
}
    `;
  }

  private buildUserInsightsPrompt(userData: any): string {
    const { user, readingHistory, favorites, goals, progress, searches } = userData;
    
    return `
Analyze the reading patterns and provide insights for ${user.name}:

Reading History (${readingHistory.length} books):
${readingHistory.slice(0, 15).map(r => `- ${r.book.title} (${r.book.genre}) - ${r.rating}/5`).join('\n')}

Favorite Genres:
${this.extractGenres(favorites.map(f => f.book)).map(g => `- ${g}`).join('\n')}

Reading Goals:
${goals.map(g => `- ${g.title}: ${g.description}`).join('\n')}

Search Patterns:
${searches.slice(0, 10).map(s => `- ${s.query}`).join('\n')}

Provide insights in the following JSON format:
{
  "readingPatterns": ["pattern1", "pattern2"],
  "genrePreferences": [{"genre": "genre1", "confidence": 0.9}],
  "readingGoals": ["goal1", "goal2"],
  "recommendations": ["rec1", "rec2"],
  "improvementAreas": ["area1", "area2"]
}
    `;
  }

  private buildModerationPrompt(content: string, contentType: string): string {
    return `
Moderate the following ${contentType} content for appropriateness:

Content: "${content}"

Analyze for:
- Inappropriate language or content
- Hate speech or discrimination
- Violence or graphic content
- Spam or promotional content
- Personal information exposure

Provide moderation in the following JSON format:
{
  "isAppropriate": true/false,
  "contentWarnings": ["warning1", "warning2"],
  "moderationScore": 0-10,
  "flaggedContent": ["content1", "content2"],
  "suggestions": ["suggestion1", "suggestion2"]
}
    `;
  }

  private buildReadingSuggestionsPrompt(currentBook: any, userPreferences: any): string {
    let prompt = `
Based on this book, suggest what to read next:

Current Book: ${currentBook.title} by ${currentBook.author}
Genre: ${currentBook.genre}
Description: ${currentBook.description}
Rating: ${currentBook.averageRating || 'N/A'}/5
`;

    if (userPreferences) {
      prompt += `
User Preferences:
- Favorite Genres: ${userPreferences.favoriteGenres.join(', ')}
- Favorite Authors: ${userPreferences.favoriteAuthors.join(', ')}
- Reading Level: ${userPreferences.readingLevel}
`;
    }

    prompt += `
Suggest 5-8 books that would be great to read next. Consider:
- Similar themes or writing style
- Same genre or author
- Complementary genres
- Reading level progression

Format: Return a JSON array with objects containing: title, author, genre, reason, readingOrder
`;

    return prompt;
  }

  private async parseAIRecommendations(aiResponse: string, limit: number): Promise<any[]> {
    try {
      // Extract JSON from AI response
      const jsonMatch = aiResponse.match(/\[.*\]/s);
      if (!jsonMatch) {
        throw new Error('No JSON array found in AI response');
      }

      const recommendations = JSON.parse(jsonMatch[0]);
      
      // Get actual book data from database
      const bookPromises = recommendations.slice(0, limit).map(async (rec: any) => {
        const book = await prisma.book.findFirst({
          where: {
            OR: [
              { title: { contains: rec.title, mode: 'insensitive' } },
              { author: { contains: rec.author, mode: 'insensitive' } }
            ]
          }
        });
        
        return book ? { ...rec, bookId: book.id, book } : null;
      });

      const books = await Promise.all(bookPromises);
      return books.filter(Boolean);
    } catch (error) {
      logger.error('Error parsing AI recommendations:', error);
      return [];
    }
  }

  private parseBookAnalysis(aiResponse: string): AIBookAnalysis {
    try {
      const jsonMatch = aiResponse.match(/\{.*\}/s);
      if (!jsonMatch) {
        throw new Error('No JSON object found in AI response');
      }

      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      logger.error('Error parsing book analysis:', error);
      return this.getDefaultBookAnalysis();
    }
  }

  private parseUserInsights(aiResponse: string): AIUserInsights {
    try {
      const jsonMatch = aiResponse.match(/\{.*\}/s);
      if (!jsonMatch) {
        throw new Error('No JSON object found in AI response');
      }

      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      logger.error('Error parsing user insights:', error);
      return this.getDefaultUserInsights();
    }
  }

  private parseContentModeration(aiResponse: string): AIContentModeration {
    try {
      const jsonMatch = aiResponse.match(/\{.*\}/s);
      if (!jsonMatch) {
        throw new Error('No JSON object found in AI response');
      }

      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      logger.error('Error parsing content moderation:', error);
      return this.getDefaultContentModeration();
    }
  }

  private async parseReadingSuggestions(aiResponse: string): Promise<any[]> {
    try {
      const jsonMatch = aiResponse.match(/\[.*\]/s);
      if (!jsonMatch) {
        throw new Error('No JSON array found in AI response');
      }

      const suggestions = JSON.parse(jsonMatch[0]);
      
      // Get actual book data from database
      const bookPromises = suggestions.map(async (suggestion: any) => {
        const book = await prisma.book.findFirst({
          where: {
            OR: [
              { title: { contains: suggestion.title, mode: 'insensitive' } },
              { author: { contains: suggestion.author, mode: 'insensitive' } }
            ]
          }
        });
        
        return book ? { ...suggestion, bookId: book.id, book } : null;
      });

      const books = await Promise.all(bookPromises);
      return books.filter(Boolean);
    } catch (error) {
      logger.error('Error parsing reading suggestions:', error);
      return [];
    }
  }

  // Fallback methods
  private async getFallbackRecommendations(request: AIRecommendationRequest): Promise<any[]> {
    const books = await prisma.book.findMany({
      take: request.limit || 10,
      orderBy: { averageRating: 'desc' }
    });
    
    return books.map(book => ({
      bookId: book.id,
      book,
      reason: 'Popular and highly-rated book',
      confidence: 7
    }));
  }

  private getDefaultBookAnalysis(): AIBookAnalysis {
    return {
      summary: 'Analysis not available',
      keyThemes: ['General themes'],
      readingLevel: 'intermediate',
      targetAudience: 'General readers',
      contentWarnings: [],
      discussionPoints: ['General discussion topics'],
      relatedTopics: ['Related subjects']
    };
  }

  private getDefaultUserInsights(): AIUserInsights {
    return {
      readingPatterns: ['General reading patterns'],
      genrePreferences: [{ genre: 'General', confidence: 0.5 }],
      readingGoals: ['Continue reading diverse books'],
      recommendations: ['Explore new genres'],
      improvementAreas: ['Expand reading horizons']
    };
  }

  private getDefaultContentModeration(): AIContentModeration {
    return {
      isAppropriate: true,
      contentWarnings: [],
      moderationScore: 10,
      flaggedContent: [],
      suggestions: ['Content appears appropriate']
    };
  }

  private async getFallbackReadingSuggestions(bookId: string): Promise<any[]> {
    const currentBook = await prisma.book.findUnique({
      where: { id: bookId }
    });

    if (!currentBook) return [];

    const suggestions = await prisma.book.findMany({
      where: {
        OR: [
          { genre: currentBook.genre },
          { author: currentBook.author }
        ],
        id: { not: bookId }
      },
      take: 5,
      orderBy: { averageRating: 'desc' }
    });

    return suggestions.map(book => ({
      bookId: book.id,
      book,
      reason: `Similar to ${currentBook.title}`,
      readingOrder: 'Next'
    }));
  }

  // Utility methods
  private extractGenres(books: any[]): string[] {
    const genreCounts: Record<string, number> = {};
    books.forEach(book => {
      if (book.genre) {
        genreCounts[book.genre] = (genreCounts[book.genre] || 0) + 1;
      }
    });
    
    return Object.entries(genreCounts)
      .sort(([,a], [,b]) => b - a)
      .map(([genre]) => genre);
  }

  private extractAuthors(books: any[]): string[] {
    const authorCounts: Record<string, number> = {};
    books.forEach(book => {
      if (book.author) {
        authorCounts[book.author] = (authorCounts[book.author] || 0) + 1;
      }
    });
    
    return Object.entries(authorCounts)
      .sort(([,a], [,b]) => b - a)
      .map(([author]) => author);
  }

  private assessReadingLevel(reviews: any[]): string {
    if (reviews.length === 0) return 'beginner';
    
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    const complexity = reviews.reduce((sum, r) => sum + (r.content?.length || 0), 0) / reviews.length;
    
    if (avgRating >= 4.5 && complexity > 200) return 'advanced';
    if (avgRating >= 3.5 && complexity > 100) return 'intermediate';
    return 'beginner';
  }

  /**
   * Clear AI service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys('ai_*');
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} AI service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing AI service cache:', error);
    }
  }
}

export const aiService = new AIService();
export default aiService;
