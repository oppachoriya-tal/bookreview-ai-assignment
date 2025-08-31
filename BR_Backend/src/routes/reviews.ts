import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get all reviews with pagination
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        skip,
        take: limit,
        where: { deletedAt: null },
        select: {
          id: true,
          rating: true,
          text: true,
          comment: true,
          isSpoiler: true,
          isVerified: true,
          helpfulVotes: true,
          totalVotes: true,
          createdAt: true,
          updatedAt: true,
          user: {
            select: {
              id: true,
              name: true,
              username: true
            }
          },
          book: {
            select: {
              id: true,
              title: true,
              author: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.review.count({ where: { deletedAt: null } })
    ]);

    return res.json({
      success: true,
      data: reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews',
      message: 'Failed to retrieve reviews'
    });
  }
});

// Get reviews for a specific book
router.get('/book/:bookId', async (req: Request, res: Response) => {
  try {
    const { bookId } = req.params;
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    if (!bookId) {
      return res.status(400).json({
        success: false,
        error: 'Missing book ID',
        message: 'Book ID is required'
      });
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { 
          bookId,
          deletedAt: null
        },
        skip,
        take: limit,
        select: {
          id: true,
          rating: true,
          text: true,
          comment: true,
          isSpoiler: true,
          isVerified: true,
          helpfulVotes: true,
          totalVotes: true,
          createdAt: true,
          updatedAt: true,
          user: {
            select: {
              id: true,
              name: true,
              username: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.review.count({ 
        where: { 
          bookId,
          deletedAt: null
        }
      })
    ]);

    return res.json({
      success: true,
      data: reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get book reviews error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch book reviews',
      message: 'Failed to retrieve book reviews'
    });
  }
});

// Get reviews by a specific user
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing user ID',
        message: 'User ID is required'
      });
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { 
          userId,
          deletedAt: null
        },
        skip,
        take: limit,
        select: {
          id: true,
          rating: true,
          text: true,
          comment: true,
          isSpoiler: true,
          isVerified: true,
          helpfulVotes: true,
          totalVotes: true,
          createdAt: true,
          updatedAt: true,
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              coverImageUrl: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.review.count({ 
        where: { 
          userId,
          deletedAt: null
        }
      })
    ]);

    return res.json({
      success: true,
      data: reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user reviews',
      message: 'Failed to retrieve user reviews'
    });
  }
});

// Get review by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Missing review ID',
        message: 'Review ID is required'
      });
    }

    const review = await prisma.review.findUnique({
      where: { id },
      select: {
        id: true,
        rating: true,
        text: true,
        comment: true,
        isSpoiler: true,
        isVerified: true,
        helpfulVotes: true,
        totalVotes: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            username: true
          }
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        }
      }
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        error: 'Review not found',
        message: 'Review with the specified ID not found'
      });
    }

    return res.json({
      success: true,
      data: review
    });
  } catch (error) {
    console.error('Get review error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch review',
      message: 'Failed to retrieve review'
    });
  }
});

// Create new review (requires authentication)
router.post('/', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { bookId, rating, text, comment, isSpoiler } = req.body;
    const userId = req.user!.userId;

    // Validate required fields
    if (!bookId || !rating || !text) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Book ID, rating, and text are required'
      });
    }

    // Check if rating is valid
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Invalid rating',
        message: 'Rating must be between 1 and 5'
      });
    }

    // Check if book exists
    const book = await prisma.book.findUnique({
      where: { id: bookId }
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        error: 'Book not found',
        message: 'Book with the specified ID not found'
      });
    }

    // Check if user already reviewed this book
    const existingReview = await prisma.review.findFirst({
      where: {
        userId,
        bookId,
        deletedAt: null
      }
    });

    if (existingReview) {
      return res.status(409).json({
        success: false,
        error: 'Review already exists',
        message: 'You have already reviewed this book'
      });
    }

    const review = await prisma.review.create({
      data: {
        userId,
        bookId,
        rating,
        text,
        comment: comment || null,
        isSpoiler: isSpoiler || false,
        isVerified: false,
        helpfulVotes: 0,
        totalVotes: 0,
        isEdited: false
      },
      select: {
        id: true,
        rating: true,
        text: true,
        comment: true,
        isSpoiler: true,
        isVerified: true,
        helpfulVotes: true,
        totalVotes: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            username: true
          }
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (error) {
    console.error('Create review error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create review',
      message: 'Failed to create review'
    });
  }
});

// Update review (requires authentication and ownership)
router.put('/:id', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rating, text, comment, isSpoiler } = req.body;
    const userId = req.user!.userId;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Missing review ID',
        message: 'Review ID is required'
      });
    }

    // Check if review exists and belongs to user
    const existingReview = await prisma.review.findFirst({
      where: {
        id,
        userId,
        deletedAt: null
      }
    });

    if (!existingReview) {
      return res.status(404).json({
        success: false,
        error: 'Review not found',
        message: 'Review not found or you do not have permission to edit it'
      });
    }

    // Validate rating if provided
    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid rating',
        message: 'Rating must be between 1 and 5'
      });
    }

    const updatedReview = await prisma.review.update({
      where: { id },
      data: {
        rating: rating || undefined,
        text: text || undefined,
        comment: comment !== undefined ? comment : undefined,
        isSpoiler: isSpoiler !== undefined ? isSpoiler : undefined,
        isEdited: true,
        editedAt: new Date()
      },
      select: {
        id: true,
        rating: true,
        text: true,
        comment: true,
        isSpoiler: true,
        isVerified: true,
        helpfulVotes: true,
        totalVotes: true,
        isEdited: true,
        editedAt: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            username: true
          }
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        }
      }
    });

    return res.json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview
    });
  } catch (error) {
    console.error('Update review error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update review',
      message: 'Failed to update review'
    });
  }
});

// Delete review (requires authentication and ownership)
router.delete('/:id', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Missing review ID',
        message: 'Review ID is required'
      });
    }

    // Check if review exists and belongs to user
    const existingReview = await prisma.review.findFirst({
      where: {
        id,
        userId,
        deletedAt: null
      }
    });

    if (!existingReview) {
      return res.status(404).json({
        success: false,
        error: 'Review not found',
        message: 'Review not found or you do not have permission to delete it'
      });
    }

    // Soft delete by setting deletedAt
    await prisma.review.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Delete review error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete review',
      message: 'Failed to delete review'
    });
  }
});

export default router;
