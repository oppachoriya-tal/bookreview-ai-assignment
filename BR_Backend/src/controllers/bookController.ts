import { Request, Response, NextFunction } from 'express';
import { bookService } from '../services';
import { logger } from '../config/logger';
import { asyncHandler } from '../middleware/errorHandler';
import { validate } from '../middleware/validation';
import { verifyToken, requireRole, optionalAuth } from '../middleware/auth';

export class BookController {
  /**
   * @route POST /api/books
   * @desc Create a new book
   * @access Private (Admin/Moderator)
   */
  createBook = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { title, author, description, genres, isbn, publishedDate, language, format, price, coverImage, tags } = req.body;

    logger.info(`Book creation attempt: ${title} by ${author}`);

    const book = await bookService.createBook({
      title,
      author,
      description,
      genres,
      isbn,
      publishedDate: publishedDate ? new Date(publishedDate) : undefined,
      language,
      format,
      price: price ? parseFloat(price) : undefined,
      coverImage,
      tags
    });

    logger.info(`Book created successfully: ${book.id}`);

    res.status(201).json({
      success: true,
      message: 'Book created successfully',
      data: {
        book: {
          id: book.id,
          title: book.title,
          author: book.author,
          description: book.description,
          genres: book.genres,
          isbn: book.isbn,
          publishedDate: book.publishedDate,
          language: book.language,
          format: book.format,
          price: book.price,
          coverImage: book.coverImage,
          tags: book.tags,
          createdAt: book.createdAt
        }
      }
    });
  });

  /**
   * @route GET /api/books/:id
   * @desc Get book by ID
   * @access Public
   */
  getBookById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    logger.debug(`Getting book: ${id}`);

    const book = await bookService.getBookById(id);

    if (!book) {
      res.status(404).json({
        success: false,
        message: 'Book not found'
      });
      return;
    }

    // Track book view if user is authenticated
    if (userId) {
      // This would typically track the book view
      logger.debug(`Book view tracked for user: ${userId}`);
    }

    res.status(200).json({
      success: true,
      message: 'Book retrieved successfully',
      data: {
        book: {
          id: book.id,
          title: book.title,
          author: book.author,
          description: book.description,
          genres: book.genres,
          isbn: book.isbn,
          publishedDate: book.publishedDate,
          language: book.language,
          format: book.format,
          price: book.price,
          coverImage: book.coverImage,
          tags: book.tags,
          createdAt: book.createdAt,
          updatedAt: book.updatedAt
        }
      }
    });
  });

  /**
   * @route GET /api/books
   * @desc Get all books with filtering and pagination
   * @access Public
   */
  getAllBooks = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { 
      page = 1, 
      limit = 20, 
      genre, 
      author, 
      search, 
      sortBy = 'createdAt', 
      sortOrder = 'desc',
      minRating,
      maxPrice,
      language,
      format
    } = req.query;

    logger.debug('Getting books with filters');

    const result = await bookService.getAllBooks(Number(page), Number(limit));

    // Apply additional filters
    let filteredBooks = result.books;

    if (genre) {
      filteredBooks = filteredBooks.filter(book => 
        book.genres.includes(String(genre))
      );
    }

    if (author) {
      filteredBooks = filteredBooks.filter(book => 
        book.author.toLowerCase().includes(String(author).toLowerCase())
      );
    }

    if (search) {
      filteredBooks = filteredBooks.filter(book => 
        book.title.toLowerCase().includes(String(search).toLowerCase()) ||
        book.author.toLowerCase().includes(String(search).toLowerCase()) ||
        book.description?.toLowerCase().includes(String(search).toLowerCase())
      );
    }

    if (minRating) {
      // This would typically filter by rating
      // For now, just log the filter
      logger.debug(`Filtering by minimum rating: ${minRating}`);
    }

    if (maxPrice) {
      filteredBooks = filteredBooks.filter(book => 
        book.price && book.price <= Number(maxPrice)
      );
    }

    if (language) {
      filteredBooks = filteredBooks.filter(book => 
        book.language === language
      );
    }

    if (format) {
      filteredBooks = filteredBooks.filter(book => 
        book.format === format
      );
    }

    // Sort books
    if (sortBy === 'title') {
      filteredBooks.sort((a, b) => 
        sortOrder === 'asc' 
          ? a.title.localeCompare(b.title)
          : b.title.localeCompare(a.title)
      );
    } else if (sortBy === 'author') {
      filteredBooks.sort((a, b) => 
        sortOrder === 'asc' 
          ? a.author.localeCompare(b.author)
          : b.author.localeCompare(a.author)
      );
    } else if (sortBy === 'publishedDate') {
      filteredBooks.sort((a, b) => {
        const dateA = a.publishedDate ? new Date(a.publishedDate).getTime() : 0;
        const dateB = b.publishedDate ? new Date(b.publishedDate).getTime() : 0;
        return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
      });
    } else if (sortBy === 'price') {
      filteredBooks.sort((a, b) => {
        const priceA = a.price || 0;
        const priceB = b.price || 0;
        return sortOrder === 'asc' ? priceA - priceB : priceB - priceA;
      });
    }

    res.status(200).json({
      success: true,
      message: 'Books retrieved successfully',
      data: {
        books: filteredBooks.map(book => ({
          id: book.id,
          title: book.title,
          author: book.author,
          description: book.description,
          genres: book.genres,
          isbn: book.isbn,
          publishedDate: book.publishedDate,
          language: book.language,
          format: book.format,
          price: book.price,
          coverImage: book.coverImage,
          tags: book.tags,
          createdAt: book.createdAt
        })),
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: filteredBooks.length,
          totalPages: Math.ceil(filteredBooks.length / Number(limit))
        },
        filters: {
          genre,
          author,
          search,
          minRating,
          maxPrice,
          language,
          format
        },
        sorting: {
          sortBy,
          sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/books/search
   * @desc Search books
   * @access Public
   */
  searchBooks = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { 
      query, 
      page = 1, 
      limit = 20, 
      genre, 
      author, 
      minRating, 
      maxPrice 
    } = req.query;

    if (!query) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    logger.debug(`Searching books with query: ${query}`);

    const result = await bookService.searchBooks(String(query), Number(page), Number(limit));

    // Apply additional filters
    let filteredBooks = result.books;

    if (genre) {
      filteredBooks = filteredBooks.filter(book => 
        book.genres.includes(String(genre))
      );
    }

    if (author) {
      filteredBooks = filteredBooks.filter(book => 
        book.author.toLowerCase().includes(String(author).toLowerCase())
      );
    }

    if (minRating) {
      // This would typically filter by rating
      logger.debug(`Filtering by minimum rating: ${minRating}`);
    }

    if (maxPrice) {
      filteredBooks = filteredBooks.filter(book => 
        book.price && book.price <= Number(maxPrice)
      );
    }

    res.status(200).json({
      success: true,
      message: 'Books search completed successfully',
      data: {
        books: filteredBooks.map(book => ({
          id: book.id,
          title: book.title,
          author: book.author,
          description: book.description,
          genres: book.genres,
          isbn: book.isbn,
          publishedDate: book.publishedDate,
          language: book.language,
          format: book.format,
          price: book.price,
          coverImage: book.coverImage,
          tags: book.tags,
          createdAt: book.createdAt
        })),
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: filteredBooks.length,
          totalPages: Math.ceil(filteredBooks.length / Number(limit))
        },
        searchQuery: query,
        filters: {
          genre,
          author,
          minRating,
          maxPrice
        }
      }
    });
  });

  /**
   * @route GET /api/books/genre/:genre
   * @desc Get books by genre
   * @access Public
   */
  getBooksByGenre = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { genre } = req.params;
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    logger.debug(`Getting books by genre: ${genre}`);

    const result = await bookService.getBooksByGenre(genre, Number(page), Number(limit));

    res.status(200).json({
      success: true,
      message: `Books in genre '${genre}' retrieved successfully`,
      data: {
        books: result.books.map(book => ({
          id: book.id,
          title: book.title,
          author: book.author,
          description: book.description,
          genres: book.genres,
          isbn: book.isbn,
          publishedDate: book.publishedDate,
          language: book.language,
          format: book.format,
          price: book.price,
          coverImage: book.coverImage,
          tags: book.tags,
          createdAt: book.createdAt
        })),
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: result.total,
          totalPages: Math.ceil(result.total / Number(limit))
        },
        genre,
        sorting: {
          sortBy,
          sortOrder
        }
      }
    });
  });

  /**
   * @route GET /api/books/author/:author
   * @desc Get books by author
   * @access Public
   */
  getBooksByAuthor = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { author } = req.params;
    const { page = 1, limit = 20, sortBy = 'publishedDate', sortOrder = 'desc' } = req.query;

    logger.debug(`Getting books by author: ${author}`);

    // This would typically use a bookService method to get books by author
    // For now, return a placeholder response
    res.status(200).json({
      success: true,
      message: `Books by author '${author}' retrieved successfully`,
      data: {
        books: [],
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: 0,
          totalPages: 0
        },
        author,
        sorting: {
          sortBy,
          sortOrder
        }
      }
    });
  });

  /**
   * @route PUT /api/books/:id
   * @desc Update book
   * @access Private (Admin/Moderator)
   */
  updateBook = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const updateData = req.body;

    logger.info(`Book update attempt: ${id}`);

    const updatedBook = await bookService.updateBook(id, updateData);

    logger.info(`Book updated successfully: ${id}`);

    res.status(200).json({
      success: true,
      message: 'Book updated successfully',
      data: {
        book: {
          id: updatedBook.id,
          title: updatedBook.title,
          author: updatedBook.author,
          description: updatedBook.description,
          genres: updatedBook.genres,
          isbn: updatedBook.isbn,
          publishedDate: updatedBook.publishedDate,
          language: updatedBook.language,
          format: updatedBook.format,
          price: updatedBook.price,
          coverImage: updatedBook.coverImage,
          tags: updatedBook.tags,
          updatedAt: updatedBook.updatedAt
        }
      }
    });
  });

  /**
   * @route DELETE /api/books/:id
   * @desc Delete book (soft delete)
   * @access Private (Admin/Moderator)
   */
  deleteBook = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    logger.warn(`Book deletion attempt: ${id}`);

    await bookService.softDeleteBook(id);

    logger.warn(`Book deleted successfully: ${id}`);

    res.status(200).json({
      success: true,
      message: 'Book deleted successfully'
    });
  });

  /**
   * @route GET /api/books/top-rated
   * @desc Get top rated books
   * @access Public
   */
  getTopRatedBooks = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { limit = 10 } = req.query;

    logger.debug('Getting top rated books');

    const books = await bookService.getTopRatedBooks(Number(limit));

    res.status(200).json({
      success: true,
      message: 'Top rated books retrieved successfully',
      data: {
        books: books.map(book => ({
          id: book.id,
          title: book.title,
          author: book.author,
          description: book.description,
          genres: book.genres,
          coverImage: book.coverImage,
          averageRating: book.averageRating,
          reviewCount: book.reviewCount,
          favoriteCount: book.favoriteCount
        })),
        limit: Number(limit)
      }
    });
  });

  /**
   * @route GET /api/books/recent
   * @desc Get recently added books
   * @access Public
   */
  getRecentBooks = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { limit = 10 } = req.query;

    logger.debug('Getting recent books');

    const books = await bookService.getRecentBooks(Number(limit));

    res.status(200).json({
      success: true,
      message: 'Recent books retrieved successfully',
      data: {
        books: books.map(book => ({
          id: book.id,
          title: book.title,
          author: book.author,
          description: book.description,
          genres: book.genres,
          coverImage: book.coverImage,
          createdAt: book.createdAt
        })),
        limit: Number(limit)
      }
    });
  });

  /**
   * @route GET /api/books/:id/stats
   * @desc Get book statistics
   * @access Public
   */
  getBookStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    logger.debug(`Getting book statistics: ${id}`);

    const stats = await bookService.getBookStats(id);

    res.status(200).json({
      success: true,
      message: 'Book statistics retrieved successfully',
      data: {
        bookId: id,
        stats: {
          averageRating: stats.averageRating,
          reviewCount: stats.reviewCount,
          favoriteCount: stats.favoriteCount
        }
      }
    });
  });

  /**
   * @route GET /api/books/genres
   * @desc Get all available genres
   * @access Public
   */
  getGenres = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    logger.debug('Getting all genres');

    // This would typically get genres from the database
    // For now, return a static list
    const genres = [
      'Fiction', 'Non-Fiction', 'Science Fiction', 'Fantasy', 'Mystery',
      'Romance', 'Thriller', 'Horror', 'Biography', 'History',
      'Science', 'Technology', 'Philosophy', 'Religion', 'Self-Help',
      'Business', 'Economics', 'Politics', 'Travel', 'Cooking'
    ];

    res.status(200).json({
      success: true,
      message: 'Genres retrieved successfully',
      data: {
        genres,
        count: genres.length
      }
    });
  });

  /**
   * @route GET /api/books/languages
   * @desc Get all available languages
   * @access Public
   */
  getLanguages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    logger.debug('Getting all languages');

    // This would typically get languages from the database
    // For now, return a static list
    const languages = [
      'English', 'Spanish', 'French', 'German', 'Italian',
      'Portuguese', 'Russian', 'Chinese', 'Japanese', 'Korean',
      'Arabic', 'Hindi', 'Bengali', 'Turkish', 'Dutch'
    ];

    res.status(200).json({
      success: true,
      message: 'Languages retrieved successfully',
      data: {
        languages,
        count: languages.length
      }
    });
  });

  /**
   * @route GET /api/books/formats
   * @desc Get all available formats
   * @access Public
   */
  getFormats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    logger.debug('Getting all formats');

    // This would typically get formats from the database
    // For now, return a static list
    const formats = [
      'Hardcover', 'Paperback', 'E-Book', 'Audiobook', 'PDF',
      'Kindle', 'Nook', 'iBooks', 'MP3', 'CD'
    ];

    res.status(200).json({
      success: true,
      message: 'Formats retrieved successfully',
      data: {
        formats,
        count: formats.length
      }
    });
  });
}

export const bookController = new BookController();
export default bookController;
