import request from 'supertest';
import app from '../index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Review Routes', () => {
  let authToken: string;
  let userId: string;
  let bookId: string;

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
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });

    authToken = userResponse.body.data.token;
    userId = userResponse.body.data.user.id;

    // Create a test book
    const book = await prisma.book.create({
      data: {
        title: 'Test Book',
        author: 'Test Author',
        description: 'Test book description',
        publishedYear: 2020,
        genres: ['Fiction']
      }
    });
    bookId = book.id;
  });

  describe('GET /api/reviews', () => {
    beforeEach(async () => {
      // Create some test reviews
      await prisma.review.createMany({
        data: [
          {
            userId,
            bookId,
            rating: 4,
            text: 'Great book!',
            comment: 'Really enjoyed this one',
            isSpoiler: false
          },
          {
            userId,
            bookId,
            rating: 5,
            text: 'Excellent read',
            comment: 'Highly recommended',
            isSpoiler: false
          }
        ]
      });
    });

    it('should return all reviews with pagination', async () => {
      const response = await request(app)
        .get('/api/reviews')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination).toHaveProperty('page');
      expect(response.body.pagination).toHaveProperty('total');
      expect(response.body.pagination.total).toBe(2);
    });

    it('should return reviews with pagination parameters', async () => {
      const response = await request(app)
        .get('/api/reviews?page=1&limit=1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(1);
    });
  });

  describe('GET /api/reviews/book/:bookId', () => {
    beforeEach(async () => {
      // Create test reviews
      await prisma.review.createMany({
        data: [
          {
            userId,
            bookId,
            rating: 4,
            text: 'Great book!',
            comment: 'Really enjoyed this one',
            isSpoiler: false
          },
          {
            userId,
            bookId,
            rating: 5,
            text: 'Excellent read',
            comment: 'Highly recommended',
            isSpoiler: false
          }
        ]
      });
    });

    it('should return reviews for a specific book', async () => {
      const response = await request(app)
        .get(`/api/reviews/book/${bookId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0]).toHaveProperty('rating');
      expect(response.body.data[0]).toHaveProperty('text');
      expect(response.body.data[0]).toHaveProperty('user');
    });

    it('should return empty array for book with no reviews', async () => {
      const newBook = await prisma.book.create({
        data: {
          title: 'No Reviews Book',
          author: 'No Reviews Author',
          description: 'A book with no reviews',
          publishedYear: 2023,
          genres: ['Fiction']
        }
      });

      const response = await request(app)
        .get(`/api/reviews/book/${newBook.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
    });
  });

  describe('GET /api/reviews/user/:userId', () => {
    beforeEach(async () => {
      // Create test reviews
      await prisma.review.createMany({
        data: [
          {
            userId,
            bookId,
            rating: 4,
            text: 'Great book!',
            comment: 'Really enjoyed this one',
            isSpoiler: false
          }
        ]
      });
    });

    it('should return reviews by a specific user', async () => {
      const response = await request(app)
        .get(`/api/reviews/user/${userId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toHaveProperty('rating');
      expect(response.body.data[0]).toHaveProperty('book');
      expect(response.body.data[0].book.title).toBe('Test Book');
    });
  });

  describe('GET /api/reviews/:id', () => {
    let reviewId: string;

    beforeEach(async () => {
      const review = await prisma.review.create({
        data: {
          userId,
          bookId,
          rating: 4,
          text: 'Great book!',
          comment: 'Really enjoyed this one',
          isSpoiler: false
        }
      });
      reviewId = review.id;
    });

    it('should return review by ID', async () => {
      const response = await request(app)
        .get(`/api/reviews/${reviewId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(reviewId);
      expect(response.body.data.rating).toBe(4);
      expect(response.body.data.text).toBe('Great book!');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('book');
    });

    it('should return 404 for non-existent review', async () => {
      const response = await request(app)
        .get('/api/reviews/non-existent-id')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Review not found');
    });
  });

  describe('POST /api/reviews', () => {
    it('should create a new review with valid data', async () => {
      const reviewData = {
        bookId,
        rating: 5,
        text: 'Amazing book!',
        comment: 'One of my favorites',
        isSpoiler: false
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${authToken}`)
        .send(reviewData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.rating).toBe(reviewData.rating);
      expect(response.body.data.text).toBe(reviewData.text);
      expect(response.body.data.comment).toBe(reviewData.comment);
      expect(response.body.data.isSpoiler).toBe(reviewData.isSpoiler);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('book');
    });

    it('should return error for missing required fields', async () => {
      const reviewData = {
        bookId,
        rating: 5
        // Missing text
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${authToken}`)
        .send(reviewData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Missing required fields');
    });

    it('should return error for invalid rating', async () => {
      const reviewData = {
        bookId,
        rating: 6, // Invalid rating > 5
        text: 'Great book!'
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${authToken}`)
        .send(reviewData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid rating');
    });

    it('should return error for non-existent book', async () => {
      const reviewData = {
        bookId: 'non-existent-book-id',
        rating: 5,
        text: 'Great book!'
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${authToken}`)
        .send(reviewData)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Book not found');
    });

    it('should return error for duplicate review', async () => {
      const reviewData = {
        bookId,
        rating: 5,
        text: 'Great book!'
      };

      // Create first review
      await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${authToken}`)
        .send(reviewData);

      // Try to create duplicate review
      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${authToken}`)
        .send(reviewData)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Review already exists');
    });

    it('should return error without authentication', async () => {
      const reviewData = {
        bookId,
        rating: 5,
        text: 'Great book!'
      };

      const response = await request(app)
        .post('/api/reviews')
        .send(reviewData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access token required');
    });
  });

  describe('PUT /api/reviews/:id', () => {
    let reviewId: string;

    beforeEach(async () => {
      const review = await prisma.review.create({
        data: {
          userId,
          bookId,
          rating: 4,
          text: 'Great book!',
          comment: 'Really enjoyed this one',
          isSpoiler: false
        }
      });
      reviewId = review.id;
    });

    it('should update review with valid data', async () => {
      const updateData = {
        rating: 5,
        text: 'Updated review text',
        comment: 'Updated comment'
      };

      const response = await request(app)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.rating).toBe(updateData.rating);
      expect(response.body.data.text).toBe(updateData.text);
      expect(response.body.data.comment).toBe(updateData.comment);
      expect(response.body.data.isEdited).toBe(true);
      expect(response.body.data.editedAt).toBeTruthy();
    });

    it('should return error for invalid rating', async () => {
      const updateData = {
        rating: 6 // Invalid rating
      };

      const response = await request(app)
        .put(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid rating');
    });

    it('should return 404 for non-existent review', async () => {
      const updateData = {
        rating: 5
      };

      const response = await request(app)
        .put('/api/reviews/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Review not found');
    });

    it('should return 404 for review not owned by user', async () => {
      // Create another user and review
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'other@example.com',
          password: 'password123',
          name: 'Other User'
        });

      const otherUserId = otherUserResponse.body.data.user.id;

      const otherReview = await prisma.review.create({
        data: {
          userId: otherUserId,
          bookId,
          rating: 3,
          text: 'Other user review',
          isSpoiler: false
        }
      });

      const updateData = {
        rating: 5
      };

      const response = await request(app)
        .put(`/api/reviews/${otherReview.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Review not found');
    });
  });

  describe('DELETE /api/reviews/:id', () => {
    let reviewId: string;

    beforeEach(async () => {
      const review = await prisma.review.create({
        data: {
          userId,
          bookId,
          rating: 4,
          text: 'Great book!',
          comment: 'Really enjoyed this one',
          isSpoiler: false
        }
      });
      reviewId = review.id;
    });

    it('should soft delete review', async () => {
      const response = await request(app)
        .delete(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Review deleted successfully');

      // Verify review is soft deleted
      const deletedReview = await prisma.review.findUnique({
        where: { id: reviewId }
      });
      expect(deletedReview?.deletedAt).toBeTruthy();
    });

    it('should return 404 for non-existent review', async () => {
      const response = await request(app)
        .delete('/api/reviews/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Review not found');
    });

    it('should return 404 for review not owned by user', async () => {
      // Create another user and review
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'other@example.com',
          password: 'password123',
          name: 'Other User'
        });

      const otherUserId = otherUserResponse.body.data.user.id;

      const otherReview = await prisma.review.create({
        data: {
          userId: otherUserId,
          bookId,
          rating: 3,
          text: 'Other user review',
          isSpoiler: false
        }
      });

      const response = await request(app)
        .delete(`/api/reviews/${otherReview.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Review not found');
    });
  });
});
