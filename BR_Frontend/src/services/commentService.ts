import api, { API_ENDPOINTS, buildUrl, ApiResponse, PaginationParams, PaginatedResponse, handleApiError } from './api';

// Types
export interface Comment {
  id: string;
  reviewId: string;
  userId: string;
  content: string;
  parentId?: string;
  isReply: boolean;
  helpfulCount: number;
  user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  review: {
    id: string;
    title: string;
    bookId: string;
    bookTitle: string;
  };
  replies?: Comment[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommentData {
  content: string;
  parentId?: string;
}

export interface UpdateCommentData {
  content: string;
}

export interface CommentFilters {
  reviewId?: string;
  userId?: string;
  parentId?: string;
  isReply?: boolean;
}

export interface CommentSearchParams extends PaginationParams {
  q?: string;
  reviewId?: string;
  userId?: string;
  parentId?: string;
  isReply?: boolean;
  sortBy?: 'helpfulCount' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface CommentStats {
  totalComments: number;
  totalReplies: number;
  averageHelpfulCount: number;
  commentTrend: {
    date: string;
    count: number;
  }[];
  topCommenters: {
    userId: string;
    username: string;
    commentCount: number;
  }[];
}

// Comment Service
class CommentService {
  // Get all comments with filtering and pagination
  async getAllComments(filters: CommentFilters = {}, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Comment>>> {
    try {
      const response = await api.get(API_ENDPOINTS.COMMENTS.ALL, {
        params: { ...filters, ...pagination }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get comment by ID
  async getCommentById(commentId: string): Promise<ApiResponse<Comment>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.BY_ID, { id: commentId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Create a new comment on a review
  async createComment(reviewId: string, data: CreateCommentData): Promise<ApiResponse<Comment>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.CREATE, { reviewId });
      const response = await api.post(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Create a reply to a comment
  async createReply(commentId: string, data: CreateCommentData): Promise<ApiResponse<Comment>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.REPLY, { commentId });
      const response = await api.post(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all comments for a specific review
  async getReviewComments(reviewId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Comment>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.BY_REVIEW, { reviewId });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all comments by a specific user
  async getUserComments(userId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Comment>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.BY_USER, { userId });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get all replies to a comment
  async getCommentReplies(commentId: string, pagination: PaginationParams = {}): Promise<ApiResponse<PaginatedResponse<Comment>>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.REPLIES, { id: commentId });
      const response = await api.get(url, { params: pagination });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get complete comment thread
  async getCommentThread(commentId: string): Promise<ApiResponse<Comment>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.THREAD, { id: commentId });
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get recent comments
  async getRecentComments(limit = 20): Promise<ApiResponse<Comment[]>> {
    try {
      const response = await api.get(API_ENDPOINTS.COMMENTS.RECENT, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Search comments
  async searchComments(params: CommentSearchParams): Promise<ApiResponse<PaginatedResponse<Comment>>> {
    try {
      const response = await api.get(API_ENDPOINTS.COMMENTS.SEARCH, {
        params
      });
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Update comment (Comment owner only)
  async updateComment(commentId: string, data: UpdateCommentData): Promise<ApiResponse<Comment>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.UPDATE, { id: commentId });
      const response = await api.put(url, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Delete comment (Comment owner or Admin)
  async deleteComment(commentId: string): Promise<ApiResponse<void>> {
    try {
      const url = buildUrl(API_ENDPOINTS.COMMENTS.DELETE, { id: commentId });
      const response = await api.delete(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get comment statistics
  async getCommentStats(): Promise<ApiResponse<CommentStats>> {
    try {
      const response = await api.get(API_ENDPOINTS.COMMENTS.STATS);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get comments for homepage
  async getHomepageComments(): Promise<ApiResponse<{
    recent: Comment[];
    popular: Comment[];
    trending: Comment[];
  }>> {
    try {
      const [recent, popular] = await Promise.all([
        this.getRecentComments(8),
        this.getCommentStats()
      ]);

      return {
        success: true,
        data: {
          recent: recent.data || [],
          popular: [], // Will be calculated from helpful count
          trending: [] // Will be implemented in Epic 8
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get comment analytics for admin dashboard
  async getCommentAnalytics(period: '7d' | '30d' | '90d' = '30d'): Promise<ApiResponse<{
    totalComments: number;
    totalReplies: number;
    averageHelpfulCount: number;
    commentTrend: { date: string; count: number }[];
    topCommenters: { userId: string; username: string; commentCount: number }[];
    commentActivity: { date: string; count: number }[];
  }>> {
    try {
      // This would typically call a dedicated analytics endpoint
      // For now, we'll aggregate data from existing endpoints
      const [allComments, stats] = await Promise.all([
        this.getAllComments({}, { limit: 1000 }),
        this.getCommentStats()
      ]);

      if (!allComments.success || !allComments.data) {
        throw new Error('Failed to fetch comment data');
      }

      const comments = allComments.data.data;
      const totalComments = comments.length;
      const totalReplies = comments.filter(comment => comment.isReply).length;

      return {
        success: true,
        data: {
          totalComments,
          totalReplies,
          averageHelpfulCount: 0, // Would be calculated
          commentTrend: [], // Would be calculated from comment dates
          topCommenters: [], // Would be calculated from user comment counts
          commentActivity: [] // Would be calculated from comment creation dates
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Check if user has commented on a review
  async hasUserCommentedOnReview(reviewId: string, userId: string): Promise<ApiResponse<{ hasCommented: boolean; comment?: Comment }>> {
    try {
      const response = await this.getUserComments(userId, { limit: 1000 });
      
      if (!response.success || !response.data) {
        return { success: true, data: { hasCommented: false } };
      }

      const userComment = response.data.data.find(comment => comment.reviewId === reviewId);
      
      return {
        success: true,
        data: {
          hasCommented: !!userComment,
          comment: userComment
        }
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }

  // Get comment tree for a review (comments with nested replies)
  async getCommentTree(reviewId: string): Promise<ApiResponse<Comment[]>> {
    try {
      const response = await this.getReviewComments(reviewId, { limit: 1000 });
      
      if (!response.success || !response.data) {
        return { success: true, data: [] };
      }

      const comments = response.data.data;
      
      // Build comment tree with nested replies
      const commentMap = new Map<string, Comment>();
      const rootComments: Comment[] = [];

      // First pass: create map of all comments
      comments.forEach(comment => {
        commentMap.set(comment.id, { ...comment, replies: [] });
      });

      // Second pass: build tree structure
      comments.forEach(comment => {
        if (comment.parentId) {
          // This is a reply
          const parentComment = commentMap.get(comment.parentId);
          if (parentComment) {
            parentComment.replies = parentComment.replies || [];
            parentComment.replies.push(commentMap.get(comment.id)!);
          }
        } else {
          // This is a root comment
          rootComments.push(commentMap.get(comment.id)!);
        }
      });

      return {
        success: true,
        data: rootComments
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  }
}

export default new CommentService();
