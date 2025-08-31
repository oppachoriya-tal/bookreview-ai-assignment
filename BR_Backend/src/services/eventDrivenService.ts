import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface EventStream {
  id: string;
  name: string;
  description: string;
  type: 'kafka' | 'rabbitmq' | 'redis_streams' | 'apache_pulsar' | 'aws_kinesis' | 'google_pubsub';
  status: 'active' | 'inactive' | 'maintenance' | 'error';
  configuration: StreamConfiguration;
  topics: EventTopic[];
  consumers: EventConsumer[];
  producers: EventProducer[];
  metrics: StreamMetrics;
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, any>;
}

export interface StreamConfiguration {
  brokers: string[];
  security: {
    ssl: boolean;
    authentication: boolean;
    authorization: boolean;
  };
  performance: {
    partitions: number;
    replication: number;
    retention: number; // hours
    compression: boolean;
  };
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
  };
}

export interface EventTopic {
  id: string;
  name: string;
  description: string;
  streamId: string;
  partitions: number;
  replication: number;
  retention: number; // hours
  cleanupPolicy: 'delete' | 'compact' | 'delete_and_compact';
  maxMessageSize: number; // bytes
  compression: 'none' | 'gzip' | 'snappy' | 'lz4';
  status: 'active' | 'inactive' | 'maintenance';
  messageCount: number;
  consumerCount: number;
  producerCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventConsumer {
  id: string;
  name: string;
  description: string;
  topicId: string;
  groupId: string;
  status: 'active' | 'inactive' | 'error';
  configuration: ConsumerConfiguration;
  offset: {
    current: number;
    committed: number;
    lag: number;
  };
  metrics: ConsumerMetrics;
  createdAt: Date;
  updatedAt: Date;
  lastMessageTime: Date;
}

export interface ConsumerConfiguration {
  autoCommit: boolean;
  autoCommitInterval: number; // milliseconds
  sessionTimeout: number; // milliseconds
  heartbeatInterval: number; // milliseconds
  maxPollRecords: number;
  maxPollInterval: number; // milliseconds
  fetchMinBytes: number;
  fetchMaxWait: number; // milliseconds
  retryPolicy: RetryPolicy;
}

export interface ConsumerMetrics {
  messagesConsumed: number;
  messagesPerSecond: number;
  averageProcessingTime: number;
  errors: number;
  errorRate: number;
  lastMessageTime: Date;
  consumerLag: number;
}

export interface EventProducer {
  id: string;
  name: string;
  description: string;
  topicId: string;
  status: 'active' | 'inactive' | 'error';
  configuration: ProducerConfiguration;
  metrics: ProducerMetrics;
  createdAt: Date;
  updatedAt: Date;
  lastMessageTime: Date;
}

export interface ProducerConfiguration {
  acks: '0' | '1' | 'all';
  retries: number;
  batchSize: number; // bytes
  linger: number; // milliseconds
  compression: 'none' | 'gzip' | 'snappy' | 'lz4';
  maxRequestSize: number; // bytes
  requestTimeout: number; // milliseconds
}

export interface ProducerMetrics {
  messagesProduced: number;
  messagesPerSecond: number;
  averageLatency: number;
  errors: number;
  errorRate: number;
  lastMessageTime: Date;
  batchSize: number;
}

export interface EventMessage {
  id: string;
  topicId: string;
  producerId: string;
  key: string;
  value: any;
  headers: Record<string, string>;
  timestamp: Date;
  partition: number;
  offset: number;
  size: number; // bytes
  compression: string;
  checksum: string;
  metadata: Record<string, any>;
}

export interface EventSchema {
  id: string;
  name: string;
  version: string;
  topicId: string;
  format: 'avro' | 'json' | 'protobuf' | 'xml';
  schema: string; // Schema definition
  compatibility: 'backward' | 'forward' | 'full' | 'none';
  validation: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventProcessor {
  id: string;
  name: string;
  description: string;
  type: 'function' | 'service' | 'workflow' | 'ml_model';
  inputTopics: string[];
  outputTopics: string[];
  configuration: ProcessorConfiguration;
  status: 'active' | 'inactive' | 'error' | 'processing';
  metrics: ProcessorMetrics;
  createdAt: Date;
  updatedAt: Date;
  lastProcessedTime: Date;
}

export interface ProcessorConfiguration {
  concurrency: number;
  batchSize: number;
  timeout: number; // milliseconds
  retryPolicy: RetryPolicy;
  errorHandling: {
    deadLetterQueue: boolean;
    maxRetries: number;
    backoffStrategy: 'exponential' | 'linear' | 'constant';
  };
  monitoring: {
    metrics: boolean;
    logging: boolean;
    tracing: boolean;
  };
}

export interface ProcessorMetrics {
  messagesProcessed: number;
  messagesPerSecond: number;
  averageProcessingTime: number;
  errors: number;
  errorRate: number;
  lastProcessedTime: Date;
  activeInstances: number;
  queueSize: number;
}

export interface RetryPolicy {
  maxAttempts: number;
  initialDelay: number; // milliseconds
  maxDelay: number; // milliseconds
  backoffMultiplier: number;
  jitter: boolean;
}

export interface StreamMetrics {
  messagesPerSecond: number;
  totalMessages: number;
  activeTopics: number;
  activeConsumers: number;
  activeProducers: number;
  averageLatency: number;
  errorRate: number;
  throughput: number; // MB/s
  lastUpdated: Date;
}

export interface EventWorkflow {
  id: string;
  name: string;
  description: string;
  version: string;
  status: 'active' | 'inactive' | 'draft' | 'archived';
  steps: WorkflowStep[];
  triggers: WorkflowTrigger[];
  configuration: WorkflowConfiguration;
  metrics: WorkflowMetrics;
  createdAt: Date;
  updatedAt: Date;
  lastExecutedTime: Date;
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: 'event' | 'condition' | 'action' | 'wait' | 'parallel' | 'loop';
  description: string;
  configuration: Record<string, any>;
  dependencies: string[];
  timeout: number; // milliseconds
  retryPolicy: RetryPolicy;
  errorHandling: {
    onError: 'continue' | 'stop' | 'retry' | 'compensate';
    compensation: string[];
  };
}

export interface WorkflowTrigger {
  id: string;
  name: string;
  type: 'event' | 'schedule' | 'manual' | 'webhook';
  condition: string;
  enabled: boolean;
  configuration: Record<string, any>;
}

export interface WorkflowConfiguration {
  timeout: number; // milliseconds
  maxConcurrentExecutions: number;
  retryPolicy: RetryPolicy;
  errorHandling: {
    globalErrorHandler: string;
    compensationEnabled: boolean;
  };
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
  };
}

export interface WorkflowMetrics {
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  averageExecutionTime: number;
  lastExecutionTime: Date;
  activeExecutions: number;
  errorRate: number;
}

export interface EventDrivenConfig {
  enabled: boolean;
  streams: string[];
  defaultStream: string;
  eventProcessing: {
    async: boolean;
    batch: boolean;
    streaming: boolean;
  };
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
    tracing: boolean;
  };
  security: {
    encryption: boolean;
    authentication: boolean;
    authorization: boolean;
    audit: boolean;
  };
}

