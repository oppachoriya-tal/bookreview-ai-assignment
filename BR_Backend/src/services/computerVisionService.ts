import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface VisionModel {
  id: string;
  name: string;
  description: string;
  type: 'object_detection' | 'image_classification' | 'face_recognition' | 'text_recognition' | 'image_segmentation' | 'style_transfer';
  status: 'active' | 'training' | 'evaluating' | 'deprecated' | 'error';
  configuration: VisionModelConfiguration;
  performance: VisionModelPerformance;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  lastUsed: Date;
}

export interface VisionModelConfiguration {
  architecture: string;
  inputSize: { width: number; height: number };
  outputFormat: string;
  supportedFormats: string[];
  preprocessing: string[];
  postprocessing: string[];
  confidenceThreshold: number;
}

export interface VisionModelPerformance {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  latency: number; // ms
  throughput: number; // images per second
  lastUpdated: Date;
}

export interface ImageAnalysis {
  id: string;
  userId: string;
  modelId: string;
  imageUrl: string;
  imageHash: string;
  analysis: {
    objects: DetectedObject[];
    faces: DetectedFace[];
    text: DetectedText[];
    labels: ImageLabel[];
    colors: ColorAnalysis;
    metadata: ImageMetadata;
  };
  metadata: Record<string, any>;
  createdAt: Date;
  processedAt: Date;
}

export interface DetectedObject {
  id: string;
  label: string;
  confidence: number;
  boundingBox: BoundingBox;
  attributes: Record<string, any>;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedFace {
  id: string;
  boundingBox: BoundingBox;
  landmarks: FaceLandmarks;
  attributes: FaceAttributes;
  confidence: number;
}

export interface FaceLandmarks {
  leftEye: Point;
  rightEye: Point;
  nose: Point;
  leftMouth: Point;
  rightMouth: Point;
}

export interface Point {
  x: number;
  y: number;
}

export interface FaceAttributes {
  age: number;
  gender: 'male' | 'female' | 'unknown';
  emotion: string;
  glasses: boolean;
  smile: number; // 0-1
}

export interface DetectedText {
  text: string;
  confidence: number;
  boundingBox: BoundingBox;
  language: string;
}

export interface ImageLabel {
  label: string;
  confidence: number;
  hierarchy: string[];
}

export interface ColorAnalysis {
  dominantColors: Color[];
  colorPalette: Color[];
  brightness: number;
  contrast: number;
  saturation: number;
}

export interface Color {
  hex: string;
  rgb: { r: number; g: number; b: number };
  percentage: number;
  name: string;
}

export interface ImageMetadata {
  format: string;
  size: { width: number; height: number };
  fileSize: number;
  exif: Record<string, any>;
  compression: string;
}

export interface VisionTask {
  id: string;
  type: 'object_detection' | 'face_recognition' | 'text_recognition' | 'image_classification';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  input: any;
  output: any;
  metadata: Record<string, any>;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface VisionService {
  id: string;
  name: string;
  description: string;
  type: string;
  endpoint: string;
  status: 'active' | 'inactive' | 'error';
  configuration: Record<string, any>;
  metrics: ServiceMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceMetrics {
  requests: number;
  successRate: number;
  averageLatency: number;
  errorRate: number;
  lastUpdated: Date;
}

export interface VisionConfig {
  enabled: boolean;
  models: string[];
  maxImageSize: number;
  supportedFormats: string[];
  batchProcessing: boolean;
  caching: boolean;
}

export class ComputerVisionService extends EventEmitter {
  private readonly CACHE_TTL = 1800;
  private readonly VISION_CACHE_PREFIX = 'vision:';
  private config: VisionConfig;
  private models: Map<string, VisionModel>;
  private analyses: Map<string, ImageAnalysis>;
  private tasks: Map<string, VisionTask>;
  private services: Map<string, VisionService>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.models = new Map();
    this.analyses = new Map();
    this.tasks = new Map();
    this.services = new Map();
    
    this.initializeDefaultModels();
    this.initializeDefaultServices();
  }

  private getDefaultConfig(): VisionConfig {
    return {
      enabled: true,
      models: ['object_detection', 'face_recognition', 'text_recognition'],
      maxImageSize: 10 * 1024 * 1024, // 10MB
      supportedFormats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
      batchProcessing: true,
      caching: true,
    };
  }

  private initializeDefaultModels(): void {
    const defaultModels: VisionModel[] = [
      {
        id: 'object-detection-v1',
        name: 'Object Detection v1',
        description: 'General object detection model',
        type: 'object_detection',
        status: 'active',
        configuration: {
          architecture: 'yolo',
          inputSize: { width: 640, height: 640 },
          outputFormat: 'json',
          supportedFormats: ['jpg', 'jpeg', 'png'],
          preprocessing: ['resize', 'normalize'],
          postprocessing: ['nms', 'confidence_filtering'],
          confidenceThreshold: 0.5,
        },
        performance: {
          accuracy: 0.78,
          precision: 0.76,
          recall: 0.79,
          f1Score: 0.77,
          latency: 200,
          throughput: 50,
          lastUpdated: new Date(),
        },
        metadata: { version: '1.0.0', trainingData: 'COCO' },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastUsed: new Date(),
      },
    ];

    defaultModels.forEach(model => {
      this.models.set(model.id, model);
    });
  }

  private initializeDefaultServices(): void {
    const defaultServices: VisionService[] = [
      {
        id: 'object-detection-service',
        name: 'Object Detection Service',
        description: 'Service for detecting objects in images',
        type: 'object_detection',
        endpoint: '/api/vision/detect',
        status: 'active',
        configuration: { batchSize: 10, timeout: 60 },
        metrics: {
          requests: 8000,
          successRate: 97.2,
          averageLatency: 200,
          errorRate: 2.8,
          lastUpdated: new Date(),
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultServices.forEach(service => {
      this.services.set(service.id, service);
    });
  }

  async getVisionModel(modelId: string): Promise<VisionModel | null> {
    try {
      const model = this.models.get(modelId);
      return model || null;
    } catch (error) {
      logger.error('Error getting vision model:', error);
      return null;
    }
  }

  async getAllVisionModels(): Promise<VisionModel[]> {
    try {
      return Array.from(this.models.values());
    } catch (error) {
      logger.error('Error getting all vision models:', error);
      return [];
    }
  }

  async getImageAnalysis(analysisId: string): Promise<ImageAnalysis | null> {
    try {
      const analysis = this.analyses.get(analysisId);
      return analysis || null;
    } catch (error) {
      logger.error('Error getting image analysis:', error);
      return null;
    }
  }

  async getAllImageAnalyses(): Promise<ImageAnalysis[]> {
    try {
      return Array.from(this.analyses.values());
    } catch (error) {
      logger.error('Error getting all image analyses:', error);
      return [];
    }
  }

  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.VISION_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} computer vision service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing computer vision service cache:', error);
    }
  }
}

export const computerVisionService = new ComputerVisionService();
export default computerVisionService;
