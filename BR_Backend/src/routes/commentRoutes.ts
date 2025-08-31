import { Router } from 'express';
import { commentService } from '../services';
import { verifyToken, requireOwnership } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

/**
 * @route POST /api/reviews/:reviewId/comments
 * @desc Create a new comment on a review
 * @access Private
 */
router.post('/reviews/:reviewId/comments',
  verifyToken,
  validate('comment', 'create'),
  asyncHandler(async (req, res) => {
    const { reviewId } = req.params;
    const userId = req.user?.id;
    const commentData = { ...req.body, reviewId, userId };
    
    const comment = await commentService.createComment(commentData);
    
    res.status(201).json({
      success: true,
      data: comment,
      message: 'Comment created successfully'
    });
  })
);

/**
 * @route POST /api/comments/:commentId/replies
 * @desc Create a reply to a comment
 * @access Private
 */
router.post('/:commentId/replies',
  verifyToken,
  validate('comment', 'create'),
  asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    const userId = req.user?.id;
    const replyData = { ...req.body, parentId: commentId, userId };
    
    const reply = await commentService.createComment(replyData);
    
    res.status(201).json({
      success: true,
      data: reply,
      message: 'Reply created successfully'
    });
  })
);

/**
 * @route GET /api/comments
 * @desc Get all comments with filtering and pagination
 * @access Public
 */
router.get('/',
  asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, reviewId, userId, parentId } = req.query;
    
    const filters = {
      reviewId: reviewId as string,
      userId: userId as string,
      parentId: parentId as string
    };
    
    const options = {
      page: parseInt(page as string),
      limit: parseInt(limit as string)
    };
    
    const result = await commentService.getComments(filters, options);
    
    res.json({
      success: true,
      data: result.comments,
      pagination: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      }
    });
  })
);

/**
 * @route GET /api/comments/:id
 * @desc Get comment by ID
 * @access Public
 */
router.get('/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    const comment = await commentService.getCommentById(id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }
    
    res.json({
      success: true,
      data: comment
    });
  })
);

/**
 * @route GET /api/reviews/:reviewId/comments
 * @desc Get all comments for a specific review
 * @access Public
 */
router.get('/reviews/:reviewId/comments',
  asyncHandler(async (req, res) => {
    const { reviewId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const result = await commentService.getReviewComments(
      reviewId,
      parseInt(page as string),
      parseInt(limit as string)
    );
    
    res.json({
      success: true,
      data: result.comments,
      pagination: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      }
    });
  })
);

/**
 * @route GET /api/users/:userId/comments
 * @desc Get all comments by a specific user
 * @access Public
 */
router.get('/users/:userId/comments',
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const result = await commentService.getUserComments(
      userId,
      parseInt(page as string),
      parseInt(limit as string)
    );
    
    res.json({
      success: true,
      data: result.comments,
      pagination: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      }
    });
  })
);

/**
 * @route GET /api/comments/:id/replies
 * @desc Get replies to a comment
 * @access Public
 */
router.get('/:id/replies',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { limit = 10 } = req.query;
    
    const replies = await commentService.getCommentReplies(
      id,
      parseInt(limit as string)
    );
    
    res.json({
      success: true,
      data: replies
    });
  })
);

/**
 * @route GET /api/comments/:id/thread
 * @desc Get comment thread (comment + replies)
 * @access Public
 */
router.get('/:id/thread',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    const thread = await commentService.getCommentThread(id);
    
    res.json({
      success: true,
      data: thread
    });
  })
);

/**
 * @route GET /api/comments/recent
 * @desc Get recent comments
 * @access Public
 */
router.get('/recent',
  asyncHandler(async (req, res) => {
    const { limit = 10 } = req.query;
    
    const comments = await commentService.getRecentComments(
      parseInt(limit as string)
    );
    
    res.json({
      success: true,
      data: comments
    });
  })
);

/**
 * @route GET /api/comments/search
 * @desc Search comments
 * @access Public
 */
router.get('/search',
  asyncHandler(async (req, res) => {
    const { q, page = 1, limit = 20 } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }
    
    const result = await commentService.searchComments(
      q as string,
      parseInt(page as string),
      parseInt(limit as string)
    );
    
    res.json({
      success: true,
      data: result.comments,
      pagination: {
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      }
    });
  })
);

/**
 * @route PUT /api/comments/:id
 * @desc Update comment
 * @access Private (Comment owner)
 */
router.put('/:id',
  verifyToken,
  requireOwnership('comment'),
  validate('comment', 'update'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user?.id;
    const updateData = req.body;
    
    const comment = await commentService.updateComment(id, userId, updateData);
    
    res.json({
      success: true,
      data: comment,
      message: 'Comment updated successfully'
    });
  })
);

/**
 * @route DELETE /api/comments/:id
 * @desc Delete comment
 * @access Private (Comment owner or Admin)
 */
router.delete('/:id',
  verifyToken,
  requireOwnership('comment'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user?.id;
    
    await commentService.deleteComment(id, userId);
    
    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  })
);

/**
 * @route GET /api/comments/stats
 * @desc Get comment statistics
 * @access Public
 */
router.get('/stats',
  asyncHandler(async (req, res) => {
    const stats = await commentService.getCommentStats();
    
    res.json({
      success: true,
      data: stats
    });
  })
);

export default router;
