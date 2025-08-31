import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import UserService from '../userService';
import { ApiError } from '@/middleware/errorHandler';

// Mock Prisma client
jest.mock('@prisma/client');

describe('UserService', () => {
  let userService: UserService;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Create mock Prisma client
    mockPrisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      review: {
        findMany: jest.fn(),
      },
    } as any;

    // Mock the PrismaClient constructor
    (PrismaClient as jest.MockedClass<typeof PrismaClient>).mockImplementation(() => mockPrisma);
    
    userService = new UserService();
  });

  describe('createUser', () => {
    const testUserData = {
      email: 'test@example.com',
      password: 'TestPass123',
      name: 'Test User',
    };

    it('should create a new user successfully', async () => {
      // Mock bcrypt.hash
      const mockHash = 'hashedPassword123';
      jest.spyOn(bcrypt, 'hash').mockResolvedValue(mockHash as never);

      // Mock Prisma responses
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 'user123',
        email: testUserData.email,
        name: testUserData.name,
        password: mockHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await userService.createUser(testUserData);

      expect(result.user).toBeDefined();
      expect(result.tokens).toBeDefined();
      expect(result.user.email).toBe(testUserData.email);
      expect(result.user.name).toBe(testUserData.name);
      expect(bcrypt.hash).toHaveBeenCalledWith(testUserData.password, 12);
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          email: testUserData.email,
          password: mockHash,
          name: testUserData.name,
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('should throw error if user already exists', async () => {
      // Mock existing user
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'existing123',
        email: testUserData.email,
        name: 'Existing User',
        password: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(userService.createUser(testUserData)).rejects.toThrow(ApiError);
      await expect(userService.createUser(testUserData)).rejects.toThrow('User with this email already exists');
    });

    it('should handle database errors gracefully', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockRejectedValue(new Error('Database connection failed'));

      await expect(userService.createUser(testUserData)).rejects.toThrow('Database connection failed');
    });
  });

  describe('loginUser', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'TestPass123',
    };

    const mockUser = {
      id: 'user123',
      email: 'test@example.com',
      name: 'Test User',
      password: 'hashedPassword123',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should login user successfully with valid credentials', async () => {
      // Mock Prisma and bcrypt
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

      const result = await userService.loginUser(loginData);

      expect(result.user).toBeDefined();
      expect(result.tokens).toBeDefined();
      expect(result.user.email).toBe(loginData.email);
      expect(bcrypt.compare).toHaveBeenCalledWith(loginData.password, mockUser.password);
    });

    it('should throw error for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(userService.loginUser(loginData)).rejects.toThrow(ApiError);
      await expect(userService.loginUser(loginData)).rejects.toThrow('Invalid email or password');
    });

    it('should throw error for invalid password', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

      await expect(userService.loginUser(loginData)).rejects.toThrow(ApiError);
      await expect(userService.loginUser(loginData)).rejects.toThrow('Invalid email or password');
    });
  });

  describe('getUserProfile', () => {
    const userId = 'user123';

    it('should return user profile with statistics', async () => {
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: {
          reviews: 5,
          favorites: 3,
        },
      };

      const mockReviews = [
        { rating: 4 },
        { rating: 5 },
        { rating: 3 },
        { rating: 4 },
        { rating: 5 },
      ];

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.review.findMany.mockResolvedValue(mockReviews);

      const result = await userService.getUserProfile(userId);

      expect(result.id).toBe(userId);
      expect(result.reviewCount).toBe(5);
      expect(result.favoriteCount).toBe(3);
      expect(result.averageRating).toBe(4.2); // (4+5+3+4+5)/5 = 4.2
    });

    it('should throw error for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(userService.getUserProfile(userId)).rejects.toThrow(ApiError);
      await expect(userService.getUserProfile(userId)).rejects.toThrow('User not found');
    });

    it('should handle user with no reviews', async () => {
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: {
          reviews: 0,
          favorites: 0,
        },
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.review.findMany.mockResolvedValue([]);

      const result = await userService.getUserProfile(userId);

      expect(result.averageRating).toBe(0);
      expect(result.reviewCount).toBe(0);
    });
  });

  describe('updateUserProfile', () => {
    const userId = 'user123';
    const updateData = {
      name: 'Updated Name',
      email: 'updated@example.com',
    };

    it('should update user profile successfully', async () => {
      const existingUser = {
        id: userId,
        email: 'old@example.com',
        name: 'Old Name',
        password: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedUser = {
        ...existingUser,
        ...updateData,
        updatedAt: new Date(),
      };

      mockPrisma.user.findUnique
        .mockResolvedValueOnce(existingUser) // First call for existing user check
        .mockResolvedValueOnce(null); // Second call for email uniqueness check
      
      mockPrisma.user.update.mockResolvedValue(updatedUser);

      const result = await userService.updateUserProfile(userId, updateData);

      expect(result.name).toBe(updateData.name);
      expect(result.email).toBe(updateData.email);
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('should throw error for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(userService.updateUserProfile(userId, updateData)).rejects.toThrow(ApiError);
      await expect(userService.updateUserProfile(userId, updateData)).rejects.toThrow('User not found');
    });

    it('should throw error for duplicate email', async () => {
      const existingUser = {
        id: userId,
        email: 'old@example.com',
        name: 'Old Name',
        password: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.user.findUnique
        .mockResolvedValueOnce(existingUser)
        .mockResolvedValueOnce({ id: 'other123', email: updateData.email } as any);

      await expect(userService.updateUserProfile(userId, updateData)).rejects.toThrow(ApiError);
      await expect(userService.updateUserProfile(userId, updateData)).rejects.toThrow('Email already in use');
    });
  });

  describe('changePassword', () => {
    const userId = 'user123';
    const currentPassword = 'OldPass123';
    const newPassword = 'NewPass123';

    it('should change password successfully', async () => {
      const mockUser = {
        password: 'oldHashedPassword',
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
      jest.spyOn(bcrypt, 'hash').mockResolvedValue('newHashedPassword' as never);

      await userService.changePassword(userId, currentPassword, newPassword);

      expect(bcrypt.compare).toHaveBeenCalledWith(currentPassword, mockUser.password);
      expect(bcrypt.hash).toHaveBeenCalledWith(newPassword, 12);
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { password: 'newHashedPassword' },
      });
    });

    it('should throw error for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(userService.changePassword(userId, currentPassword, newPassword)).rejects.toThrow(ApiError);
      await expect(userService.changePassword(userId, currentPassword, newPassword)).rejects.toThrow('User not found');
    });

    it('should throw error for incorrect current password', async () => {
      const mockUser = {
        password: 'oldHashedPassword',
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

      await expect(userService.changePassword(userId, currentPassword, newPassword)).rejects.toThrow(ApiError);
      await expect(userService.changePassword(userId, currentPassword, newPassword)).rejects.toThrow('Current password is incorrect');
    });
  });

  describe('deleteUser', () => {
    const userId = 'user123';

    it('should delete user successfully', async () => {
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        password: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.user.delete.mockResolvedValue(mockUser);

      await userService.deleteUser(userId);

      expect(mockPrisma.user.delete).toHaveBeenCalledWith({
        where: { id: userId },
      });
    });

    it('should throw error for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(userService.deleteUser(userId)).rejects.toThrow(ApiError);
      await expect(userService.deleteUser(userId)).rejects.toThrow('User not found');
    });
  });

  describe('getUserById', () => {
    const userId = 'user123';

    it('should return user by ID', async () => {
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await userService.getUserById(userId);

      expect(result).toEqual(mockUser);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('should throw error for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(userService.getUserById(userId)).rejects.toThrow(ApiError);
      await expect(userService.getUserById(userId)).rejects.toThrow('User not found');
    });
  });

  describe('getUserByEmail', () => {
    const email = 'test@example.com';

    it('should return user by email', async () => {
      const mockUser = {
        id: 'user123',
        email,
        name: 'Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await userService.getUserByEmail(email);

      expect(result).toEqual(mockUser);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('should return null for non-existent email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await userService.getUserByEmail(email);

      expect(result).toBeNull();
    });
  });
});
