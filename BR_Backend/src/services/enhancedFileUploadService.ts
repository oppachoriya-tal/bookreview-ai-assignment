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
import sharp from 'sharp';
import AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();
const pipelineAsync = promisify(pipeline);

export interface FileUploadConfig {
  maxFileSize: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  storageBackend: 'local' | 's3' | 'hybrid';
  imageProcessing: {
    enabled: boolean;
    resize: boolean;
    compress: boolean;
    generateThumbnails: boolean;
    maxWidth: number;
    maxHeight: number;
    quality: number;
  };
  s3: {
    bucket: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
  };
  local: {
    uploadDir: string;
    publicUrl: string;
  };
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
    pageCount?: number;
    format: string;
    checksum: string;
  };
  tags: string[];
  isPublic: boolean;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FileUploadOptions {
  generateThumbnail?: boolean;
  resize?: {
    width?: number;
    height?: number;
    quality?: number;
  };
  compress?: boolean;
  tags?: string[];
  isPublic?: boolean;
  metadata?: Record<string, any>;
}

export interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export class EnhancedFileUploadService {
  private config: FileUploadConfig;
  private storage: multer.StorageEngine;
  private upload: multer.Multer;
  private s3Client?: AWS.S3;

  constructor() {
    this.config = this.getDefaultConfig();
    this.initializeStorage();
    this.createMulterInstance();
  }

  private getDefaultConfig(): FileUploadConfig {
    return {
      maxFileSize: 10 * 1024 * 1024, // 10MB
      allowedMimeTypes: [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf', 'text/plain', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ],
      allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.txt', '.doc', '.docx'],
      storageBackend: config.AWS.ENABLED ? 's3' : 'local',
      imageProcessing: {
        enabled: true,
        resize: true,
        compress: true,
        generateThumbnails: true,
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 85
      },
      s3: {
        bucket: config.AWS.S3_BUCKET,
        region: config.AWS.REGION,
        accessKeyId: config.AWS.ACCESS_KEY_ID,
        secretAccessKey: config.AWS.SECRET_ACCESS_KEY
      },
      local: {
        uploadDir: path.join(process.cwd(), 'uploads'),
        publicUrl: `${config.SERVER.PROTOCOL}://${config.SERVER.HOST}:${config.SERVER.PORT}/uploads`
      }
    };
  }

  private initializeStorage(): void {
    if (this.config.storageBackend === 's3') {
      this.initializeS3();
    }
    
    this.ensureDirectories();
  }

  private initializeS3(): void {
    this.s3Client = new AWS.S3({
      accessKeyId: this.config.s3.accessKeyId,
      secretAccessKey: this.config.s3.secretAccessKey,
      region: this.config.s3.region,
    });
  }

  private createStorageEngine(): multer.StorageEngine {
    if (this.config.storageBackend === 's3') {
      return this.createS3Storage();
    }
    
    return this.createLocalStorage();
  }

  private createLocalStorage(): multer.StorageEngine {
    return multer.diskStorage({
      destination: (req, file, cb) => {
        const datePath = this.getDatePath();
        const uploadPath = path.join(this.config.local.uploadDir, datePath);
        this.ensureDirectory(uploadPath);
        cb(null, uploadPath);
      },
      filename: (req, file, cb) => {
        const uniqueName = this.generateUniqueFilename(file);
        cb(null, uniqueName);
      }
    });
  }

  private createS3Storage(): multer.StorageEngine {
    return multer.memoryStorage();
  }

  private createMulterInstance(): multer.Multer {
    this.storage = this.createStorageEngine();
    
    this.upload = multer({
      storage: this.storage,
      limits: {
        fileSize: this.config.maxFileSize,
        files: 10
      },
      fileFilter: (req, file, cb) => {
        this.validateFileType(file, cb);
      }
    });
  }

  private ensureDirectories(): void {
    if (this.config.storageBackend === 'local') {
      this.ensureDirectory(this.config.local.uploadDir);
    }
  }

  private ensureDirectory(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  private getDatePath(): string {
    const now = new Date();
    return `${now.getFullYear()}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getDate().toString().padStart(2, '0')}`;
  }

  private generateUniqueFilename(file: Express.Multer.File): string {
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    const extension = path.extname(file.originalname);
    return `${timestamp}_${random}${extension}`;
  }

  private validateFileType(file: Express.Multer.File, cb: multer.FileFilterCallback): void {
    const isValidMimeType = this.config.allowedMimeTypes.includes(file.mimetype);
    const isValidExtension = this.config.allowedExtensions.some(ext => 
      file.originalname.toLowerCase().endsWith(ext)
    );

    if (isValidMimeType && isValidExtension) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed: ${this.config.allowedExtensions.join(', ')}`));
    }
  }

  private async validateFile(file: Express.Multer.File, req: any): Promise<FileValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check file size
    if (file.size > this.config.maxFileSize) {
      errors.push(`File size exceeds maximum allowed size of ${this.config.maxFileSize / (1024 * 1024)}MB`);
    }

    // Check for potentially malicious content
    if (this.isPotentiallyMalicious(file)) {
      errors.push('File appears to contain potentially malicious content');
    }

    // Validate file content
    try {
      await this.validateFileContent(file);
    } catch (error) {
      errors.push(`File content validation failed: ${error.message}`);
    }

    // Check image dimensions if applicable
    if (file.mimetype.startsWith('image/')) {
      try {
        const imageInfo = await this.getImageInfo(file.buffer || file.path);
        if (imageInfo.width > 8000 || imageInfo.height > 8000) {
          warnings.push('Image dimensions are very large and may cause performance issues');
        }
      } catch (error) {
        warnings.push('Could not validate image dimensions');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  private isPotentiallyMalicious(file: Express.Multer.File): boolean {
    // Check for executable extensions
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.com', '.scr', '.pif'];
    const extension = path.extname(file.originalname).toLowerCase();
    
    if (dangerousExtensions.includes(extension)) {
      return true;
    }

    // Check for suspicious MIME types
    const suspiciousMimes = ['application/x-executable', 'application/x-msdownload'];
    if (suspiciousMimes.includes(file.mimetype)) {
      return true;
    }

    return false;
  }

  private async validateFileContent(file: Express.Multer.File): Promise<void> {
    if (file.mimetype.startsWith('image/')) {
      await this.validateImageSignature(file.buffer || file.path, file.mimetype);
    } else if (file.mimetype === 'application/pdf') {
      await this.validatePdfSignature(file.buffer || file.path);
    }
  }

  private validateImageSignature(buffer: Buffer | string, mimetype: string): void {
    const data = typeof buffer === 'string' ? fs.readFileSync(buffer) : buffer;
    
    // Check for valid image signatures
    const signatures: Record<string, Buffer[]> = {
      'image/jpeg': [Buffer.from([0xFF, 0xD8, 0xFF])],
      'image/png': [Buffer.from([0x89, 0x50, 0x4E, 0x47])],
      'image/gif': [Buffer.from([0x47, 0x49, 0x46])],
      'image/webp': [Buffer.from([0x52, 0x49, 0x46, 0x46])]
    };

    const validSignatures = signatures[mimetype];
    if (!validSignatures) return;

    const isValid = validSignatures.some(signature => 
      data.subarray(0, signature.length).equals(signature)
    );

    if (!isValid) {
      throw new Error(`Invalid ${mimetype} file signature`);
    }
  }

  private validatePdfSignature(buffer: Buffer | string): void {
    const data = typeof buffer === 'string' ? fs.readFileSync(buffer) : buffer;
    const pdfSignature = Buffer.from([0x25, 0x50, 0x44, 0x46]); // %PDF
    
    if (!data.subarray(0, 4).equals(pdfSignature)) {
      throw new Error('Invalid PDF file signature');
    }
  }

  getMulter(): multer.Multer {
    return this.upload;
  }

  async uploadSingleFile(file: Express.Multer.File, options: FileUploadOptions = {}): Promise<UploadedFile> {
    try {
      // Validate file
      const validation = await this.validateFile(file, {});
      if (!validation.isValid) {
        throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
      }

      // Process file if it's an image
      if (file.mimetype.startsWith('image/') && this.config.imageProcessing.enabled) {
        await this.processImage(file, options);
      }

      // Generate metadata
      const metadata = await this.generateFileMetadata(file);
      
      // Generate checksum
      const checksum = await this.generateFileChecksum(file);
      metadata.checksum = checksum;

      // Upload to storage
      let filePath: string;
      let fileUrl: string;
      let thumbnailUrl: string | undefined;

      if (this.config.storageBackend === 's3') {
        const s3Result = await this.uploadToS3(file, metadata);
        filePath = s3Result.key;
        fileUrl = s3Result.url;
        thumbnailUrl = s3Result.thumbnailUrl;
      } else {
        filePath = file.path;
        fileUrl = this.generateFileUrl(file.path);
        thumbnailUrl = options.generateThumbnail ? await this.generateThumbnail(file) : undefined;
      }

      // Save to database
      const uploadedFile = await prisma.file.create({
        data: {
          id: uuidv4(),
          originalName: file.originalname,
          filename: path.basename(filePath),
          mimetype: file.mimetype,
          size: file.size,
          path: filePath,
          url: fileUrl,
          thumbnailUrl,
          metadata: metadata,
          tags: options.tags || [],
          isPublic: options.isPublic || false,
          userId: 'system', // Will be updated by caller
        }
      });

      // Cache file info
      await this.cacheFileInfo(uploadedFile.id, uploadedFile);

      logger.info(`File uploaded successfully: ${uploadedFile.id}`);
      return uploadedFile;

    } catch (error) {
      logger.error('Error uploading file:', error);
      throw error;
    }
  }

  async uploadMultipleFiles(files: Express.Multer.File[], options: FileUploadOptions = {}): Promise<UploadedFile[]> {
    const uploadPromises = files.map(file => this.uploadSingleFile(file, options));
    return Promise.all(uploadPromises);
  }

  private async processImage(file: Express.Multer.File, options: FileUploadOptions): Promise<void> {
    try {
      const imageBuffer = file.buffer || fs.readFileSync(file.path);
      let processedBuffer = imageBuffer;

      // Resize if requested
      if (options.resize && (options.resize.width || options.resize.height)) {
        processedBuffer = await this.resizeImage(processedBuffer, options.resize);
      }

      // Compress if enabled
      if (this.config.imageProcessing.compress) {
        processedBuffer = await this.compressImage(processedBuffer, file.mimetype);
      }

      // Update file buffer/path with processed image
      if (file.buffer) {
        file.buffer = processedBuffer;
      } else {
        fs.writeFileSync(file.path, processedBuffer);
      }

      // Update file size
      file.size = processedBuffer.length;

    } catch (error) {
      logger.error('Error processing image:', error);
      throw new Error(`Image processing failed: ${error.message}`);
    }
  }

  private async resizeImage(buffer: Buffer, resizeOptions: { width?: number; height?: number; quality?: number }): Promise<Buffer> {
    const { width, height, quality = this.config.imageProcessing.quality } = resizeOptions;
    
    let sharpInstance = sharp(buffer);
    
    if (width || height) {
      sharpInstance = sharpInstance.resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true
      });
    }

    if (quality < 100) {
      sharpInstance = sharpInstance.jpeg({ quality });
    }

    return sharpInstance.toBuffer();
  }

  private async compressImage(buffer: Buffer, mimetype: string): Promise<Buffer> {
    const quality = this.config.imageProcessing.quality;
    
    switch (mimetype) {
      case 'image/jpeg':
        return sharp(buffer).jpeg({ quality }).toBuffer();
      case 'image/png':
        return sharp(buffer).png({ quality }).toBuffer();
      case 'image/webp':
        return sharp(buffer).webp({ quality }).toBuffer();
      default:
        return buffer;
    }
  }

  private async generateThumbnail(file: Express.Multer.File): Promise<string> {
    try {
      const imageBuffer = file.buffer || fs.readFileSync(file.path);
      
      const thumbnailBuffer = await sharp(imageBuffer)
        .resize(200, 200, { fit: 'cover' })
        .jpeg({ quality: 80 })
        .toBuffer();

      const thumbnailPath = path.join(
        path.dirname(file.path),
        `thumb_${path.basename(file.path, path.extname(file.path))}.jpg`
      );

      fs.writeFileSync(thumbnailPath, thumbnailBuffer);
      
      return this.generateFileUrl(thumbnailPath);

    } catch (error) {
      logger.error('Error generating thumbnail:', error);
      return '';
    }
  }

  private async uploadToS3(file: Express.Multer.File, metadata: any): Promise<{ key: string; url: string; thumbnailUrl?: string }> {
    if (!this.s3Client) {
      throw new Error('S3 client not initialized');
    }

    const key = `uploads/${this.getDatePath()}/${this.generateUniqueFilename(file)}`;
    
    const uploadParams: AWS.S3.PutObjectRequest = {
      Bucket: this.config.s3.bucket,
      Key: key,
      Body: file.buffer || fs.readFileSync(file.path),
      ContentType: file.mimetype,
      Metadata: {
        originalName: file.originalname,
        checksum: metadata.checksum,
        ...metadata
      }
    };

    await this.s3Client.upload(uploadParams).promise();
    
    const url = `https://${this.config.s3.bucket}.s3.${this.config.s3.region}.amazonaws.com/${key}`;
    
    let thumbnailUrl: string | undefined;
    if (file.mimetype.startsWith('image/') && this.config.imageProcessing.generateThumbnails) {
      thumbnailUrl = await this.generateS3Thumbnail(file, key);
    }

    return { key, url, thumbnailUrl };
  }

  private async generateS3Thumbnail(file: Express.Multer.File, originalKey: string): Promise<string> {
    try {
      const imageBuffer = file.buffer || fs.readFileSync(file.path);
      
      const thumbnailBuffer = await sharp(imageBuffer)
        .resize(200, 200, { fit: 'cover' })
        .jpeg({ quality: 80 })
        .toBuffer();

      const thumbnailKey = originalKey.replace(/\.[^/.]+$/, '_thumb.jpg');
      
      const uploadParams: AWS.S3.PutObjectRequest = {
        Bucket: this.config.s3.bucket,
        Key: thumbnailKey,
        Body: thumbnailBuffer,
        ContentType: 'image/jpeg',
        Metadata: {
          originalKey,
          type: 'thumbnail'
        }
      };

      await this.s3Client!.upload(uploadParams).promise();
      
      return `https://${this.config.s3.bucket}.s3.${this.config.s3.region}.amazonaws.com/${thumbnailKey}`;

    } catch (error) {
      logger.error('Error generating S3 thumbnail:', error);
      return '';
    }
  }

  private async generateFileMetadata(file: Express.Multer.File): Promise<Record<string, any>> {
    const metadata: Record<string, any> = {
      format: path.extname(file.originalname).toLowerCase().substring(1),
      uploadedAt: new Date().toISOString(),
      originalSize: file.size,
    };

    try {
      if (file.mimetype.startsWith('image/')) {
        const imageInfo = await this.getImageInfo(file.buffer || file.path);
        metadata.width = imageInfo.width;
        metadata.height = imageInfo.height;
        metadata.format = imageInfo.format;
      } else if (file.mimetype === 'application/pdf') {
        const pdfInfo = await this.getPdfInfo(file.buffer || file.path);
        metadata.pageCount = pdfInfo.pageCount;
      } else if (file.mimetype.startsWith('video/')) {
        const videoInfo = await this.getVideoInfo(file.buffer || file.path);
        metadata.width = videoInfo.width;
        metadata.height = videoInfo.height;
        metadata.duration = videoInfo.duration;
        metadata.format = videoInfo.format;
      }
    } catch (error) {
      logger.warn('Could not extract file metadata:', error);
    }

    return metadata;
  }

  private async getImageInfo(filePath: string | Buffer): Promise<{ width: number; height: number; format: string }> {
    const image = sharp(filePath);
    const metadata = await image.metadata();
    
    return {
      width: metadata.width || 0,
      height: metadata.height || 0,
      format: metadata.format || 'unknown'
    };
  }

  private async getVideoInfo(filePath: string): Promise<{ width: number; height: number; duration: number; format: string }> {
    // This would require ffmpeg or similar tool
    // For now, return default values
    return {
      width: 0,
      height: 0,
      duration: 0,
      format: 'unknown'
    };
  }

  private async getPdfInfo(filePath: string | Buffer): Promise<{ pageCount: number }> {
    // This would require pdf-lib or similar tool
    // For now, return default values
    return {
      pageCount: 0
    };
  }

  private async generateFileChecksum(file: Express.Multer.File): Promise<string> {
    const data = file.buffer || fs.readFileSync(file.path);
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  private generateFileUrl(filePath: string): string {
    if (this.config.storageBackend === 's3') {
      return filePath; // S3 URLs are already complete
    }
    
    const relativePath = path.relative(this.config.local.uploadDir, filePath);
    return `${this.config.local.publicUrl}/${relativePath.replace(/\\/g, '/')}`;
  }

  async getFileById(fileId: string): Promise<UploadedFile | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`file:${fileId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const file = await prisma.file.findUnique({
        where: { id: fileId }
      });

      if (file) {
        await this.cacheFileInfo(fileId, file);
      }

      return file;
    } catch (error) {
      logger.error('Error getting file by ID:', error);
      return null;
    }
  }

  async getFilesByUser(userId: string, page: number = 1, limit: number = 20): Promise<{ files: UploadedFile[]; total: number; page: number; totalPages: number }> {
    try {
      const skip = (page - 1) * limit;
      
      const [files, total] = await Promise.all([
        prisma.file.findMany({
          where: { userId },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        prisma.file.count({ where: { userId } })
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        files,
        total,
        page,
        totalPages
      };
    } catch (error) {
      logger.error('Error getting files by user:', error);
      throw error;
    }
  }

  async updateFileMetadata(fileId: string, userId: string, updates: Partial<Pick<UploadedFile, 'tags' | 'isPublic'>>): Promise<UploadedFile> {
    try {
      const file = await prisma.file.update({
        where: { id: fileId, userId },
        data: updates
      });

      // Update cache
      await this.cacheFileInfo(fileId, file);

      return file;
    } catch (error) {
      logger.error('Error updating file metadata:', error);
      throw error;
    }
  }

  async deleteFile(fileId: string, userId: string): Promise<void> {
    try {
      const file = await prisma.file.findUnique({
        where: { id: fileId, userId }
      });

      if (!file) {
        throw new Error('File not found or access denied');
      }

      // Delete from storage
      if (this.config.storageBackend === 's3') {
        await this.deleteFromS3(file.path);
      } else {
        await this.cleanupFile(file.path);
        if (file.thumbnailUrl) {
          await this.cleanupFile(file.thumbnailUrl);
        }
      }

      // Delete from database
      await prisma.file.delete({
        where: { id: fileId }
      });

      // Clear cache
      await redisManager.del(`file:${fileId}`);

      logger.info(`File deleted successfully: ${fileId}`);
    } catch (error) {
      logger.error('Error deleting file:', error);
      throw error;
    }
  }

  private async deleteFromS3(key: string): Promise<void> {
    if (!this.s3Client) return;

    try {
      await this.s3Client.deleteObject({
        Bucket: this.config.s3.bucket,
        Key: key
      }).promise();
    } catch (error) {
      logger.error('Error deleting from S3:', error);
    }
  }

  private async cleanupFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      logger.error('Error cleaning up file:', error);
    }
  }

  private async cacheFileInfo(fileId: string, file: UploadedFile): Promise<void> {
    try {
      await redisManager.set(`file:${fileId}`, JSON.stringify(file), 3600); // 1 hour cache
    } catch (error) {
      logger.error('Error caching file info:', error);
    }
  }

  async getFileStatistics(userId?: string): Promise<{ totalFiles: number; totalSize: number; byType: Record<string, number>; byUser: Array<{ userId: string; count: number; size: number }> }> {
    try {
      const where = userId ? { userId } : {};
      
      const [totalFiles, totalSize, filesByType, filesByUser] = await Promise.all([
        prisma.file.count({ where }),
        prisma.file.aggregate({
          where,
          _sum: { size: true }
        }),
        prisma.file.groupBy({
          by: ['mimetype'],
          where,
          _count: { id: true }
        }),
        prisma.file.groupBy({
          by: ['userId'],
          where,
          _count: { id: true },
          _sum: { size: true }
        })
      ]);

      const byType: Record<string, number> = {};
      filesByType.forEach(item => {
        byType[item.mimetype] = item._count.id;
      });

      const byUser = filesByUser.map(item => ({
        userId: item.userId,
        count: item._count.id,
        size: item._sum.size || 0
      }));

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

  async cleanupExpiredFiles(): Promise<number> {
    try {
      const expiredFiles = await prisma.file.findMany({
        where: {
          createdAt: {
            lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
          }
        }
      });

      let deletedCount = 0;
      for (const file of expiredFiles) {
        try {
          await this.deleteFile(file.id, file.userId);
          deletedCount++;
        } catch (error) {
          logger.error(`Error deleting expired file ${file.id}:`, error);
        }
      }

      logger.info(`Cleaned up ${deletedCount} expired files`);
      return deletedCount;
    } catch (error) {
      logger.error('Error cleaning up expired files:', error);
      return 0;
    }
  }

  updateConfig(newConfig: Partial<FileUploadConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.initializeStorage();
    this.createMulterInstance();
  }

  getConfig(): FileUploadConfig {
    return { ...this.config };
  }

  /**
   * Clear file service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys('file:*');
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} file service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing file service cache:', error);
    }
  }
}

export const enhancedFileUploadService = new EnhancedFileUploadService();
export default enhancedFileUploadService;
