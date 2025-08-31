import api, { API_ENDPOINTS, ApiResponse, PaginationParams, PaginatedResponse, buildUrl } from './api';

// Media Types
export interface Media {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  dimensions?: {
    width: number;
    height: number;
  };
  duration?: number; // for video/audio
  url: string;
  thumbnailUrl?: string;
  previewUrl?: string;
  optimizedUrl?: string;
  metadata: MediaMetadata;
  tags: string[];
  categories: string[];
  altText?: string;
  caption?: string;
  credit?: string;
  license?: string;
  usageRights?: string[];
  isPublic: boolean;
  isProcessed: boolean;
  isOptimized: boolean;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  processingProgress?: number;
  processingError?: string;
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
  processedAt?: string;
  expiresAt?: string;
  viewCount: number;
  downloadCount: number;
  shareCount: number;
}

export interface MediaMetadata {
  title?: string;
  description?: string;
  keywords?: string[];
  author?: string;
  copyright?: string;
  creationDate?: string;
  modificationDate?: string;
  software?: string;
  camera?: string;
  location?: string;
  gps?: {
    latitude: number;
    longitude: number;
  };
  exif?: Record<string, any>;
  colorProfile?: string;
  colorSpace?: string;
  bitDepth?: number;
  compression?: string;
  quality?: number;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
  speed: number; // bytes per second
  estimatedTime: number; // seconds
}

export interface MediaFilters extends PaginationParams {
  mimeType?: string;
  category?: string;
  tags?: string[];
  uploadedBy?: string;
  isPublic?: boolean;
  isProcessed?: boolean;
  isOptimized?: boolean;
  processingStatus?: Media['processingStatus'];
  uploadedAfter?: string;
  uploadedBefore?: string;
  sizeMin?: number;
  sizeMax?: number;
  search?: string;
}

export interface MediaStats {
  totalMedia: number;
  totalSize: number;
  totalUploads: number;
  totalDownloads: number;
  totalViews: number;
  totalShares: number;
  mediaByType: Array<{
    type: string;
    count: number;
    size: number;
    percentage: number;
  }>;
  mediaByCategory: Array<{
    category: string;
    count: number;
    size: number;
    percentage: number;
  }>;
  storageUsage: {
    used: number;
    available: number;
    percentage: number;
  };
  uploadTrends: Array<{
    date: string;
    count: number;
    size: number;
  }>;
  popularMedia: Array<{
    id: string;
    filename: string;
    viewCount: number;
    downloadCount: number;
    shareCount: number;
  }>;
}

export interface MediaAnalytics {
  mediaId: string;
  views: {
    total: number;
    unique: number;
    daily: Array<{ date: string; count: number }>;
    weekly: Array<{ week: string; count: number }>;
    monthly: Array<{ month: string; count: number }>;
  };
  downloads: {
    total: number;
    unique: number;
    daily: Array<{ date: string; count: number }>;
    weekly: Array<{ week: string; count: number }>;
    monthly: Array<{ month: string; count: number }>;
  };
  shares: {
    total: number;
    platforms: Array<{ platform: string; count: number; percentage: number }>;
    daily: Array<{ date: string; count: number }>;
  };
  performance: {
    loadTime: number;
    bandwidth: number;
    cacheHitRate: number;
    compressionRatio: number;
  };
  engagement: {
    timeOnPage: number;
    bounceRate: number;
    returnVisitors: number;
  };
}

export interface ProcessingOptions {
  resize?: {
    width?: number;
    height?: number;
    maintainAspectRatio?: boolean;
    crop?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  };
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp' | 'avif';
  compression?: 'low' | 'medium' | 'high';
  filters?: {
    brightness?: number;
    contrast?: number;
    saturation?: number;
    blur?: number;
    sharpen?: number;
  };
  watermark?: {
    text?: string;
    image?: string;
    position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
    opacity?: number;
  };
}

export interface StorageQuota {
  used: number;
  available: number;
  total: number;
  percentage: number;
  limits: {
    maxFileSize: number;
    maxTotalSize: number;
    allowedTypes: string[];
    maxFiles: number;
  };
  usage: {
    byType: Record<string, { count: number; size: number }>;
    byUser: Record<string, { count: number; size: number }>;
    byCategory: Record<string, { count: number; size: number }>;
  };
}

