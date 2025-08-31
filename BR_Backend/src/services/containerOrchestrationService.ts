import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface KubernetesCluster {
  id: string;
  name: string;
  provider: 'aws' | 'gcp' | 'azure' | 'on-premise' | 'minikube' | 'kind';
  region: string;
  version: string;
  status: 'active' | 'inactive' | 'maintenance' | 'error';
  nodes: ClusterNode[];
  resources: ClusterResources;
  networking: ClusterNetworking;
  security: ClusterSecurity;
  metadata: Record<string, any>;
}

export interface ClusterNode {
  id: string;
  name: string;
  type: string;
  status: 'ready' | 'not-ready' | 'unknown';
  roles: string[];
  resources: {
    cpu: string;
    memory: string;
    storage: string;
  };
  conditions: NodeCondition[];
  lastHeartbeat: Date;
}

export interface ClusterResources {
  totalCPU: string;
  totalMemory: string;
  totalStorage: string;
  availableCPU: string;
  availableMemory: string;
  availableStorage: string;
  usagePercentage: {
    cpu: number;
    memory: number;
    storage: number;
  };
}

export interface ClusterNetworking {
  cidr: string;
  serviceCidr: string;
  podCidr: string;
  dnsService: string;
  loadBalancer: string;
  ingressController: string;
}

export interface ClusterSecurity {
  rbacEnabled: boolean;
  networkPolicyEnabled: boolean;
  podSecurityPolicies: boolean;
  secretsEncryption: boolean;
  auditLogging: boolean;
}

export interface NodeCondition {
  type: string;
  status: 'True' | 'False' | 'Unknown';
  lastHeartbeatTime: Date;
  lastTransitionTime: Date;
  reason: string;
  message: string;
}

export interface KubernetesDeployment {
  id: string;
  name: string;
  namespace: string;
  replicas: number;
  availableReplicas: number;
  readyReplicas: number;
  updatedReplicas: number;
  status: 'running' | 'scaling' | 'failed' | 'stopped';
  strategy: 'rolling' | 'recreate';
  image: string;
  version: string;
  resources: DeploymentResources;
  healthCheck: HealthCheck;
  scaling: ScalingPolicy;
  networking: DeploymentNetworking;
  secrets: string[];
  configMaps: string[];
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, any>;
}

export interface DeploymentResources {
  requests: {
    cpu: string;
    memory: string;
    storage?: string;
  };
  limits: {
    cpu: string;
    memory: string;
    storage?: string;
  };
}

export interface HealthCheck {
  livenessProbe: {
    endpoint: string;
    initialDelaySeconds: number;
    periodSeconds: number;
    timeoutSeconds: number;
    failureThreshold: number;
  };
  readinessProbe: {
    endpoint: string;
    initialDelaySeconds: number;
    periodSeconds: number;
    timeoutSeconds: number;
    failureThreshold: number;
  };
  startupProbe?: {
    endpoint: string;
    initialDelaySeconds: number;
    periodSeconds: number;
    timeoutSeconds: number;
    failureThreshold: number;
  };
}

export interface ScalingPolicy {
  minReplicas: number;
  maxReplicas: number;
  targetCPUUtilizationPercentage: number;
  targetMemoryUtilizationPercentage: number;
  scaleUpBehavior: {
    stabilizationWindowSeconds: number;
    policies: ScalingPolicyRule[];
  };
  scaleDownBehavior: {
    stabilizationWindowSeconds: number;
    policies: ScalingPolicyRule[];
  };
}

export interface ScalingPolicyRule {
  type: 'pods' | 'percent';
  value: number;
  periodSeconds: number;
}

export interface DeploymentNetworking {
  ports: Port[];
  serviceType: 'ClusterIP' | 'NodePort' | 'LoadBalancer' | 'ExternalName';
  ingress: IngressRule[];
  networkPolicies: NetworkPolicy[];
}

export interface Port {
  name: string;
  port: number;
  targetPort: number;
  protocol: 'TCP' | 'UDP' | 'SCTP';
}

