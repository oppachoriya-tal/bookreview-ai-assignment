import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Search books
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q, genre, author, publisher } = req.query;
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    // Build search conditions
    const where: any = {
      deletedAt: null
    };

    if (q) {
      where.OR = [
        { title: { contains: q as string, mode: 'insensitive' } },
        { author: { contains: q as string, mode: 'insensitive' } },
        { description: { contains: q as string, mode: 'insensitive' } }
      ];
    }

    if (genre) {
      where.genres = { has: genre as string };
    }

    if (author) {
      where.author = { contains: author as string, mode: 'insensitive' };
    }

    if (publisher) {
      where.publisher = { contains: publisher as string, mode: 'insensitive' };
    }

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          author: true,
          description: true,
          publishedYear: true,
          isbn: true,
          isbn13: true,
          publisher: true,
          genres: true,
          coverImageUrl: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              reviews: true,
              favorites: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.book.count({ where })
    ]);

    res.json({
      success: true,
      data: books,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Search books error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search books',
      message: 'Failed to search books'
    });
  }
});

// Get all books with pagination
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          author: true,
          description: true,
          publishedYear: true,
          isbn: true,
          isbn13: true,
          publisher: true,
          genres: true,
          coverImageUrl: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              reviews: true,
              favorites: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.book.count()
    ]);

    res.json({
      success: true,
      data: books,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get books error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch books',
      message: 'Failed to retrieve books'
    });
  }
});

// Get book by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Missing book ID',
        message: 'Book ID is required'
      });
    }

    const book = await prisma.book.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        author: true,
        description: true,
        publishedYear: true,
        isbn: true,
        isbn13: true,
        publisher: true,
        genres: true,
        coverImageUrl: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            reviews: true,
            favorites: true
          }
        }
      }
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        error: 'Book not found',
        message: 'Book with the specified ID not found'
      });
    }

    return res.json({
      success: true,
      data: book
    });
  } catch (error) {
    console.error('Get book error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch book',
      message: 'Failed to retrieve book'
    });
  }
});

// Create new book (requires authentication)
router.post('/', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { title, author, description, publishedYear, isbn, isbn13, publisher, genres, coverImageUrl } = req.body;

    // Validate required fields
    if (!title || !author || !description) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Title, author, and description are required'
      });
    }

    const book = await prisma.book.create({
      data: {
        title,
        author,
        description,
        publishedYear: publishedYear ? parseInt(publishedYear) : null,
        isbn: isbn || null,
        isbn13: isbn13 || null,
        publisher: publisher || null,
        genres: genres || [],
        genre: genres && genres.length > 0 ? genres[0] : null, // Set first genre as primary
        coverImageUrl: coverImageUrl || null
      },
      select: {
        id: true,
        title: true,
        author: true,
        description: true,
        publishedYear: true,
        isbn: true,
        isbn13: true,
        publisher: true,
        genres: true,
        coverImageUrl: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Book created successfully',
      data: book
    });
  } catch (error) {
    console.error('Create book error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create book',
      message: 'Failed to create book'
    });
  }
});

// Update book (requires authentication)
router.put('/:id', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, author, description, publishedYear, isbn, isbn13, publisher, genres, coverImageUrl } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Missing book ID',
        message: 'Book ID is required'
      });
    }

    // Check if book exists
    const existingBook = await prisma.book.findUnique({
      where: { id }
    });

    if (!existingBook) {
      return res.status(404).json({
        success: false,
        error: 'Book not found',
        message: 'Book with the specified ID not found'
      });
    }

    const updatedBook = await prisma.book.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(author !== undefined && { author }),
        ...(description !== undefined && { description }),
        ...(publishedYear !== undefined && { publishedYear: parseInt(publishedYear) }),
        ...(isbn !== undefined && { isbn }),
        ...(isbn13 !== undefined && { isbn13 }),
        ...(publisher !== undefined && { publisher }),
        ...(genres !== undefined && { genres }),
        ...(genres !== undefined && genres.length > 0 && { genre: genres[0] }), // Set first genre as primary
        ...(coverImageUrl !== undefined && { coverImageUrl })
      },
      select: {
        id: true,
        title: true,
        author: true,
        description: true,
        publishedYear: true,
        isbn: true,
        isbn13: true,
        publisher: true,
        genres: true,
        coverImageUrl: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return res.json({
      success: true,
      message: 'Book updated successfully',
      data: updatedBook
    });
  } catch (error) {
    console.error('Update book error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update book',
      message: 'Failed to update book'
    });
  }
});

// Delete book (requires authentication)
router.delete('/:id', authenticateToken, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Missing book ID',
        message: 'Book ID is required'
      });
    }

    // Check if book exists
    const existingBook = await prisma.book.findUnique({
      where: { id }
    });

    if (!existingBook) {
      return res.status(404).json({
        success: false,
        error: 'Book not found',
        message: 'Book with the specified ID not found'
      });
    }

    // Soft delete by setting deletedAt
    await prisma.book.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return res.json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    console.error('Delete book error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete book',
      message: 'Failed to delete book'
    });
  }
});

export default router;