class MediaService {
  // Media Management
  async getMedia(filters?: MediaFilters): Promise<ApiResponse<PaginatedResponse<Media>>> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              value.forEach(v => params.append(key, v));
            } else {
              params.append(key, String(value));
            }
          }
        });
      }
      
      const response = await api.get(`${API_ENDPOINTS.MEDIA.ALL}?${params.toString()}`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch media: ${error}`);
    }
  }

  async getMediaById(id: string): Promise<ApiResponse<Media>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.MEDIA.BY_ID, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch media: ${error}`);
    }
  }

  async updateMedia(id: string, data: Partial<Media>): Promise<ApiResponse<Media>> {
    try {
      const response = await api.put(buildUrl(API_ENDPOINTS.MEDIA.UPDATE, { id }), data);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to update media: ${error}`);
    }
  }

  async deleteMedia(id: string): Promise<ApiResponse<void>> {
    try {
      const response = await api.delete(buildUrl(API_ENDPOINTS.MEDIA.DELETE, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to delete media: ${error}`);
    }
  }

  // File Upload
  async uploadFile(
    file: File,
    metadata?: Partial<MediaMetadata>,
    tags?: string[],
    categories?: string[],
    onProgress?: (progress: UploadProgress) => void
  ): Promise<ApiResponse<Media>> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      if (metadata) {
        formData.append('metadata', JSON.stringify(metadata));
      }
      
      if (tags) {
        tags.forEach(tag => formData.append('tags', tag));
      }
      
      if (categories) {
        categories.forEach(category => formData.append('categories', category));
      }

      const response = await api.post(API_ENDPOINTS.MEDIA.UPLOAD, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const loaded = progressEvent.loaded;
            const total = progressEvent.total;
            const percentage = Math.round((loaded * 100) / total);
            
            // Calculate speed and estimated time
            const now = Date.now();
            const speed = loaded / (now / 1000); // bytes per second
            const estimatedTime = (total - loaded) / speed;
            
            onProgress({
              loaded,
              total,
              percentage,
              speed,
              estimatedTime: Math.max(0, estimatedTime),
            });
          }
        },
      });
      
      return response.data;
    } catch (error) {
      throw new Error(`Failed to upload file: ${error}`);
    }
  }

  async uploadMultipleFiles(
    files: File[],
    metadata?: Partial<MediaMetadata>,
    tags?: string[],
    categories?: string[],
    onProgress?: (fileIndex: number, progress: UploadProgress) => void
  ): Promise<ApiResponse<Media[]>> {
    try {
      const formData = new FormData();
      
      files.forEach((file, index) => {
        formData.append('files', file);
      });
      
      if (metadata) {
        formData.append('metadata', JSON.stringify(metadata));
      }
      
      if (tags) {
        tags.forEach(tag => formData.append('tags', tag));
      }
      
      if (categories) {
        categories.forEach(category => formData.append('categories', category));
      }

      const response = await api.post(API_ENDPOINTS.MEDIA.UPLOAD_MULTIPLE, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const loaded = progressEvent.loaded;
            const total = progressEvent.total;
            const percentage = Math.round((loaded * 100) / total);
            
            const now = Date.now();
            const speed = loaded / (now / 1000);
            const estimatedTime = (total - loaded) / speed;
            
            // For multiple files, we'll call progress for each file
            files.forEach((_, index) => {
              onProgress(index, {
                loaded: Math.round((loaded / files.length) * (index + 1)),
                total: Math.round(total / files.length),
                percentage: Math.round((percentage / files.length) * (index + 1)),
                speed,
                estimatedTime: Math.max(0, estimatedTime),
              });
            });
          }
        },
      });
      
      return response.data;
    } catch (error) {
      throw new Error(`Failed to upload multiple files: ${error}`);
    }
  }

  // Media Processing
  async processMedia(id: string, options: ProcessingOptions): Promise<ApiResponse<Media>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.MEDIA.PROCESS, { id }), options);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to process media: ${error}`);
    }
  }

  async optimizeMedia(id: string, quality: number = 80): Promise<ApiResponse<Media>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.MEDIA.OPTIMIZE, { id }), { quality });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to optimize media: ${error}`);
    }
  }

  async resizeMedia(
    id: string,
    width?: number,
    height?: number,
    maintainAspectRatio: boolean = true,
    crop?: 'center' | 'top' | 'bottom' | 'left' | 'right'
  ): Promise<ApiResponse<Media>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.MEDIA.RESIZE, { id }), {
        width,
        height,
        maintainAspectRatio,
        crop,
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to resize media: ${error}`);
    }
  }

  async cropMedia(
    id: string,
    x: number,
    y: number,
    width: number,
    height: number
  ): Promise<ApiResponse<Media>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.MEDIA.CROP, { id }), {
        x,
        y,
        width,
        height,
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to crop media: ${error}`);
    }
  }

  async applyFilters(
    id: string,
    filters: {
      brightness?: number;
      contrast?: number;
      saturation?: number;
      blur?: number;
      sharpen?: number;
    }
  ): Promise<ApiResponse<Media>> {
    try {
      const response = await api.post(buildUrl(API_ENDPOINTS.MEDIA.FILTERS, { id }), filters);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to apply filters: ${error}`);
    }
  }

  // Media Metadata
  async getMediaMetadata(id: string): Promise<ApiResponse<MediaMetadata>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.MEDIA.METADATA, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch media metadata: ${error}`);
    }
  }

  async updateMediaMetadata(id: string, metadata: Partial<MediaMetadata>): Promise<ApiResponse<MediaMetadata>> {
    try {
      const response = await api.put(buildUrl(API_ENDPOINTS.MEDIA.METADATA, { id }), metadata);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to update media metadata: ${error}`);
    }
  }

  // Storage Management
  async getStorageInfo(): Promise<ApiResponse<StorageQuota>> {
    try {
      const response = await api.get(API_ENDPOINTS.MEDIA.STORAGE);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch storage info: ${error}`);
    }
  }

  async getStorageQuota(): Promise<ApiResponse<StorageQuota>> {
    try {
      const response = await api.get(API_ENDPOINTS.MEDIA.QUOTA);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch storage quota: ${error}`);
    }
  }

  // Media Statistics
  async getMediaStats(): Promise<ApiResponse<MediaStats>> {
    try {
      const response = await api.get(API_ENDPOINTS.MEDIA.STATS);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch media statistics: ${error}`);
    }
  }

  // Media Analytics
  async getMediaAnalytics(id: string): Promise<ApiResponse<MediaAnalytics>> {
    try {
      const response = await api.get(buildUrl(API_ENDPOINTS.MEDIA.ANALYTICS, { id }));
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch media analytics: ${error}`);
    }
  }

  // Media Search
  async searchMedia(query: string, filters?: MediaFilters): Promise<ApiResponse<PaginatedResponse<Media>>> {
    try {
      const searchFilters = { ...filters, search: query };
      return await this.getMedia(searchFilters);
    } catch (error) {
      throw new Error(`Failed to search media: ${error}`);
    }
  }

  // Media Categories and Tags
  async getMediaCategories(): Promise<ApiResponse<string[]>> {
    try {
      // This would typically be a separate endpoint, but for now we'll simulate it
      const response = await this.getMedia({ limit: 1000 });
      if (response.data?.data) {
        const categories = new Set<string>();
        response.data.data.forEach(media => {
          media.categories.forEach(category => categories.add(category));
        });
        return {
          success: true,
          data: Array.from(categories),
        };
      }
      return { success: true, data: [] };
    } catch (error) {
      throw new Error(`Failed to fetch media categories: ${error}`);
    }
  }

  async getMediaTags(): Promise<ApiResponse<string[]>> {
    try {
      // This would typically be a separate endpoint, but for now we'll simulate it
      const response = await this.getMedia({ limit: 1000 });
      if (response.data?.data) {
        const tags = new Set<string>();
        response.data.data.forEach(media => {
          media.tags.forEach(tag => tags.add(tag));
        });
        return {
          success: true,
          data: Array.from(tags),
        };
      }
      return { success: true, data: [] };
    } catch (error) {
      throw new Error(`Failed to fetch media tags: ${error}`);
    }
  }

  // Media Validation
  validateFile(file: File): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const maxSize = 100 * 1024 * 1024; // 100MB
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'audio/mpeg',
      'audio/ogg',
      'audio/wav',
      'application/pdf',
    ];

    if (file.size > maxSize) {
      errors.push(`File size exceeds maximum limit of ${maxSize / (1024 * 1024)}MB`);
    }

    if (!allowedTypes.includes(file.type)) {
      errors.push(`File type ${file.type} is not supported`);
    }

    if (file.name.length > 255) {
      errors.push('File name is too long (maximum 255 characters)');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Media Utilities
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getFileTypeIcon(mimeType: string): string {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎥';
    if (mimeType.startsWith('audio/')) return '🎵';
    if (mimeType === 'application/pdf') return '📄';
    return '📎';
  }

  isImage(mimeType: string): boolean {
    return mimeType.startsWith('image/');
  }

  isVideo(mimeType: string): boolean {
    return mimeType.startsWith('video/');
  }

  isAudio(mimeType: string): boolean {
    return mimeType.startsWith('audio/');
  }

  isDocument(mimeType: string): boolean {
    return mimeType === 'application/pdf' || mimeType.startsWith('text/');
  }

  // Media Processing Status
  async getProcessingStatus(id: string): Promise<ApiResponse<{
    status: Media['processingStatus'];
    progress?: number;
    error?: string;
  }>> {
    try {
      const media = await this.getMediaById(id);
      if (media.data) {
        return {
          success: true,
          data: {
            status: media.data.processingStatus,
            progress: media.data.processingProgress,
            error: media.data.processingError,
          },
        };
      }
      throw new Error('Media not found');
    } catch (error) {
      throw new Error(`Failed to get processing status: ${error}`);
    }
  }

  // Media Cleanup
  async cleanupOrphanedMedia(): Promise<ApiResponse<{ cleanedCount: number }>> {
    try {
      // This would typically be a separate endpoint for cleanup operations
      // For now, we'll simulate it by returning a success response
      return {
        success: true,
        data: { cleanedCount: 0 },
      };
    } catch (error) {
      throw new Error(`Failed to cleanup orphaned media: ${error}`);
    }
  }

  // Media Export
  async exportMediaData(filters?: MediaFilters, format: 'json' | 'csv' = 'json'): Promise<ApiResponse<string>> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              value.forEach(v => params.append(key, v));
            } else {
              params.append(key, String(value));
            }
          }
        });
      }
      params.append('format', format);
      
      // This would typically be a separate export endpoint
      // For now, we'll simulate it by returning a success response
      return {
        success: true,
        data: 'export_data_placeholder',
      };
    } catch (error) {
      throw new Error(`Failed to export media data: ${error}`);
    }
  }
}

export default new MediaService();