export interface IngressRule {
  host: string;
  path: string;
  pathType: 'Exact' | 'Prefix' | 'ImplementationSpecific';
  backend: {
    serviceName: string;
    servicePort: number;
  };
  tls?: {
    secretName: string;
    hosts: string[];
  };
}

export interface NetworkPolicy {
  name: string;
  policyTypes: string[];
  ingress: NetworkPolicyRule[];
  egress: NetworkPolicyRule[];
}

export interface NetworkPolicyRule {
  ports: Port[];
  from: NetworkPolicyPeer[];
  to: NetworkPolicyPeer[];
}

export interface NetworkPolicyPeer {
  namespaceSelector?: Record<string, string>;
  podSelector?: Record<string, string>;
  ipBlock?: {
    cidr: string;
    except?: string[];
  };
}

export interface Service {
  id: string;
  name: string;
  namespace: string;
  type: 'ClusterIP' | 'NodePort' | 'LoadBalancer' | 'ExternalName';
  clusterIP: string;
  externalIPs: string[];
  ports: Port[];
  selector: Record<string, string>;
  status: 'active' | 'pending' | 'failed';
  createdAt: Date;
  metadata: Record<string, any>;
}

export interface ConfigMap {
  id: string;
  name: string;
  namespace: string;
  data: Record<string, string>;
  binaryData?: Record<string, string>;
  immutable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Secret {
  id: string;
  name: string;
  namespace: string;
  type: 'Opaque' | 'kubernetes.io/service-account-token' | 'kubernetes.io/dockercfg' | 'kubernetes.io/dockerconfigjson' | 'kubernetes.io/basic-auth' | 'kubernetes.io/ssh-auth' | 'kubernetes.io/tls' | 'bootstrap.kubernetes.io/token';
  data: Record<string, string>;
  immutable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClusterMetrics {
  clusterId: string;
  timestamp: Date;
  nodeMetrics: NodeMetrics[];
  podMetrics: PodMetrics[];
  resourceUsage: ResourceUsage;
  performance: PerformanceMetrics;
}

export interface NodeMetrics {
  nodeName: string;
  cpuUsage: number;
  memoryUsage: number;
  storageUsage: number;
  networkIn: number;
  networkOut: number;
  podCount: number;
}

export interface PodMetrics {
  podName: string;
  namespace: string;
  cpuUsage: number;
  memoryUsage: number;
  networkIn: number;
  networkOut: number;
  status: string;
}

export interface ResourceUsage {
  cpu: {
    total: number;
    used: number;
    available: number;
    percentage: number;
  };
  memory: {
    total: number;
    used: number;
    available: number;
    percentage: number;
  };
  storage: {
    total: number;
    used: number;
    available: number;
    percentage: number;
  };
}

export interface PerformanceMetrics {
  averageResponseTime: number;
  throughput: number;
  errorRate: number;
  availability: number;
  latencyPercentiles: {
    p50: number;
    p90: number;
    p95: number;
    p99: number;
  };
}

export interface OrchestrationConfig {
  enabled: boolean;
  clusters: string[];
  defaultNamespace: string;
  resourceQuotas: boolean;
  networkPolicies: boolean;
  podSecurityPolicies: boolean;
  monitoring: {
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
    dashboards: boolean;
  };
  scaling: {
    autoScaling: boolean;
    horizontalPodAutoscaler: boolean;
    verticalPodAutoscaler: boolean;
    clusterAutoscaler: boolean;
  };
}

export class ContainerOrchestrationService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly ORCHESTRATION_CACHE_PREFIX = 'orchestration:';
  private config: OrchestrationConfig;
  private clusters: Map<string, KubernetesCluster>;
  private deployments: Map<string, KubernetesDeployment>;
  private services: Map<string, Service>;
  private configMaps: Map<string, ConfigMap>;
  private secrets: Map<string, Secret>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.clusters = new Map();
    this.deployments = new Map();
    this.services = new Map();
    this.configMaps = new Map();
    this.secrets = new Map();
    
    this.initializeDefaultCluster();
    this.initializeDefaultDeployments();
  }