export class EventDrivenService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly EVENT_DRIVEN_CACHE_PREFIX = 'event_driven:';
  private config: EventDrivenConfig;
  private streams: Map<string, EventStream>;
  private topics: Map<string, EventTopic>;
  private consumers: Map<string, EventConsumer>;
  private producers: Map<string, EventProducer>;
  private messages: Map<string, EventMessage[]>;
  private schemas: Map<string, EventSchema>;
  private processors: Map<string, EventProcessor>;
  private workflows: Map<string, EventWorkflow>;
  private messageProcessingInterval?: NodeJS.Timeout;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.streams = new Map();
    this.topics = new Map();
    this.consumers = new Map();
    this.producers = new Map();
    this.messages = new Map();
    this.schemas = new Map();
    this.processors = new Map();
    this.workflows = new Map();
    
    this.initializeDefaultStreams();
    this.initializeDefaultTopics();
    this.initializeDefaultConsumers();
    this.initializeDefaultProducers();
    this.initializeDefaultSchemas();
    this.initializeDefaultProcessors();
    this.initializeDefaultWorkflows();
    this.startMessageProcessing();
  }

  private getDefaultConfig(): EventDrivenConfig {
    return {
      enabled: true,
      streams: ['bookreview-events'],
      defaultStream: 'bookreview-events',
      eventProcessing: {
        async: true,
        batch: true,
        streaming: true,
      },
      monitoring: {
        metrics: true,
        logging: true,
        alerting: true,
        tracing: true,
      },
      security: {
        encryption: true,
        authentication: true,
        authorization: true,
        audit: true,
      },
    };
  }

  private initializeDefaultStreams(): void {
    const defaultStream: EventStream = {
      id: 'bookreview-events',
      name: 'BookReview Event Stream',
      description: 'Main event stream for BookReview application',
      type: 'kafka',
      status: 'active',
      configuration: {
        brokers: ['kafka-1:9092', 'kafka-2:9092', 'kafka-3:9092'],
        security: {
          ssl: true,
          authentication: true,
          authorization: true,
        },
        performance: {
          partitions: 12,
          replication: 3,
          retention: 168, // 7 days
          compression: true,
        },
        monitoring: {
          metrics: true,
          logging: true,
          alerting: true,
        },
      },
      topics: [],
      consumers: [],
      producers: [],
      metrics: {
        messagesPerSecond: 1000,
        totalMessages: 1000000,
        activeTopics: 8,
        activeConsumers: 15,
        activeProducers: 10,
        averageLatency: 50,
        errorRate: 0.1,
        throughput: 10.5,
        lastUpdated: new Date(),
      },
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date(),
      metadata: {
        environment: 'production',
        team: 'platform',
        cluster: 'bookreview-kafka-cluster',
      },
    };

    this.streams.set('bookreview-events', defaultStream);
  }

  private initializeDefaultTopics(): void {
    const defaultTopics: EventTopic[] = [
      {
        id: 'user-events',
        name: 'User Events',
        description: 'User-related events (registration, login, profile updates)',
        streamId: 'bookreview-events',
        partitions: 3,
        replication: 3,
        retention: 168, // 7 days
        cleanupPolicy: 'delete',
        maxMessageSize: 1048576, // 1MB
        compression: 'gzip',
        status: 'active',
        messageCount: 250000,
        consumerCount: 3,
        producerCount: 2,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'book-events',
        name: 'Book Events',
        description: 'Book-related events (creation, updates, deletions)',
        streamId: 'bookreview-events',
        partitions: 4,
        replication: 3,
        retention: 168, // 7 days
        cleanupPolicy: 'delete',
        maxMessageSize: 2097152, // 2MB
        compression: 'gzip',
        status: 'active',
        messageCount: 400000,
        consumerCount: 4,
        producerCount: 3,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'review-events',
        name: 'Review Events',
        description: 'Review-related events (creation, updates, moderation)',
        streamId: 'bookreview-events',
        partitions: 3,
        replication: 3,
        retention: 168, // 7 days
        cleanupPolicy: 'delete',
        maxMessageSize: 1048576, // 1MB
        compression: 'gzip',
        status: 'active',
        messageCount: 300000,
        consumerCount: 3,
        producerCount: 2,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'search-events',
        name: 'Search Events',
        description: 'Search-related events (queries, results, analytics)',
        streamId: 'bookreview-events',
        partitions: 2,
        replication: 3,
        retention: 72, // 3 days
        cleanupPolicy: 'delete',
        maxMessageSize: 524288, // 512KB
        compression: 'snappy',
        status: 'active',
        messageCount: 50000,
        consumerCount: 2,
        producerCount: 1,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultTopics.forEach(topic => {
      this.topics.set(topic.id, topic);
      
      // Add topic to stream
      const stream = this.streams.get(topic.streamId);
      if (stream) {
        stream.topics.push(topic.id);
        this.streams.set(stream.id, stream);
      }
      
      // Initialize message storage for topic
      this.messages.set(topic.id, []);
    });
  }

  private initializeDefaultConsumers(): void {
    const defaultConsumers: EventConsumer[] = [
      {
        id: 'user-events-consumer',
        name: 'User Events Consumer',
        description: 'Consumes user events for analytics and notifications',
        topicId: 'user-events',
        groupId: 'user-analytics-group',
        status: 'active',
        configuration: {
          autoCommit: true,
          autoCommitInterval: 5000,
          sessionTimeout: 30000,
          heartbeatInterval: 10000,
          maxPollRecords: 500,
          maxPollInterval: 300000,
          fetchMinBytes: 1024,
          fetchMaxWait: 500,
          retryPolicy: {
            maxAttempts: 3,
            initialDelay: 1000,
            maxDelay: 10000,
            backoffMultiplier: 2,
          },
        },
        offset: {
          current: 250000,
          committed: 249500,
          lag: 500,
        },
        metrics: {
          messagesConsumed: 250000,
          messagesPerSecond: 50,
          averageProcessingTime: 25,
          errors: 25,
          errorRate: 0.01,
          lastMessageTime: new Date(),
          consumerLag: 500,
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastMessageTime: new Date(),
      },
      {
        id: 'book-events-consumer',
        name: 'Book Events Consumer',
        description: 'Consumes book events for search indexing and analytics',
        topicId: 'book-events',
        groupId: 'book-indexing-group',
        status: 'active',
        configuration: {
          autoCommit: true,
          autoCommitInterval: 10000,
          sessionTimeout: 60000,
          heartbeatInterval: 20000,
          maxPollRecords: 1000,
          maxPollInterval: 600000,
          fetchMinBytes: 2048,
          fetchMaxWait: 1000,
          retryPolicy: {
            maxAttempts: 5,
            initialDelay: 2000,
            maxDelay: 30000,
            backoffMultiplier: 2,
          },
        },
        offset: {
          current: 400000,
          committed: 398000,
          lag: 2000,
        },
        metrics: {
          messagesConsumed: 400000,
          messagesPerSecond: 100,
          averageProcessingTime: 45,
          errors: 40,
          errorRate: 0.01,
          lastMessageTime: new Date(),
          consumerLag: 2000,
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastMessageTime: new Date(),
      },
    ];

    defaultConsumers.forEach(consumer => {
      this.consumers.set(consumer.id, consumer);
      
      // Add consumer to stream
      const stream = this.streams.get('bookreview-events');
      if (stream) {
        stream.consumers.push(consumer.id);
        this.streams.set(stream.id, stream);
      }
    });
  }

  private initializeDefaultProducers(): void {
    const defaultProducers: EventProducer[] = [
      {
        id: 'user-service-producer',
        name: 'User Service Producer',
        description: 'Produces user events from user service',
        topicId: 'user-events',
        status: 'active',
        configuration: {
          acks: 'all',
          retries: 3,
          batchSize: 16384, // 16KB
          linger: 100,
          compression: 'gzip',
          maxRequestSize: 1048576, // 1MB
          requestTimeout: 30000,
        },
        metrics: {
          messagesProduced: 250000,
          messagesPerSecond: 50,
          averageLatency: 15,
          errors: 10,
          errorRate: 0.004,
          lastMessageTime: new Date(),
          batchSize: 16384,
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastMessageTime: new Date(),
      },
      {
        id: 'book-service-producer',
        name: 'Book Service Producer',
        description: 'Produces book events from book service',
        topicId: 'book-events',
        status: 'active',
        configuration: {
          acks: 'all',
          retries: 5,
          batchSize: 32768, // 32KB
          linger: 200,
          compression: 'gzip',
          maxRequestSize: 2097152, // 2MB
          requestTimeout: 60000,
        },
        metrics: {
          messagesProduced: 400000,
          messagesPerSecond: 100,
          averageLatency: 25,
          errors: 20,
          errorRate: 0.005,
          lastMessageTime: new Date(),
          batchSize: 32768,
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastMessageTime: new Date(),
      },
    ];

    defaultProducers.forEach(producer => {
      this.producers.set(producer.id, producer);
      
      // Add producer to stream
      const stream = this.streams.get('bookreview-events');
      if (stream) {
        stream.producers.push(producer.id);
        this.streams.set(stream.id, stream);
      }
    });
  }

  private initializeDefaultSchemas(): void {
    const defaultSchemas: EventSchema[] = [
      {
        id: 'user-event-schema',
        name: 'User Event Schema',
        version: '1.0.0',
        topicId: 'user-events',
        format: 'avro',
        schema: `
{
  "type": "record",
  "name": "UserEvent",
  "namespace": "com.bookreview.events",
  "fields": [
    {"name": "eventId", "type": "string"},
    {"name": "eventType", "type": {"type": "enum", "name": "UserEventType", "symbols": ["USER_REGISTERED", "USER_LOGGED_IN", "USER_PROFILE_UPDATED", "USER_DELETED"]}},
    {"name": "userId", "type": "string"},
    {"name": "timestamp", "type": "long"},
    {"name": "data", "type": {"type": "record", "name": "UserEventData", "fields": [
      {"name": "email", "type": ["null", "string"]},
      {"name": "username", "type": ["null", "string"]},
      {"name": "profile", "type": ["null", {"type": "record", "name": "UserProfile", "fields": [
        {"name": "firstName", "type": ["null", "string"]},
        {"name": "lastName", "type": ["null", "string"]},
        {"name": "bio", "type": ["null", "string"]}
      ]}]}
    ]}},
    {"name": "metadata", "type": {"type": "map", "values": "string"}}
  ]
}
        `,
        compatibility: 'backward',
        validation: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
      {
        id: 'book-event-schema',
        name: 'Book Event Schema',
        version: '1.0.0',
        topicId: 'book-events',
        format: 'avro',
        schema: `
{
  "type": "record",
  "name": "BookEvent",
  "namespace": "com.bookreview.events",
  "fields": [
    {"name": "eventId", "type": "string"},
    {"name": "eventType", "type": {"type": "enum", "name": "BookEventType", "symbols": ["BOOK_CREATED", "BOOK_UPDATED", "BOOK_DELETED", "BOOK_PUBLISHED"]}},
    {"name": "bookId", "type": "string"},
    {"name": "timestamp", "type": "long"},
    {"name": "data", "type": {"type": "record", "name": "BookEventData", "fields": [
      {"name": "title", "type": ["null", "string"]},
      {"name": "author", "type": ["null", "string"]},
      {"name": "isbn", "type": ["null", "string"]},
      {"name": "genre", "type": ["null", "string"]},
      {"name": "description", "type": ["null", "string"]},
      {"name": "coverImage", "type": ["null", "string"]}
    ]}},
    {"name": "metadata", "type": {"type": "map", "values": "string"}}
  ]
}
        `,
        compatibility: 'backward',
        validation: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
      },
    ];

    defaultSchemas.forEach(schema => {
      this.schemas.set(schema.id, schema);
    });
  }

  private initializeDefaultProcessors(): void {
    const defaultProcessors: EventProcessor[] = [
      {
        id: 'user-analytics-processor',
        name: 'User Analytics Processor',
        description: 'Processes user events for analytics and insights',
        type: 'service',
        inputTopics: ['user-events'],
        outputTopics: ['user-analytics'],
        configuration: {
          concurrency: 5,
          batchSize: 100,
          timeout: 30000,
          retryPolicy: {
            maxAttempts: 3,
            initialDelay: 1000,
            maxDelay: 10000,
            backoffMultiplier: 2,
          },
          errorHandling: {
            deadLetterQueue: true,
            maxRetries: 3,
            backoffStrategy: 'exponential',
          },
          monitoring: {
            metrics: true,
            logging: true,
            tracing: true,
          },
        },
        status: 'active',
        metrics: {
          messagesProcessed: 250000,
          messagesPerSecond: 50,
          averageProcessingTime: 25,
          errors: 25,
          errorRate: 0.01,
          lastProcessedTime: new Date(),
          activeInstances: 5,
          queueSize: 0,
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastProcessedTime: new Date(),
      },
      {
        id: 'book-indexing-processor',
        name: 'Book Indexing Processor',
        description: 'Processes book events for search indexing',
        type: 'service',
        inputTopics: ['book-events'],
        outputTopics: ['search-index'],
        configuration: {
          concurrency: 3,
          batchSize: 200,
          timeout: 60000,
          retryPolicy: {
            maxAttempts: 5,
            initialDelay: 2000,
            maxDelay: 30000,
            backoffMultiplier: 2,
          },
          errorHandling: {
            deadLetterQueue: true,
            maxRetries: 5,
            backoffStrategy: 'exponential',
          },
          monitoring: {
            metrics: true,
            logging: true,
            tracing: true,
          },
        },
        status: 'active',
        metrics: {
          messagesProcessed: 400000,
          messagesPerSecond: 100,
          averageProcessingTime: 45,
          errors: 40,
          errorRate: 0.01,
          lastProcessedTime: new Date(),
          activeInstances: 3,
          queueSize: 0,
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date(),
        lastProcessedTime: new Date(),
      },
    ];

    defaultProcessors.forEach(processor => {
      this.processors.set(processor.id, processor);
    });
  }

  private initializeDefaultWorkflows(): void {
    const defaultWorkflow: EventWorkflow = {
      id: 'user-onboarding-workflow',
      name: 'User Onboarding Workflow',
      description: 'Automated workflow for new user onboarding',
      version: '1.0.0',
      status: 'active',
      steps: [
        {
          id: 'user-registered',
          name: 'User Registered',
          type: 'event',
          description: 'Triggered when user registers',
          configuration: {
            topic: 'user-events',
            eventType: 'USER_REGISTERED',
          },
          dependencies: [],
          timeout: 0,
          retryPolicy: {
            maxAttempts: 1,
            initialDelay: 0,
            maxDelay: 0,
            backoffMultiplier: 1,
          },
          errorHandling: {
            onError: 'stop',
            compensation: [],
          },
        },
        {
          id: 'send-welcome-email',
          name: 'Send Welcome Email',
          type: 'action',
          description: 'Send welcome email to new user',
          configuration: {
            service: 'notification-service',
            action: 'send-welcome-email',
          },
          dependencies: ['user-registered'],
          timeout: 30000,
          retryPolicy: {
            maxAttempts: 3,
            initialDelay: 5000,
            maxDelay: 30000,
            backoffMultiplier: 2,
          },
          errorHandling: {
            onError: 'retry',
            compensation: [],
          },
        },
        {
          id: 'create-user-profile',
          name: 'Create User Profile',
          type: 'action',
          description: 'Create default user profile',
          configuration: {
            service: 'user-service',
            action: 'create-profile',
          },
          dependencies: ['user-registered'],
          timeout: 15000,
          retryPolicy: {
            maxAttempts: 3,
            initialDelay: 2000,
            maxDelay: 15000,
            backoffMultiplier: 2,
          },
          errorHandling: {
            onError: 'retry',
            compensation: ['delete-user-profile'],
          },
        },
        {
          id: 'onboarding-complete',
          name: 'Onboarding Complete',
          type: 'event',
          description: 'Emit onboarding completion event',
          configuration: {
            topic: 'user-events',
            eventType: 'USER_ONBOARDING_COMPLETED',
          },
          dependencies: ['send-welcome-email', 'create-user-profile'],
          timeout: 0,
          retryPolicy: {
            maxAttempts: 1,
            initialDelay: 0,
            maxDelay: 0,
            backoffMultiplier: 1,
          },
          errorHandling: {
            onError: 'continue',
            compensation: [],
          },
        },
      ],
      triggers: [
        {
          id: 'user-registration-trigger',
          name: 'User Registration Trigger',
          type: 'event',
          condition: 'event.type == "USER_REGISTERED"',
          enabled: true,
          configuration: {
            topic: 'user-events',
            filter: 'eventType:USER_REGISTERED',
          },
        },
      ],
      configuration: {
        timeout: 300000, // 5 minutes
        maxConcurrentExecutions: 10,
        retryPolicy: {
          maxAttempts: 3,
          initialDelay: 5000,
          maxDelay: 60000,
          backoffMultiplier: 2,
        },
        errorHandling: {
          globalErrorHandler: 'onboarding-error-handler',
          compensationEnabled: true,
        },
        monitoring: {
          metrics: true,
          logging: true,
          alerting: true,
        },
      },
      metrics: {
        totalExecutions: 1000,
        successfulExecutions: 985,
        failedExecutions: 15,
        averageExecutionTime: 45000,
        lastExecutionTime: new Date(),
        activeExecutions: 2,
        errorRate: 0.015,
      },
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date(),
      lastExecutedTime: new Date(),
    };

    this.workflows.set('user-onboarding-workflow', defaultWorkflow);
  }

  private startMessageProcessing(): void {
    if (this.messageProcessingInterval) {
      clearInterval(this.messageProcessingInterval);
    }

    this.messageProcessingInterval = setInterval(async () => {
      try {
        await this.processMessages();
      } catch (error) {
        logger.error('Error during message processing:', error);
      }
    }, 1000); // Process every second
  }

  /**
   * Process messages from all topics
   */
  private async processMessages(): Promise<void> {
    try {
      for (const topic of this.topics.values()) {
        const messages = this.messages.get(topic.id) || [];
        if (messages.length === 0) continue;

        // Process messages in batches
        const batchSize = 100;
        for (let i = 0; i < messages.length; i += batchSize) {
          const batch = messages.slice(i, i + batchSize);
          await this.processMessageBatch(topic.id, batch);
        }

        // Clear processed messages
        this.messages.set(topic.id, []);
      }
    } catch (error) {
      logger.error('Error processing messages:', error);
    }
  }

  /**
   * Process a batch of messages
   */
  private async processMessageBatch(topicId: string, messages: EventMessage[]): Promise<void> {
    try {
      // Find consumers for this topic
      const topicConsumers = Array.from(this.consumers.values())
        .filter(c => c.topicId === topicId);

      for (const consumer of topicConsumers) {
        // Update consumer metrics
        consumer.metrics.messagesConsumed += messages.length;
        consumer.metrics.messagesPerSecond = messages.length;
        consumer.metrics.lastMessageTime = new Date();
        consumer.offset.current += messages.length;
        consumer.offset.lag = Math.max(0, consumer.offset.lag - messages.length);

        this.consumers.set(consumer.id, consumer);
      }

      // Update topic metrics
      const topic = this.topics.get(topicId);
      if (topic) {
        topic.messageCount += messages.length;
        this.topics.set(topicId, topic);
      }

      logger.debug(`Processed ${messages.length} messages from topic ${topicId}`);
    } catch (error) {
      logger.error(`Error processing message batch for topic ${topicId}:`, error);
    }
  }

  /**
   * Get event stream by ID
   */
  async getEventStream(streamId: string): Promise<EventStream | null> {
    try {
      const stream = this.streams.get(streamId);
      return stream || null;
    } catch (error) {
      logger.error('Error getting event stream:', error);
      return null;
    }
  }

  /**
   * Get all event streams
   */
  async getAllEventStreams(): Promise<EventStream[]> {
    try {
      return Array.from(this.streams.values());
    } catch (error) {
      logger.error('Error getting all event streams:', error);
      return [];
    }
  }

  /**
   * Get topic by ID
   */
  async getTopic(topicId: string): Promise<EventTopic | null> {
    try {
      const topic = this.topics.get(topicId);
      return topic || null;
    } catch (error) {
      logger.error('Error getting topic:', error);
      return null;
    }
  }

  /**
   * Get all topics
   */
  async getAllTopics(): Promise<EventTopic[]> {
    try {
      return Array.from(this.topics.values());
    } catch (error) {
      logger.error('Error getting all topics:', error);
      return [];
    }
  }

  /**
   * Get consumer by ID
   */
  async getConsumer(consumerId: string): Promise<EventConsumer | null> {
    try {
      const consumer = this.consumers.get(consumerId);
      return consumer || null;
    } catch (error) {
      logger.error('Error getting consumer:', error);
      return null;
    }
  }

  /**
   * Get producer by ID
   */
  async getProducer(producerId: string): Promise<EventProducer | null> {
    try {
      const producer = this.producers.get(producerId);
      return producer || null;
    } catch (error) {
      logger.error('Error getting producer:', error);
      return null;
    }
  }

  /**
   * Get event processor by ID
   */
  async getEventProcessor(processorId: string): Promise<EventProcessor | null> {
    try {
      const processor = this.processors.get(processorId);
      return processor || null;
    } catch (error) {
      logger.error('Error getting event processor:', error);
      return null;
    }
  }

  /**
   * Get workflow by ID
   */
  async getWorkflow(workflowId: string): Promise<EventWorkflow | null> {
    try {
      const workflow = this.workflows.get(workflowId);
      return workflow || null;
    } catch (error) {
      logger.error('Error getting workflow:', error);
      return null;
    }
  }

  /**
   * Get all workflows
   */
  async getAllWorkflows(): Promise<EventWorkflow[]> {
    try {
      return Array.from(this.workflows.values());
    } catch (error) {
      logger.error('Error getting all workflows:', error);
      return [];
    }
  }

  /**
   * Get stream metrics
   */
  async getStreamMetrics(streamId: string): Promise<StreamMetrics | null> {
    try {
      const stream = this.streams.get(streamId);
      return stream?.metrics || null;
    } catch (error) {
      logger.error('Error getting stream metrics:', error);
      return null;
    }
  }

  /**
   * Clear event driven service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.EVENT_DRIVEN_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} event driven service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing event driven service cache:', error);
    }
  }
}

export const eventDrivenService = new EventDrivenService();
export default eventDrivenService;
