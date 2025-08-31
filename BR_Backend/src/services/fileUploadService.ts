import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { promisify } from 'util';
import { pipeline } from 'stream';

const prisma = new PrismaClient();
const pipelineAsync = promisify(pipeline);

export interface FileUploadConfig {
  maxFileSize: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  uploadPath: string;
  tempPath: string;
  maxFiles: number;
}

export interface UploadedFile {
  id: string;
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  path: string;
  url: string;
  thumbnailUrl?: string;
  metadata: {
    width?: number;
    height?: number;
    duration?: number;
    format?: string;
    checksum: string;
  };
  uploadedBy: string;
  uploadedAt: Date;
  expiresAt?: Date;
  isPublic: boolean;
  tags: string[];
}

export interface FileUploadOptions {
  userId: string;
  isPublic?: boolean;
  tags?: string[];
  expiresAt?: Date;
  generateThumbnail?: boolean;
  resize?: {
    width?: number;
    height?: number;
    quality?: number;
  };
  compress?: boolean;
}

export interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export class FileUploadService {
  private config: FileUploadConfig;
  private storage: multer.StorageEngine;
  private upload: multer.Multer;

  constructor() {
    this.config = this.getDefaultConfig();
    this.storage = this.createStorageEngine();
    this.upload = this.createMulterInstance();
    this.ensureDirectories();
  }

  /**
   * Get default file upload configuration
   */
  private getDefaultConfig(): FileUploadConfig {
    return {
      maxFileSize: 10 * 1024 * 1024, // 10MB
      allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/svg+xml',
        'application/pdf',
        'text/plain',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ],
      allowedExtensions: [
        '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg',
        '.pdf', '.txt', '.doc', '.docx'
      ],
      uploadPath: path.join(process.cwd(), 'uploads'),
      tempPath: path.join(process.cwd(), 'temp'),
      maxFiles: 10
    };
  }

  /**
   * Create storage engine
   */
  private createStorageEngine(): multer.StorageEngine {
    return multer.diskStorage({
      destination: (req, file, cb) => {
        const uploadDir = path.join(this.config.uploadPath, this.getDatePath());
        this.ensureDirectory(uploadDir);
        cb(null, uploadDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = crypto.randomBytes(8).toString('hex');
        const extension = path.extname(file.originalname);
        const filename = `${Date.now()}-${uniqueSuffix}${extension}`;
        cb(null, filename);
      }
    });
  }

  /**
   * Create multer instance
   */
  private createMulterInstance(): multer.Multer {
    return multer({
      storage: this.storage,
      limits: {
        fileSize: this.config.maxFileSize,
        files: this.config.maxFiles
      },
      fileFilter: (req, file, cb) => {
        this.validateFile(file, req)
          .then(result => {
            if (result.isValid) {
              cb(null, true);
            } else {
              cb(new Error(result.errors.join(', ')), false);
            }
          })
          .catch(error => {
            cb(error, false);
          });
      }
    });
  }

  /**
   * Ensure required directories exist
   */
  private ensureDirectories(): void {
    this.ensureDirectory(this.config.uploadPath);
    this.ensureDirectory(this.config.tempPath);
  }

  /**
   * Ensure a directory exists
   */
  private ensureDirectory(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Get date-based path for organizing uploads
   */
  private getDatePath(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return path.join(String(year), month, day);
  }

  /**
   * Validate uploaded file
   */
  private async validateFile(file: Express.Multer.File, req: any): Promise<FileValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check file size
    if (file.size > this.config.maxFileSize) {
      errors.push(`File size ${file.size} exceeds maximum allowed size ${this.config.maxFileSize}`);
    }

    // Check MIME type
    if (!this.config.allowedMimeTypes.includes(file.mimetype)) {
      errors.push(`MIME type ${file.mimetype} is not allowed`);
    }

    // Check file extension
    const extension = path.extname(file.originalname).toLowerCase();
    if (!this.config.allowedExtensions.includes(extension)) {
      errors.push(`File extension ${extension} is not allowed`);
    }

    // Check for malicious files
    if (this.isPotentiallyMalicious(file)) {
      errors.push('File appears to be potentially malicious');
    }

    // Check file content (basic validation)
    try {
      await this.validateFileContent(file);
    } catch (error) {
      warnings.push('File content validation failed');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Check if file is potentially malicious
   */
  private isPotentiallyMalicious(file: Express.Multer.File): boolean {
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.com', '.scr', '.pif'];
    const extension = path.extname(file.originalname).toLowerCase();
    
    // Check for dangerous extensions
    if (dangerousExtensions.includes(extension)) {
      return true;
    }

    // Check for double extensions
    const parts = file.originalname.split('.');
    if (parts.length > 2) {
      const lastExtension = `.${parts[parts.length - 1]}`;
      const secondLastExtension = `.${parts[parts.length - 2]}`;
      
      if (dangerousExtensions.includes(secondLastExtension) && 
          !dangerousExtensions.includes(lastExtension)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Validate file content
   */
  private async validateFileContent(file: Express.Multer.File): Promise<void> {
    // Read first few bytes to check file signature
    const buffer = Buffer.alloc(8);
    const fd = fs.openSync(file.path, 'r');
    
    try {
      fs.readSync(fd, buffer, 0, 8, 0);
      
      // Check common file signatures
      if (file.mimetype.startsWith('image/')) {
        this.validateImageSignature(buffer, file.mimetype);
      } else if (file.mimetype === 'application/pdf') {
        this.validatePdfSignature(buffer);
      }
    } finally {
      fs.closeSync(fd);
    }
  }

  /**
   * Validate image file signature
   */
  private validateImageSignature(buffer: Buffer, mimetype: string): void {
    const signatures: Record<string, number[]> = {
      'image/jpeg': [0xFF, 0xD8, 0xFF],
      'image/png': [0x89, 0x50, 0x4E, 0x47],
      'image/gif': [0x47, 0x49, 0x46],
      'image/webp': [0x52, 0x49, 0x46, 0x46]
    };

    const expectedSignature = signatures[mimetype];
    if (expectedSignature) {
      const isValid = expectedSignature.every((byte, index) => buffer[index] === byte);
      if (!isValid) {
        throw new Error(`Invalid ${mimetype} file signature`);
      }
    }
  }

  /**
   * Validate PDF file signature
   */
  private validatePdfSignature(buffer: Buffer): void {
    const pdfSignature = [0x25, 0x50, 0x44, 0x46]; // %PDF
    const isValid = pdfSignature.every((byte, index) => buffer[index] === byte);
    
    if (!isValid) {
      throw new Error('Invalid PDF file signature');
    }
  }

  /**
   * Get multer instance for middleware
   */
  getMulter(): multer.Multer {
    return this.upload;
  }

  /**
   * Upload single file
   */
  async uploadSingleFile(
    file: Express.Multer.File,
    options: FileUploadOptions
  ): Promise<UploadedFile> {
    try {
      // Generate file metadata
      const metadata = await this.generateFileMetadata(file);
      
      // Generate checksum
      const checksum = await this.generateFileChecksum(file.path);
      
      // Create file record in database
      const uploadedFile = await prisma.fileUpload.create({
        data: {
          originalName: file.originalname,
          filename: file.filename,
          mimetype: file.mimetype,
          size: file.size,
          path: file.path,
          url: this.generateFileUrl(file.path),
          thumbnailUrl: options.generateThumbnail ? await this.generateThumbnail(file) : null,
          metadata: {
            ...metadata,
            checksum
          },
          uploadedBy: options.userId,
          uploadedAt: new Date(),
          expiresAt: options.expiresAt,
          isPublic: options.isPublic || false,
          tags: options.tags || []
        }
      });

      // Process file if needed
      if (options.resize || options.compress) {
        await this.processFile(file, options);
      }

      // Cache file info
      await this.cacheFileInfo(uploadedFile.id, uploadedFile);

      logger.info(`File uploaded successfully: ${uploadedFile.id} by user ${options.userId}`);
      return uploadedFile;
    } catch (error) {
      logger.error('Error uploading file:', error);
      // Clean up uploaded file on error
      await this.cleanupFile(file.path);
      throw error;
    }
  }

  /**
   * Upload multiple files
   */
  async uploadMultipleFiles(
    files: Express.Multer.File[],
    options: FileUploadOptions
  ): Promise<UploadedFile[]> {
    try {
      const uploadPromises = files.map(file => this.uploadSingleFile(file, options));
      const uploadedFiles = await Promise.all(uploadPromises);
      
      logger.info(`Multiple files uploaded successfully: ${uploadedFiles.length} files by user ${options.userId}`);
      return uploadedFiles;
    } catch (error) {
      logger.error('Error uploading multiple files:', error);
      throw error;
    }
  }

  /**
   * Generate file metadata
   */
  private async generateFileMetadata(file: Express.Multer.File): Promise<Record<string, any>> {
    const metadata: Record<string, any> = {};

    try {
      if (file.mimetype.startsWith('image/')) {
        const imageInfo = await this.getImageInfo(file.path);
        metadata.width = imageInfo.width;
        metadata.height = imageInfo.height;
        metadata.format = imageInfo.format;
      } else if (file.mimetype.startsWith('video/')) {
        const videoInfo = await this.getVideoInfo(file.path);
        metadata.width = videoInfo.width;
        metadata.height = videoInfo.height;
        metadata.duration = videoInfo.duration;
        metadata.format = videoInfo.format;
      } else if (file.mimetype === 'application/pdf') {
        const pdfInfo = await this.getPdfInfo(file.path);
        metadata.pageCount = pdfInfo.pageCount;
        metadata.format = 'PDF';
      }
    } catch (error) {
      logger.warn('Error generating file metadata:', error);
    }

    return metadata;
  }

  /**
   * Get image information
   */
  private async getImageInfo(filePath: string): Promise<{ width: number; height: number; format: string }> {
    // This would typically use a library like sharp or jimp
    // For now, return mock data
    return {
      width: 1920,
      height: 1080,
      format: 'JPEG'
    };
  }

  /**
   * Get video information
   */
  private async getVideoInfo(filePath: string): Promise<{ width: number; height: number; duration: number; format: string }> {
    // This would typically use a library like ffmpeg
    // For now, return mock data
    return {
      width: 1920,
      height: 1080,
      duration: 120,
      format: 'MP4'
    };
  }

  /**
   * Get PDF information
   */
  private async getPdfInfo(filePath: string): Promise<{ pageCount: number }> {
    // This would typically use a library like pdf-lib
    // For now, return mock data
    return {
      pageCount: 10
    };
  }

  /**
   * Generate file checksum
   */
  private async generateFileChecksum(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      
      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  /**
   * Generate file URL
   */
  private generateFileUrl(filePath: string): string {
    const relativePath = path.relative(this.config.uploadPath, filePath);
    return `/uploads/${relativePath.replace(/\\/g, '/')}`;
  }

  /**
   * Generate thumbnail
   */
  private async generateThumbnail(file: Express.Multer.File): Promise<string | null> {
    try {
      if (!file.mimetype.startsWith('image/')) {
        return null;
      }

      // This would typically use a library like sharp to generate thumbnails
      // For now, return null
      logger.debug('Thumbnail generation not implemented');
      return null;
    } catch (error) {
      logger.error('Error generating thumbnail:', error);
      return null;
    }
  }

  /**
   * Process file (resize, compress)
   */
  private async processFile(file: Express.Multer.File, options: FileUploadOptions): Promise<void> {
    try {
      if (file.mimetype.startsWith('image/') && options.resize) {
        await this.resizeImage(file, options.resize);
      }

      if (options.compress) {
        await this.compressFile(file);
      }
    } catch (error) {
      logger.error('Error processing file:', error);
    }
  }

  /**
   * Resize image
   */
  private async resizeImage(file: Express.Multer.File, resizeOptions: { width?: number; height?: number; quality?: number }): Promise<void> {
    // This would typically use a library like sharp
    logger.debug('Image resizing not implemented');
  }

  /**
   * Compress file
   */
  private async compressFile(file: Express.Multer.File): Promise<void> {
    // This would typically use compression libraries
    logger.debug('File compression not implemented');
  }

  /**
   * Get file by ID
   */
  async getFileById(fileId: string): Promise<UploadedFile | null> {
    try {
      // Try cache first
      const cached = await redisManager.get(`file:${fileId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      // Get from database
      const file = await prisma.fileUpload.findUnique({
        where: { id: fileId }
      });

      if (file) {
        // Cache file info
        await this.cacheFileInfo(fileId, file);
      }

      return file;
    } catch (error) {
      logger.error('Error getting file by ID:', error);
      return null;
    }
  }

  /**
   * Get files by user
   */
  async getFilesByUser(userId: string, page: number = 1, limit: number = 20): Promise<{
    files: UploadedFile[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const [files, total] = await Promise.all([
        prisma.fileUpload.findMany({
          where: { uploadedBy: userId },
          orderBy: { uploadedAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.fileUpload.count({
          where: { uploadedBy: userId }
        })
      ]);

      return {
        files,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      logger.error('Error getting files by user:', error);
      throw error;
    }
  }

  /**
   * Get public files
   */
  async getPublicFiles(page: number = 1, limit: number = 20): Promise<{
    files: UploadedFile[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const [files, total] = await Promise.all([
        prisma.fileUpload.findMany({
          where: { isPublic: true },
          orderBy: { uploadedAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.fileUpload.count({
          where: { isPublic: true }
        })
      ]);

      return {
        files,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      logger.error('Error getting public files:', error);
      throw error;
    }
  }

  /**
   * Update file metadata
   */
  async updateFileMetadata(
    fileId: string,
    userId: string,
    updates: Partial<Pick<UploadedFile, 'tags' | 'isPublic'>>
  ): Promise<UploadedFile> {
    try {
      // Verify ownership
      const file = await prisma.fileUpload.findFirst({
        where: { id: fileId, uploadedBy: userId }
      });

      if (!file) {
        throw new Error('File not found or access denied');
      }

      // Update file
      const updatedFile = await prisma.fileUpload.update({
        where: { id: fileId },
        data: updates
      });

      // Update cache
      await this.cacheFileInfo(fileId, updatedFile);

      logger.info(`File metadata updated: ${fileId} by user ${userId}`);
      return updatedFile;
    } catch (error) {
      logger.error('Error updating file metadata:', error);
      throw error;
    }
  }

  /**
   * Delete file
   */
  async deleteFile(fileId: string, userId: string): Promise<void> {
    try {
      // Verify ownership
      const file = await prisma.fileUpload.findFirst({
        where: { id: fileId, uploadedBy: userId }
      });

      if (!file) {
        throw new Error('File not found or access denied');
      }

      // Delete from database
      await prisma.fileUpload.delete({
        where: { id: fileId }
      });

      // Delete physical file
      await this.cleanupFile(file.path);

      // Delete thumbnail if exists
      if (file.thumbnailUrl) {
        const thumbnailPath = file.thumbnailUrl.replace('/uploads/', '');
        await this.cleanupFile(path.join(this.config.uploadPath, thumbnailPath));
      }

      // Remove from cache
      await redisManager.del(`file:${fileId}`);

      logger.info(`File deleted: ${fileId} by user ${userId}`);
    } catch (error) {
      logger.error('Error deleting file:', error);
      throw error;
    }
  }

  /**
   * Clean up file
   */
  private async cleanupFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.debug(`File cleaned up: ${filePath}`);
      }
    } catch (error) {
      logger.error('Error cleaning up file:', error);
    }
  }

  /**
   * Cache file info
   */
  private async cacheFileInfo(fileId: string, file: UploadedFile): Promise<void> {
    try {
      await redisManager.set(`file:${fileId}`, JSON.stringify(file), 3600); // 1 hour TTL
    } catch (error) {
      logger.error('Error caching file info:', error);
    }
  }

  /**
   * Get file statistics
   */
  async getFileStatistics(userId?: string): Promise<{
    totalFiles: number;
    totalSize: number;
    byType: Record<string, number>;
    byUser: Array<{ userId: string; count: number; size: number }>;
  }> {
    try {
      const where: any = {};
      if (userId) where.uploadedBy = userId;

      const [totalFiles, totalSize, byType, byUser] = await Promise.all([
        prisma.fileUpload.count({ where }),
        prisma.fileUpload.aggregate({
          where,
          _sum: { size: true }
        }),
        this.getFilesByType(where),
        this.getFilesByUser(where)
      ]);

      return {
        totalFiles,
        totalSize: totalSize._sum.size || 0,
        byType,
        byUser
      };
    } catch (error) {
      logger.error('Error getting file statistics:', error);
      throw error;
    }
  }

  /**
   * Get files grouped by type
   */
  private async getFilesByType(where: any): Promise<Record<string, number>> {
    try {
      const results = await prisma.fileUpload.groupBy({
        by: ['mimetype'],
        where,
        _count: { mimetype: true }
      });

      const byType: Record<string, number> = {};
      results.forEach(result => {
        byType[result.mimetype] = result._count.mimetype;
      });

      return byType;
    } catch (error) {
      logger.error('Error getting files by type:', error);
      return {};
    }
  }

  /**
   * Get files grouped by user
   */
  private async getFilesByUser(where: any): Promise<Array<{ userId: string; count: number; size: number }>> {
    try {
      const results = await prisma.fileUpload.groupBy({
        by: ['uploadedBy'],
        where,
        _count: { uploadedBy: true },
        _sum: { size: true }
      });

      return results.map(result => ({
        userId: result.uploadedBy,
        count: result._count.uploadedBy,
        size: result._sum.size || 0
      }));
    } catch (error) {
      logger.error('Error getting files by user:', error);
      return [];
    }
  }

  /**
   * Clean up expired files
   */
  async cleanupExpiredFiles(): Promise<number> {
    try {
      const expiredFiles = await prisma.fileUpload.findMany({
        where: {
          expiresAt: {
            lt: new Date()
          }
        }
      });

      let deletedCount = 0;
      for (const file of expiredFiles) {
        try {
          await this.deleteFile(file.id, file.uploadedBy);
          deletedCount++;
        } catch (error) {
          logger.error(`Error deleting expired file ${file.id}:`, error);
        }
      }

      if (deletedCount > 0) {
        logger.info(`Cleaned up ${deletedCount} expired files`);
      }

      return deletedCount;
    } catch (error) {
      logger.error('Error cleaning up expired files:', error);
      return 0;
    }
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<FileUploadConfig>): void {
    this.config = { ...this.config, ...newConfig };
    logger.info('File upload configuration updated');
  }

  /**
   * Get current configuration
   */
  getConfig(): FileUploadConfig {
    return { ...this.config };
  }
}

export const fileUploadService = new FileUploadService();
export default fileUploadService;