  private getDefaultConfig(): OrchestrationConfig {
    return {
      enabled: true,
      clusters: ['bookreview-cluster'],
      defaultNamespace: 'bookreview',
      resourceQuotas: true,
      networkPolicies: true,
      podSecurityPolicies: true,
      monitoring: {
        metrics: true,
        logging: true,
        alerting: true,
        dashboards: true,
      },
      scaling: {
        autoScaling: true,
        horizontalPodAutoscaler: true,
        verticalPodAutoscaler: false,
        clusterAutoscaler: true,
      },
    };
  }

  private initializeDefaultCluster(): void {
    const defaultCluster: KubernetesCluster = {
      id: 'bookreview-cluster',
      name: 'BookReview Production Cluster',
      provider: 'aws',
      region: 'us-west-2',
      version: '1.27.0',
      status: 'active',
      nodes: [
        {
          id: 'node-1',
          name: 'ip-10-0-1-100.us-west-2.compute.internal',
          type: 't3.large',
          status: 'ready',
          roles: ['worker'],
          resources: {
            cpu: '2000m',
            memory: '8Gi',
            storage: '100Gi',
          },
          conditions: [
            {
              type: 'Ready',
              status: 'True',
              lastHeartbeatTime: new Date(),
              lastTransitionTime: new Date(),
              reason: 'KubeletReady',
              message: 'kubelet is posting ready status',
            },
          ],
          lastHeartbeat: new Date(),
        },
        {
          id: 'node-2',
          name: 'ip-10-0-1-101.us-west-2.compute.internal',
          type: 't3.large',
          status: 'ready',
          roles: ['worker'],
          resources: {
            cpu: '2000m',
            memory: '8Gi',
            storage: '100Gi',
          },
          conditions: [
            {
              type: 'Ready',
              status: 'True',
              lastHeartbeatTime: new Date(),
              lastTransitionTime: new Date(),
              reason: 'KubeletReady',
              message: 'kubelet is posting ready status',
            },
          ],
          lastHeartbeat: new Date(),
        },
      ],
      resources: {
        totalCPU: '4000m',
        totalMemory: '16Gi',
        totalStorage: '200Gi',
        availableCPU: '2000m',
        availableMemory: '8Gi',
        availableStorage: '100Gi',
        usagePercentage: {
          cpu: 50,
          memory: 50,
          storage: 50,
        },
      },
      networking: {
        cidr: '10.0.0.0/16',
        serviceCidr: '172.20.0.0/16',
        podCidr: '10.244.0.0/16',
        dnsService: '172.20.0.10',
        loadBalancer: 'aws',
        ingressController: 'nginx',
      },
      security: {
        rbacEnabled: true,
        networkPolicyEnabled: true,
        podSecurityPolicies: true,
        secretsEncryption: true,
        auditLogging: true,
      },
      metadata: {
        environment: 'production',
        team: 'platform',
        costCenter: 'bookreview-platform',
      },
    };

    this.clusters.set('bookreview-cluster', defaultCluster);
  }

