import request from 'supertest';
import app from '../index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Book Routes', () => {
  let authToken: string;

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up test data
    await prisma.review.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();

    // Create a test user and get token
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });

    authToken = response.body.data.token;
  });

  describe('GET /api/books', () => {
    beforeEach(async () => {
      // Create some test books
      await prisma.book.createMany({
        data: [
          {
            title: 'Test Book 1',
            author: 'Test Author 1',
            description: 'Test description 1',
            publishedYear: 2020,
            genres: ['Fiction', 'Mystery']
          },
          {
            title: 'Test Book 2',
            author: 'Test Author 2',
            description: 'Test description 2',
            publishedYear: 2021,
            genres: ['Non-Fiction', 'Science']
          }
        ]
      });
    });

    it('should return all books with pagination', async () => {
      const response = await request(app)
        .get('/api/books')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination).toHaveProperty('page');
      expect(response.body.pagination).toHaveProperty('total');
      expect(response.body.pagination.total).toBe(2);
    });

    it('should return books with pagination parameters', async () => {
      const response = await request(app)
        .get('/api/books?page=1&limit=1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(1);
    });
  });

  describe('GET /api/books/:id', () => {
    let bookId: string;

    beforeEach(async () => {
      const book = await prisma.book.create({
        data: {
          title: 'Test Book',
          author: 'Test Author',
          description: 'Test description',
          publishedYear: 2020,
          genres: ['Fiction']
        }
      });
      bookId = book.id;
    });

    it('should return book by ID', async () => {
      const response = await request(app)
        .get(`/api/books/${bookId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(bookId);
      expect(response.body.data.title).toBe('Test Book');
      expect(response.body.data.author).toBe('Test Author');
    });

    it('should return 404 for non-existent book', async () => {
      const response = await request(app)
        .get('/api/books/non-existent-id')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Book not found');
    });
  });

  describe('POST /api/books', () => {
    it('should create a new book with valid data', async () => {
      const bookData = {
        title: 'New Book',
        author: 'New Author',
        description: 'New book description',
        publishedYear: 2023,
        genres: ['Fiction', 'Adventure'],
        isbn: '1234567890',
        publisher: 'Test Publisher'
      };

      const response = await request(app)
        .post('/api/books')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(bookData.title);
      expect(response.body.data.author).toBe(bookData.author);
      expect(response.body.data.description).toBe(bookData.description);
    });

    it('should return error for missing required fields', async () => {
      const bookData = {
        title: 'New Book'
        // Missing author and description
      };

      const response = await request(app)
        .post('/api/books')
        .set('Authorization', `Bearer ${authToken}`)
        .send(bookData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Missing required fields');
    });

    it('should return error without authentication', async () => {
      const bookData = {
        title: 'New Book',
        author: 'New Author',
        description: 'New book description'
      };

      const response = await request(app)
        .post('/api/books')
        .send(bookData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access token required');
    });
  });

  describe('PUT /api/books/:id', () => {
    let bookId: string;

    beforeEach(async () => {
      const book = await prisma.book.create({
        data: {
          title: 'Test Book',
          author: 'Test Author',
          description: 'Test description',
          publishedYear: 2020,
          genres: ['Fiction']
        }
      });
      bookId = book.id;
    });

    it('should update book with valid data', async () => {
      const updateData = {
        title: 'Updated Book Title',
        description: 'Updated description'
      };

      const response = await request(app)
        .put(`/api/books/${bookId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(updateData.title);
      expect(response.body.data.description).toBe(updateData.description);
      expect(response.body.data.author).toBe('Test Author'); // Should remain unchanged
    });

    it('should return 404 for non-existent book', async () => {
      const updateData = {
        title: 'Updated Title'
      };

      const response = await request(app)
        .put('/api/books/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Book not found');
    });
  });

  describe('DELETE /api/books/:id', () => {
    let bookId: string;

    beforeEach(async () => {
      const book = await prisma.book.create({
        data: {
          title: 'Test Book',
          author: 'Test Author',
          description: 'Test description',
          publishedYear: 2020,
          genres: ['Fiction']
        }
      });
      bookId = book.id;
    });

    it('should soft delete book', async () => {
      const response = await request(app)
        .delete(`/api/books/${bookId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Book deleted successfully');

      // Verify book is soft deleted
      const deletedBook = await prisma.book.findUnique({
        where: { id: bookId }
      });
      expect(deletedBook?.deletedAt).toBeTruthy();
    });

    it('should return 404 for non-existent book', async () => {
      const response = await request(app)
        .delete('/api/books/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Book not found');
    });
  });

  describe('GET /api/books/search', () => {
    beforeEach(async () => {
      // Create test books
      await prisma.book.createMany({
        data: [
          {
            title: 'Mystery Book',
            author: 'Mystery Author',
            description: 'A mystery novel',
            publishedYear: 2020,
            genres: ['Mystery', 'Fiction']
          },
          {
            title: 'Science Book',
            author: 'Science Author',
            description: 'A science book',
            publishedYear: 2021,
            genres: ['Science', 'Non-Fiction']
          }
        ]
      });
    });

    it('should search books by query', async () => {
      const response = await request(app)
        .get('/api/books/search?q=mystery')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('Mystery Book');
    });

    it('should search books by genre', async () => {
      const response = await request(app)
        .get('/api/books/search?genre=Science')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('Science Book');
    });

    it('should search books by author', async () => {
      const response = await request(app)
        .get('/api/books/search?author=Mystery')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].author).toBe('Mystery Author');
    });

    it('should return empty results for no matches', async () => {
      const response = await request(app)
        .get('/api/books/search?q=nonexistent')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
    });
  });
});
