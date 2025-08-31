import { PrismaClient, Comment, Prisma } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { 
  ValidationError, 
  NotFoundError, 
  ConflictError,
  AuthorizationError
} from '../middleware/errorHandler';

const prisma = new PrismaClient();

export interface CreateCommentData {
  reviewId: string;
  userId: string;
  content: string;
  isPublic?: boolean;
  parentCommentId?: string; // For nested comments
}

export interface UpdateCommentData {
  content: string;
  isPublic?: boolean;
}

export interface CommentWithDetails extends Comment {
  user: {
    id: string;
    name: string;
    username?: string;
    avatarUrl?: string;
  };
  review: {
    id: string;
    book: {
      id: string;
      title: string;
      author: string;
    };
  };
  parentComment?: {
    id: string;
    content: string;
    user: {
      id: string;
      name: string;
      username?: string;
    };
  } | null;
  replies?: CommentWithDetails[];
  _count?: {
    replies: number;
  };
}

export interface CommentFilters {
  reviewId?: string;
  userId?: string;
  parentCommentId?: string;
  isPublic?: boolean;
}

export interface CommentSearchOptions {
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export class CommentService {
  /**
   * Create a new comment
   */
  async createComment(commentData: CreateCommentData): Promise<CommentWithDetails> {
    try {
      // Validate content
      if (!commentData.content.trim()) {
        throw new ValidationError('Comment content cannot be empty');
      }

      // Check if review exists
      const review = await prisma.review.findUnique({
        where: { id: commentData.reviewId }
      });

      if (!review) {
        throw new NotFoundError('Review not found');
      }

      // Check if parent comment exists (for nested comments)
      if (commentData.parentCommentId) {
        const parentComment = await prisma.comment.findUnique({
          where: { id: commentData.parentCommentId }
        });

        if (!parentComment) {
          throw new NotFoundError('Parent comment not found');
        }

        // Ensure parent comment is on the same review
        if (parentComment.reviewId !== commentData.reviewId) {
          throw new ValidationError('Parent comment must be on the same review');
        }
      }

      // Create comment
      const comment = await prisma.comment.create({
        data: {
          reviewId: commentData.reviewId,
          userId: commentData.userId,
          content: commentData.content.trim(),
          isPublic: commentData.isPublic !== false, // Default to public
          parentCommentId: commentData.parentCommentId
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          },
          review: {
            select: {
              id: true,
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true
                }
              }
            }
          },
          parentComment: commentData.parentCommentId ? {
            select: {
              id: true,
              content: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  username: true
                }
              }
            }
          } : undefined
        }
      });

      // Clear review cache
      await this.clearReviewCache(commentData.reviewId);

      logger.info(`Comment created: ${comment.id} on review ${commentData.reviewId}`);
      return comment;
    } catch (error) {
      logger.error('Error creating comment:', error);
      throw error;
    }
  }

  /**
   * Get comment by ID with details
   */
  async getCommentById(commentId: string): Promise<CommentWithDetails | null> {
    try {
      const comment = await prisma.comment.findUnique({
        where: { id: commentId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          },
          review: {
            select: {
              id: true,
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true
                }
              }
            }
          },
          parentComment: {
            select: {
              id: true,
              content: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  username: true
                }
              }
            }
          },
          _count: {
            select: {
              replies: true
            }
          }
        }
      });

      if (comment) {
        // Get replies for this comment
        const replies = await this.getCommentReplies(commentId);
        comment.replies = replies;
      }

      return comment;
    } catch (error) {
      logger.error('Error getting comment by ID:', error);
      throw error;
    }
  }

  /**
   * Update comment
   */
  async updateComment(commentId: string, userId: string, updateData: UpdateCommentData): Promise<CommentWithDetails> {
    try {
      // Check if comment exists and user owns it
      const existingComment = await prisma.comment.findUnique({
        where: { id: commentId }
      });

      if (!existingComment) {
        throw new NotFoundError('Comment not found');
      }

      if (existingComment.userId !== userId) {
        throw new AuthorizationError('You can only edit your own comments');
      }

      // Validate content
      if (!updateData.content.trim()) {
        throw new ValidationError('Comment content cannot be empty');
      }

      // Update comment
      const updatedComment = await prisma.comment.update({
        where: { id: commentId },
        data: {
          content: updateData.content.trim(),
          isPublic: updateData.isPublic,
          updatedAt: new Date()
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          },
          review: {
            select: {
              id: true,
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true
                }
              }
            }
          },
          parentComment: existingComment.parentCommentId ? {
            select: {
              id: true,
              content: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  username: true
                }
              }
            }
          } : undefined,
          _count: {
            select: {
              replies: true
            }
          }
        }
      });

      // Clear review cache
      await this.clearReviewCache(updatedComment.reviewId);

      logger.info(`Comment updated: ${commentId}`);
      return updatedComment;
    } catch (error) {
      logger.error('Error updating comment:', error);
      throw error;
    }
  }

  /**
   * Delete comment (soft delete)
   */
  async deleteComment(commentId: string, userId: string): Promise<void> {
    try {
      // Check if comment exists and user owns it
      const existingComment = await prisma.comment.findUnique({
        where: { id: commentId }
      });

      if (!existingComment) {
        throw new NotFoundError('Comment not found');
      }

      if (existingComment.userId !== userId) {
        throw new AuthorizationError('You can only delete your own comments');
      }

      // Check if comment has replies
      const replyCount = await prisma.comment.count({
        where: { parentCommentId: commentId }
      });

      if (replyCount > 0) {
        throw new ConflictError('Cannot delete comment with replies. Please delete replies first.');
      }

      // Soft delete
      await prisma.comment.update({
        where: { id: commentId },
        data: {
          deletedAt: new Date()
        }
      });

      // Clear review cache
      await this.clearReviewCache(existingComment.reviewId);

      logger.info(`Comment deleted: ${commentId}`);
    } catch (error) {
      logger.error('Error deleting comment:', error);
      throw error;
    }
  }

  /**
   * Get comments with filters
   */
  async getComments(
    filters: CommentFilters = {},
    options: CommentSearchOptions = {}
  ): Promise<{
    comments: CommentWithDetails[];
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
      const where: Prisma.CommentWhereInput = {
        deletedAt: null
      };

      if (filters.reviewId) {
        where.reviewId = filters.reviewId;
      }

      if (filters.userId) {
        where.userId = filters.userId;
      }

      if (filters.parentCommentId) {
        where.parentCommentId = filters.parentCommentId;
      } else {
        // Only get top-level comments by default
        where.parentCommentId = null;
      }

      if (filters.isPublic !== undefined) {
        where.isPublic = filters.isPublic;
      }

      // Build order by
      const orderBy: Prisma.CommentOrderByWithRelationInput = {};
      orderBy[sortBy as keyof Prisma.CommentOrderByWithRelationInput] = sortOrder;

      // Execute query
      const [comments, total] = await Promise.all([
        prisma.comment.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true
              }
            },
            review: {
              select: {
                id: true,
                book: {
                  select: {
                    id: true,
                    title: true,
                    author: true
                  }
                }
              }
            },
            parentComment: {
              select: {
                id: true,
                content: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    username: true
                  }
                }
              }
            },
            _count: {
              select: {
                replies: true
              }
            }
          },
          orderBy,
          take: limit,
          skip: offset
        }),
        prisma.comment.count({ where })
      ]);

      // Get replies for each comment
      const commentsWithReplies = await Promise.all(
        comments.map(async (comment) => {
          const replies = await this.getCommentReplies(comment.id);
          return { ...comment, replies };
        })
      );

      const totalPages = Math.ceil(total / limit);

      return {
        comments: commentsWithReplies,
        total,
        page,
        totalPages
      };
    } catch (error) {
      logger.error('Error getting comments:', error);
      throw error;
    }
  }

  /**
   * Get comments for a specific review
   */
  async getReviewComments(
    reviewId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    comments: CommentWithDetails[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const offset = (page - 1) * limit;

      const [comments, total] = await Promise.all([
        prisma.comment.findMany({
          where: {
            reviewId,
            deletedAt: null,
            parentCommentId: null // Only top-level comments
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true
              }
            },
            review: {
              select: {
                id: true,
                book: {
                  select: {
                    id: true,
                    title: true,
                    author: true
                  }
                }
              }
            },
            _count: {
              select: {
                replies: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset
        }),
        prisma.comment.count({
          where: {
            reviewId,
            deletedAt: null,
            parentCommentId: null
          }
        })
      ]);

      // Get replies for each comment
      const commentsWithReplies = await Promise.all(
        comments.map(async (comment) => {
          const replies = await this.getCommentReplies(comment.id);
          return { ...comment, replies };
        })
      );

      const totalPages = Math.ceil(total / limit);

      return {
        comments: commentsWithReplies,
        total,
        page,
        totalPages
      };
    } catch (error) {
      logger.error('Error getting review comments:', error);
      throw error;
    }
  }

  /**
   * Get user comments
   */
  async getUserComments(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    comments: CommentWithDetails[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const offset = (page - 1) * limit;

      const [comments, total] = await Promise.all([
        prisma.comment.findMany({
          where: {
            userId,
            deletedAt: null
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true
              }
            },
            review: {
              select: {
                id: true,
                book: {
                  select: {
                    id: true,
                    title: true,
                    author: true
                  }
                }
              }
            },
            parentComment: {
              select: {
                id: true,
                content: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    username: true
                  }
                }
              }
            },
            _count: {
              select: {
                replies: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset
        }),
        prisma.comment.count({
          where: {
            userId,
            deletedAt: null
          }
        })
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        comments,
        total,
        page,
        totalPages
      };
    } catch (error) {
      logger.error('Error getting user comments:', error);
      throw error;
    }
  }

  /**
   * Get comment replies
   */
  async getCommentReplies(commentId: string, limit: number = 10): Promise<CommentWithDetails[]> {
    try {
      const replies = await prisma.comment.findMany({
        where: {
          parentCommentId: commentId,
          deletedAt: null
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          },
          review: {
            select: {
              id: true,
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true
                }
              }
            }
          },
          _count: {
            select: {
              replies: true
            }
          }
        },
        orderBy: { createdAt: 'asc' },
        take: limit
      });

      return replies;
    } catch (error) {
      logger.error('Error getting comment replies:', error);
      throw error;
    }
  }

  /**
   * Get comment thread (comment + all replies)
   */
  async getCommentThread(commentId: string): Promise<{
    comment: CommentWithDetails | null;
    replies: CommentWithDetails[];
    totalReplies: number;
  }> {
    try {
      const [comment, replies, totalReplies] = await Promise.all([
        this.getCommentById(commentId),
        this.getCommentReplies(commentId, 50), // Get up to 50 replies
        prisma.comment.count({
          where: {
            parentCommentId: commentId,
            deletedAt: null
          }
        })
      ]);

      return {
        comment,
        replies,
        totalReplies
      };
    } catch (error) {
      logger.error('Error getting comment thread:', error);
      throw error;
    }
  }

  /**
   * Get recent comments
   */
  async getRecentComments(limit: number = 10): Promise<CommentWithDetails[]> {
    try {
      const comments = await prisma.comment.findMany({
        where: {
          deletedAt: null,
          isPublic: true
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true
            }
          },
          review: {
            select: {
              id: true,
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true
                }
              }
            }
          },
          parentComment: {
            select: {
              id: true,
              content: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  username: true
                }
              }
            }
          },
          _count: {
            select: {
              replies: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: limit
      });

      return comments;
    } catch (error) {
      logger.error('Error getting recent comments:', error);
      throw error;
    }
  }

  /**
   * Search comments
   */
  async searchComments(
    query: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    comments: CommentWithDetails[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const offset = (page - 1) * limit;

      const where: Prisma.CommentWhereInput = {
        deletedAt: null,
        isPublic: true,
        content: {
          contains: query,
          mode: 'insensitive' as any
        }
      };

      const [comments, total] = await Promise.all([
        prisma.comment.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true
              }
            },
            review: {
              select: {
                id: true,
                book: {
                  select: {
                    id: true,
                    title: true,
                    author: true
                  }
                }
              }
            },
            parentComment: {
              select: {
                id: true,
                content: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    username: true
                  }
                }
              }
            },
            _count: {
              select: {
                replies: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset
        }),
        prisma.comment.count({ where })
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        comments,
        total,
        page,
        totalPages
      };
    } catch (error) {
      logger.error('Error searching comments:', error);
      throw error;
    }
  }

  /**
   * Get comment statistics
   */
  async getCommentStats(): Promise<{
    totalComments: number;
    totalReplies: number;
    averageRepliesPerComment: number;
    mostActiveUsers: Array<{
      userId: string;
      userName: string;
      commentCount: number;
    }>;
  }> {
    try {
      const [
        totalComments,
        totalReplies,
        topUsers
      ] = await Promise.all([
        prisma.comment.count({
          where: {
            deletedAt: null,
            parentCommentId: null
          }
        }),
        prisma.comment.count({
          where: {
            deletedAt: null,
            parentCommentId: { not: null }
          }
        }),
        prisma.comment.groupBy({
          by: ['userId'],
          where: {
            deletedAt: null
          },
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

      // Get user names for top users
      const topUsersWithNames = await Promise.all(
        topUsers.map(async (user) => {
          const userData = await prisma.user.findUnique({
            where: { id: user.userId },
            select: { name: true }
          });
          return {
            userId: user.userId,
            userName: userData?.name || 'Unknown User',
            commentCount: user._count.id
          };
        })
      );

      const averageRepliesPerComment = totalComments > 0 
        ? Math.round((totalReplies / totalComments) * 100) / 100 
        : 0;

      return {
        totalComments,
        totalReplies,
        averageRepliesPerComment,
        mostActiveUsers: topUsersWithNames
      };
    } catch (error) {
      logger.error('Error getting comment stats:', error);
      throw error;
    }
  }

  // Private helper methods

  private async clearReviewCache(reviewId: string): Promise<void> {
    try {
      await redisManager.del(`review:${reviewId}`);
      await redisManager.del(`review:comments:${reviewId}`);
    } catch (error) {
      logger.warn('Failed to clear review cache:', error);
    }
  }
}

export const commentService = new CommentService();
export default commentService;
