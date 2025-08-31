import { Router } from 'express';
import { bookController } from '../controllers';
import { verifyToken, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

/**
 * @route POST /api/books
 * @desc Create a new book
 * @access Private (Admin/Moderator)
 */
router.post('/', 
  verifyToken,
  requireRole(['ADMIN', 'MODERATOR']),
  validate('book', 'create'),
  bookController.createBook
);

/**
 * @route GET /api/books
 * @desc Get all books with filtering and pagination
 * @access Public
 */
router.get('/', 
  bookController.getAllBooks
);

/**
 * @route GET /api/books/search
 * @desc Search books
 * @access Public
 */
router.get('/search', 
  bookController.searchBooks
);

/**
 * @route GET /api/books/top-rated
 * @desc Get top rated books
 * @access Public
 */
router.get('/top-rated', 
  bookController.getTopRatedBooks
);

/**
 * @route GET /api/books/recent
 * @desc Get recently added books
 * @access Public
 */
router.get('/recent', 
  bookController.getRecentBooks
);

/**
 * @route GET /api/books/genres
 * @desc Get all available genres
 * @access Public
 */
router.get('/genres', 
  bookController.getGenres
);

/**
 * @route GET /api/books/languages
 * @desc Get all available languages
 * @access Public
 */
router.get('/languages', 
  bookController.getLanguages
);

/**
 * @route GET /api/books/formats
 * @desc Get all available formats
 * @access Public
 */
router.get('/formats', 
  bookController.getFormats
);

/**
 * @route GET /api/books/genre/:genre
 * @desc Get books by genre
 * @access Public
 */
router.get('/genre/:genre', 
  bookController.getBooksByGenre
);

/**
 * @route GET /api/books/author/:author
 * @desc Get books by author
 * @access Public
 */
router.get('/author/:author', 
  bookController.getBooksByAuthor
);

/**
 * @route GET /api/books/:id
 * @desc Get book by ID
 * @access Public
 */
router.get('/:id', 
  bookController.getBookById
);

/**
 * @route GET /api/books/:id/stats
 * @desc Get book statistics
 * @access Public
 */
router.get('/:id/stats', 
  bookController.getBookStats
);

/**
 * @route PUT /api/books/:id
 * @desc Update book
 * @access Private (Admin/Moderator)
 */
router.put('/:id', 
  verifyToken,
  requireRole(['ADMIN', 'MODERATOR']),
  validate('book', 'update'),
  bookController.updateBook
);

/**
 * @route DELETE /api/books/:id
 * @desc Delete book (soft delete)
 * @access Private (Admin/Moderator)
 */
router.delete('/:id', 
  verifyToken,
  requireRole(['ADMIN', 'MODERATOR']),
  bookController.deleteBook
);

export default router;