  private initializeDefaultDeployments(): void {
    const defaultDeployment: KubernetesDeployment = {
      id: 'bookreview-backend',
      name: 'bookreview-backend',
      namespace: 'bookreview',
      replicas: 3,
      availableReplicas: 3,
      readyReplicas: 3,
      updatedReplicas: 3,
      status: 'running',
      strategy: 'rolling',
      image: 'bookreview/backend:latest',
      version: '1.0.0',
      resources: {
        requests: {
          cpu: '500m',
          memory: '1Gi',
        },
        limits: {
          cpu: '1000m',
          memory: '2Gi',
        },
      },
      healthCheck: {
        livenessProbe: {
          endpoint: '/health',
          initialDelaySeconds: 30,
          periodSeconds: 10,
          timeoutSeconds: 5,
          failureThreshold: 3,
        },
        readinessProbe: {
          endpoint: '/ready',
          initialDelaySeconds: 5,
          periodSeconds: 5,
          timeoutSeconds: 3,
          failureThreshold: 3,
        },
      },
      scaling: {
        minReplicas: 2,
        maxReplicas: 10,
        targetCPUUtilizationPercentage: 70,
        targetMemoryUtilizationPercentage: 80,
        scaleUpBehavior: {
          stabilizationWindowSeconds: 60,
          policies: [
            {
              type: 'pods',
              value: 2,
              periodSeconds: 60,
            },
          ],
        },
        scaleDownBehavior: {
          stabilizationWindowSeconds: 300,
          policies: [
            {
              type: 'pods',
              value: 1,
              periodSeconds: 300,
            },
          ],
        },
      },
      networking: {
        ports: [
          {
            name: 'http',
            port: 80,
            targetPort: 3000,
            protocol: 'TCP',
          },
        ],
        serviceType: 'ClusterIP',
        ingress: [
          {
            host: 'api.bookreview.com',
            path: '/',
            pathType: 'Prefix',
            backend: {
              serviceName: 'bookreview-backend-service',
              servicePort: 80,
            },
            tls: {
              secretName: 'bookreview-tls',
              hosts: ['api.bookreview.com'],
            },
          },
        ],
        networkPolicies: [
          {
            name: 'bookreview-backend-policy',
            policyTypes: ['Ingress', 'Egress'],
            ingress: [
              {
                ports: [
                  {
                    name: 'http',
                    port: 80,
                    targetPort: 3000,
                    protocol: 'TCP',
                  },
                ],
                from: [
                  {
                    namespaceSelector: {
                      'kubernetes.io/metadata.name': 'bookreview',
                    },
                  },
                ],
                to: [],
              },
            ],
            egress: [
              {
                ports: [
                  {
                    name: 'https',
                    port: 443,
                    targetPort: 443,
                    protocol: 'TCP',
                  },
                ],
                from: [],
                to: [
                  {
                    ipBlock: {
                      cidr: '0.0.0.0/0',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
      secrets: ['bookreview-db-secret', 'bookreview-redis-secret'],
      configMaps: ['bookreview-config'],
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: {
        application: 'bookreview-backend',
        environment: 'production',
        team: 'backend',
      },
    };

    this.deployments.set('bookreview-backend', defaultDeployment);

    // Create associated service
    const defaultService: Service = {
      id: 'bookreview-backend-service',
      name: 'bookreview-backend-service',
      namespace: 'bookreview',
      type: 'ClusterIP',
      clusterIP: '172.20.1.100',
      externalIPs: [],
      ports: [
        {
          name: 'http',
          port: 80,
          targetPort: 3000,
          protocol: 'TCP',
        },
      ],
      selector: {
        app: 'bookreview-backend',
      },
      status: 'active',
      createdAt: new Date(),
      metadata: {
        application: 'bookreview-backend',
      },
    };

    this.services.set('bookreview-backend-service', defaultService);

    // Create config map
    const defaultConfigMap: ConfigMap = {
      id: 'bookreview-config',
      name: 'bookreview-config',
      namespace: 'bookreview',
      data: {
        NODE_ENV: 'production',
        LOG_LEVEL: 'info',
        API_VERSION: 'v1',
        CORS_ORIGIN: 'https://bookreview.com',
      },
      immutable: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.configMaps.set('bookreview-config', defaultConfigMap);

    // Create secret
    const defaultSecret: Secret = {
      id: 'bookreview-db-secret',
      name: 'bookreview-db-secret',
      namespace: 'bookreview',
      type: 'Opaque',
      data: {
        DATABASE_URL: 'postgresql://user:password@db.bookreview.svc.cluster.local:5432/bookreview',
        REDIS_URL: 'redis://redis.bookreview.svc.cluster.local:6379',
        JWT_SECRET: 'your-super-secret-jwt-key',
      },
      immutable: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.secrets.set('bookreview-db-secret', defaultSecret);
  }

  /**
   * Get cluster information
   */
  async getCluster(clusterId: string): Promise<KubernetesCluster | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`${this.ORCHESTRATION_CACHE_PREFIX}cluster:${clusterId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const cluster = this.clusters.get(clusterId);
      if (cluster) {
        await this.cacheCluster(cluster);
      }

      return cluster || null;
    } catch (error) {
      logger.error('Error getting cluster:', error);
      return null;
    }
  }

  /**
   * Get all clusters
   */
  async getAllClusters(): Promise<KubernetesCluster[]> {
    try {
      const cacheKey = `${this.ORCHESTRATION_CACHE_PREFIX}all_clusters`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const clusters = Array.from(this.clusters.values());
      
      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(clusters), this.CACHE_TTL);

      return clusters;
    } catch (error) {
      logger.error('Error getting all clusters:', error);
      return [];
    }
  }

  /**
   * Get deployment by ID
   */
  async getDeployment(deploymentId: string): Promise<KubernetesDeployment | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`${this.ORCHESTRATION_CACHE_PREFIX}deployment:${deploymentId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const deployment = this.deployments.get(deploymentId);
      if (deployment) {
        await this.cacheDeployment(deployment);
      }

      return deployment || null;
    } catch (error) {
      logger.error('Error getting deployment:', error);
      return null;
    }
  }

  /**
   * Get all deployments
   */
  async getAllDeployments(): Promise<KubernetesDeployment[]> {
    try {
      const cacheKey = `${this.ORCHESTRATION_CACHE_PREFIX}all_deployments`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const deployments = Array.from(this.deployments.values());
      
      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(deployments), this.CACHE_TTL);

      return deployments;
    } catch (error) {
      logger.error('Error getting all deployments:', error);
      return [];
    }
  }

  /**
   * Scale deployment
   */
  async scaleDeployment(deploymentId: string, replicas: number): Promise<KubernetesDeployment> {
    try {
      const deployment = this.deployments.get(deploymentId);
      if (!deployment) {
        throw new Error(`Deployment not found: ${deploymentId}`);
      }

      if (replicas < deployment.scaling.minReplicas || replicas > deployment.scaling.maxReplicas) {
        throw new Error(`Replicas must be between ${deployment.scaling.minReplicas} and ${deployment.scaling.maxReplicas}`);
      }

      // Update deployment
      deployment.replicas = replicas;
      deployment.status = 'scaling';
      deployment.updatedAt = new Date();

      // Simulate scaling process
      setTimeout(async () => {
        try {
          deployment.availableReplicas = replicas;
          deployment.readyReplicas = replicas;
          deployment.updatedReplicas = replicas;
          deployment.status = 'running';
          deployment.updatedAt = new Date();

          this.deployments.set(deployment.id, deployment);
          await this.cacheDeployment(deployment);

          // Emit scaling completed event
          this.emit('deploymentScaled', {
            deploymentId: deployment.id,
            name: deployment.name,
            replicas,
            timestamp: new Date(),
          });
        } catch (error) {
          logger.error(`Error completing deployment scaling ${deploymentId}:`, error);
        }
      }, 3000); // Simulate 3-second scaling

      this.deployments.set(deployment.id, deployment);
      await this.cacheDeployment(deployment);

      // Emit scaling started event
      this.emit('deploymentScaling', {
        deploymentId: deployment.id,
        name: deployment.name,
        targetReplicas: replicas,
        timestamp: new Date(),
      });

      logger.info(`Scaling deployment ${deployment.name} to ${replicas} replicas`);
      return deployment;
    } catch (error) {
      logger.error('Error scaling deployment:', error);
      throw error;
    }
  }

  /**
   * Update deployment
   */
  async updateDeployment(deploymentId: string, updates: Partial<KubernetesDeployment>): Promise<KubernetesDeployment> {
    try {
      const deployment = this.deployments.get(deploymentId);
      if (!deployment) {
        throw new Error(`Deployment not found: ${deploymentId}`);
      }

      // Update deployment
      Object.assign(deployment, updates);
      deployment.updatedAt = new Date();

      this.deployments.set(deployment.id, deployment);
      await this.cacheDeployment(deployment);

      // Emit deployment updated event
      this.emit('deploymentUpdated', {
        deploymentId: deployment.id,
        name: deployment.name,
        updates: Object.keys(updates),
        timestamp: new Date(),
      });

      logger.info(`Updated deployment ${deployment.name}`);
      return deployment;
    } catch (error) {
      logger.error('Error updating deployment:', error);
      throw error;
    }
  }

  /**
   * Get cluster metrics
   */
  async getClusterMetrics(clusterId: string): Promise<ClusterMetrics | null> {
    try {
      const cacheKey = `${this.ORCHESTRATION_CACHE_PREFIX}metrics:${clusterId}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const cluster = this.clusters.get(clusterId);
      if (!cluster) {
        return null;
      }

      // Generate mock metrics
      const metrics: ClusterMetrics = {
        clusterId,
        timestamp: new Date(),
        nodeMetrics: cluster.nodes.map(node => ({
          nodeName: node.name,
          cpuUsage: Math.random() * 100,
          memoryUsage: Math.random() * 100,
          storageUsage: Math.random() * 100,
          networkIn: Math.random() * 1000,
          networkOut: Math.random() * 1000,
          podCount: Math.floor(Math.random() * 20) + 1,
        })),
        podMetrics: Array.from(this.deployments.values()).map(deployment => ({
          podName: `${deployment.name}-pod`,
          namespace: deployment.namespace,
          cpuUsage: Math.random() * 100,
          memoryUsage: Math.random() * 100,
          networkIn: Math.random() * 100,
          networkOut: Math.random() * 100,
          status: deployment.status,
        })),
        resourceUsage: {
          cpu: {
            total: 4000,
            used: 2000,
            available: 2000,
            percentage: 50,
          },
          memory: {
            total: 16 * 1024 * 1024 * 1024, // 16Gi in bytes
            used: 8 * 1024 * 1024 * 1024, // 8Gi in bytes
            available: 8 * 1024 * 1024 * 1024, // 8Gi in bytes
            percentage: 50,
          },
          storage: {
            total: 200 * 1024 * 1024 * 1024, // 200Gi in bytes
            used: 100 * 1024 * 1024 * 1024, // 100Gi in bytes
            available: 100 * 1024 * 1024 * 1024, // 100Gi in bytes
            percentage: 50,
          },
        },
        performance: {
          averageResponseTime: 150,
          throughput: 1000,
          errorRate: 0.5,
          availability: 99.9,
          latencyPercentiles: {
            p50: 100,
            p90: 200,
            p95: 300,
            p99: 500,
          },
        },
      };

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(metrics), this.CACHE_TTL);

      return metrics;
    } catch (error) {
      logger.error('Error getting cluster metrics:', error);
      return null;
    }
  }

  /**
   * Get service by ID
   */
  async getService(serviceId: string): Promise<Service | null> {
    try {
      const service = this.services.get(serviceId);
      return service || null;
    } catch (error) {
      logger.error('Error getting service:', error);
      return null;
    }
  }

  /**
   * Get config map by ID
   */
  async getConfigMap(configMapId: string): Promise<ConfigMap | null> {
    try {
      const configMap = this.configMaps.get(configMapId);
      return configMap || null;
    } catch (error) {
      logger.error('Error getting config map:', error);
      return null;
    }
  }

  /**
   * Get secret by ID
   */
  async getSecret(secretId: string): Promise<Secret | null> {
    try {
      const secret = this.secrets.get(secretId);
      return secret || null;
    } catch (error) {
      logger.error('Error getting secret:', error);
      return null;
    }
  }

  // Private helper methods
  private async cacheCluster(cluster: KubernetesCluster): Promise<void> {
    try {
      await redisManager.set(
        `${this.ORCHESTRATION_CACHE_PREFIX}cluster:${cluster.id}`,
        JSON.stringify(cluster),
        this.CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching cluster:', error);
    }
  }

  private async cacheDeployment(deployment: KubernetesDeployment): Promise<void> {
    try {
      await redisManager.set(
        `${this.ORCHESTRATION_CACHE_PREFIX}deployment:${deployment.id}`,
        JSON.stringify(deployment),
        this.CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching deployment:', error);
    }
  }

  /**
   * Clear container orchestration service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.ORCHESTRATION_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} container orchestration service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing container orchestration service cache:', error);
    }
  }
}

export const containerOrchestrationService = new ContainerOrchestrationService();
export default containerOrchestrationService;
