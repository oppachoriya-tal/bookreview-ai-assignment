import { PrismaClient } from '@prisma/client';
import { redisManager } from '../config/redis';
import { logger } from '../config/logger';
import { config } from '../config/environment';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface InfrastructureStack {
  id: string;
  name: string;
  description: string;
  provider: 'aws' | 'gcp' | 'azure' | 'digitalocean' | 'linode' | 'vultr';
  region: string;
  environment: 'development' | 'staging' | 'production' | 'testing';
  status: 'planning' | 'deploying' | 'deployed' | 'failed' | 'destroyed' | 'updating';
  version: string;
  terraformVersion: string;
  stateFile: string;
  variables: Record<string, any>;
  outputs: Record<string, any>;
  resources: InfrastructureResource[];
  dependencies: string[];
  tags: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
  deployedAt?: Date;
  destroyedAt?: Date;
  metadata: Record<string, any>;
}

export interface InfrastructureResource {
  id: string;
  name: string;
  type: string;
  provider: string;
  status: 'creating' | 'created' | 'updating' | 'deleting' | 'deleted' | 'failed';
  attributes: Record<string, any>;
  dependencies: string[];
  tags: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export interface TerraformConfiguration {
  id: string;
  name: string;
  description: string;
  stackId: string;
  configuration: string; // Terraform HCL configuration
  variables: Record<string, any>;
  backend: TerraformBackend;
  providers: TerraformProvider[];
  modules: TerraformModule[];
  outputs: TerraformOutput[];
  version: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TerraformBackend {
  type: 'local' | 's3' | 'gcs' | 'azure' | 'consul' | 'etcd';
  config: Record<string, any>;
}

export interface TerraformProvider {
  name: string;
  version: string;
  config: Record<string, any>;
}

export interface TerraformModule {
  name: string;
  source: string;
  version: string;
  variables: Record<string, any>;
}

export interface TerraformOutput {
  name: string;
  description: string;
  value: string;
  sensitive: boolean;
}

export interface DeploymentPlan {
  id: string;
  stackId: string;
  action: 'create' | 'update' | 'destroy' | 'refresh';
  status: 'planning' | 'planned' | 'applying' | 'completed' | 'failed';
  changes: ResourceChange[];
  summary: {
    add: number;
    change: number;
    destroy: number;
  };
  estimatedCost: {
    monthly: number;
    currency: string;
  };
  approvedBy?: string;
  approvedAt?: Date;
  startedAt: Date;
  completedAt?: Date;
  logs: string[];
  metadata: Record<string, any>;
}

export interface ResourceChange {
  resourceId: string;
  resourceName: string;
  resourceType: string;
  action: 'create' | 'update' | 'destroy' | 'no-op';
  before: Record<string, any>;
  after: Record<string, any>;
  requiresReplacement: boolean;
}

export interface CloudResource {
  id: string;
  name: string;
  type: string;
  provider: string;
  region: string;
  status: 'running' | 'stopped' | 'terminated' | 'pending' | 'failed';
  specifications: Record<string, any>;
  tags: Record<string, string>;
  cost: {
    hourly: number;
    monthly: number;
    currency: string;
  };
  metrics: ResourceMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResourceMetrics {
  cpu: number;
  memory: number;
  storage: number;
  network: {
    bytesIn: number;
    bytesOut: number;
  };
  timestamp: Date;
}

export interface CostAnalysis {
  id: string;
  stackId: string;
  period: {
    start: Date;
    end: Date;
  };
  totalCost: number;
  currency: string;
  breakdown: {
    compute: number;
    storage: number;
    network: number;
    database: number;
    other: number;
  };
  resources: Array<{
    resourceId: string;
    resourceName: string;
    cost: number;
    usage: number;
  }>;
  trends: Array<{
    date: string;
    cost: number;
    usage: number;
  }>;
  recommendations: string[];
  generatedAt: Date;
}

export interface InfrastructureConfig {
  enabled: boolean;
  providers: string[];
  defaultRegion: string;
  stateManagement: {
    backend: string;
    encryption: boolean;
    versioning: boolean;
  };
  costManagement: {
    enabled: boolean;
    alerts: boolean;
    optimization: boolean;
    reporting: boolean;
  };
  security: {
    encryption: boolean;
    accessControl: boolean;
    auditLogging: boolean;
    compliance: boolean;
  };
  monitoring: {
    enabled: boolean;
    metrics: boolean;
    logging: boolean;
    alerting: boolean;
  };
}

export class InfrastructureAsCodeService extends EventEmitter {
  private readonly CACHE_TTL = 1800; // 30 minutes
  private readonly INFRASTRUCTURE_CACHE_PREFIX = 'infrastructure:';
  private config: InfrastructureConfig;
  private stacks: Map<string, InfrastructureStack>;
  private configurations: Map<string, TerraformConfiguration>;
  private deployments: Map<string, DeploymentPlan>;
  private resources: Map<string, CloudResource>;

  constructor() {
    super();
    this.config = this.getDefaultConfig();
    this.stacks = new Map();
    this.configurations = new Map();
    this.deployments = new Map();
    this.resources = new Map();
    
    this.initializeDefaultStack();
  }

  private getDefaultConfig(): InfrastructureConfig {
    return {
      enabled: true,
      providers: ['aws'],
      defaultRegion: 'us-west-2',
      stateManagement: {
        backend: 's3',
        encryption: true,
        versioning: true,
      },
      costManagement: {
        enabled: true,
        alerts: true,
        optimization: true,
        reporting: true,
      },
      security: {
        encryption: true,
        accessControl: true,
        auditLogging: true,
        compliance: true,
      },
      monitoring: {
        enabled: true,
        metrics: true,
        logging: true,
        alerting: true,
      },
    };
  }

  private initializeDefaultStack(): void {
    const defaultStack: InfrastructureStack = {
      id: 'bookreview-production',
      name: 'BookReview Production Infrastructure',
      description: 'Production infrastructure stack for BookReview application',
      provider: 'aws',
      region: 'us-west-2',
      environment: 'production',
      status: 'deployed',
      version: '1.0.0',
      terraformVersion: '1.5.0',
      stateFile: 's3://bookreview-terraform-state/production/terraform.tfstate',
      variables: {
        environment: 'production',
        region: 'us-west-2',
        instance_type: 't3.large',
        min_size: 2,
        max_size: 10,
        desired_capacity: 3,
      },
      outputs: {
        vpc_id: 'vpc-12345678',
        subnet_ids: ['subnet-12345678', 'subnet-87654321'],
        load_balancer_dns: 'bookreview-lb-123456789.us-west-2.elb.amazonaws.com',
        rds_endpoint: 'bookreview-db.cluster-123456789.us-west-2.rds.amazonaws.com',
      },
      resources: [
        {
          id: 'vpc-12345678',
          name: 'bookreview-vpc',
          type: 'aws_vpc',
          provider: 'aws',
          status: 'created',
          attributes: {
            cidr_block: '10.0.0.0/16',
            enable_dns_hostnames: true,
            enable_dns_support: true,
          },
          dependencies: [],
          tags: {
            Name: 'bookreview-vpc',
            Environment: 'production',
            Project: 'bookreview',
          },
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
        {
          id: 'subnet-12345678',
          name: 'bookreview-subnet-public-1a',
          type: 'aws_subnet',
          provider: 'aws',
          status: 'created',
          attributes: {
            vpc_id: 'vpc-12345678',
            cidr_block: '10.0.1.0/24',
            availability_zone: 'us-west-2a',
          },
          dependencies: ['vpc-12345678'],
          tags: {
            Name: 'bookreview-subnet-public-1a',
            Environment: 'production',
            Project: 'bookreview',
          },
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
        {
          id: 'subnet-87654321',
          name: 'bookreview-subnet-public-1b',
          type: 'aws_subnet',
          provider: 'aws',
          status: 'created',
          attributes: {
            vpc_id: 'vpc-12345678',
            cidr_block: '10.0.2.0/24',
            availability_zone: 'us-west-2b',
          },
          dependencies: ['vpc-12345678'],
          tags: {
            Name: 'bookreview-subnet-public-1b',
            Environment: 'production',
            Project: 'bookreview',
          },
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ],
      dependencies: [],
      tags: {
        Environment: 'production',
        Project: 'bookreview',
        Team: 'platform',
        CostCenter: 'bookreview-platform',
      },
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      deployedAt: new Date('2024-01-01'),
      metadata: {
        createdBy: 'terraform',
        source: 'git@github.com:bookreview/infrastructure.git',
        branch: 'main',
      },
    };

    this.stacks.set('bookreview-production', defaultStack);

    // Create associated Terraform configuration
    const defaultConfig: TerraformConfiguration = {
      id: 'bookreview-production-config',
      name: 'BookReview Production Terraform Configuration',
      description: 'Terraform configuration for production infrastructure',
      stackId: 'bookreview-production',
      configuration: `
# BookReview Production Infrastructure
terraform {
  required_version = ">= 1.0.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
  
  backend "s3" {
    bucket = "bookreview-terraform-state"
    key    = "production/terraform.tfstate"
    region = "us-west-2"
    encrypt = true
  }
}

provider "aws" {
  region = var.region
  
  default_tags {
    tags = {
      Environment = var.environment
      Project     = var.project
      ManagedBy   = "terraform"
    }
  }
}

# VPC
resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true
  
  tags = {
    Name = "\${var.project}-vpc"
  }
}

# Public Subnets
resource "aws_subnet" "public" {
  count             = length(var.availability_zones)
  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 8, count.index + 1)
  availability_zone = var.availability_zones[count.index]
  
  tags = {
    Name = "\${var.project}-subnet-public-\${var.availability_zones[count.index]}"
  }
}

# Internet Gateway
resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
  
  tags = {
    Name = "\${var.project}-igw"
  }
}

# Route Table
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }
  
  tags = {
    Name = "\${var.project}-rt-public"
  }
}

# Route Table Association
resource "aws_route_table_association" "public" {
  count          = length(var.availability_zones)
  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}

# Security Group
resource "aws_security_group" "app" {
  name_prefix = "\${var.project}-app-"
  vpc_id      = aws_vpc.main.id
  
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  tags = {
    Name = "\${var.project}-sg-app"
  }
}

# Application Load Balancer
resource "aws_lb" "main" {
  name               = "\${var.project}-lb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.app.id]
  subnets            = aws_subnet.public[*].id
  
  tags = {
    Name = "\${var.project}-lb"
  }
}

# Target Group
resource "aws_lb_target_group" "main" {
  name     = "\${var.project}-tg"
  port     = 3000
  protocol = "HTTP"
  vpc_id   = aws_vpc.main.id
  
  health_check {
    enabled             = true
    healthy_threshold   = 2
    interval            = 30
    matcher             = "200"
    path                = "/health"
    port                = "traffic-port"
    protocol            = "HTTP"
    timeout             = 5
    unhealthy_threshold = 2
  }
}

# Listener
resource "aws_lb_listener" "main" {
  load_balancer_arn = aws_lb.main.arn
  port              = "80"
  protocol          = "HTTP"
  
  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.main.arn
  }
}

# Auto Scaling Group
resource "aws_autoscaling_group" "main" {
  name                = "\${var.project}-asg"
  desired_capacity    = var.desired_capacity
  max_size            = var.max_size
  min_size            = var.min_size
  target_group_arns   = [aws_lb_target_group.main.arn]
  vpc_zone_identifier = aws_subnet.public[*].id
  
  launch_template {
    id      = aws_launch_template.main.id
    version = "$Latest"
  }
  
  tag {
    key                 = "Name"
    value               = "\${var.project}-instance"
    propagate_at_launch = true
  }
}

# Launch Template
resource "aws_launch_template" "main" {
  name_prefix   = "\${var.project}-lt-"
  image_id      = var.ami_id
  instance_type = var.instance_type
  
  network_interfaces {
    associate_public_ip_address = true
    security_groups             = [aws_security_group.app.id]
  }
  
  user_data = base64encode(templatefile("\${path.module}/user-data.sh", {
    environment = var.environment
    project     = var.project
  }))
  
  tag_specifications {
    resource_type = "instance"
    tags = {
      Name = "\${var.project}-instance"
    }
  }
}

# RDS Instance
resource "aws_db_instance" "main" {
  identifier           = "\${var.project}-db"
  allocated_storage    = var.db_allocated_storage
  storage_type         = "gp3"
  engine               = "postgres"
  engine_version       = "15.4"
  instance_class       = var.db_instance_class
  db_name              = var.db_name
  username             = var.db_username
  password             = var.db_password
  parameter_group_name = "default.postgres15"
  skip_final_snapshot  = true
  
  vpc_security_group_ids = [aws_security_group.db.id]
  db_subnet_group_name   = aws_db_subnet_group.main.name
  
  tags = {
    Name = "\${var.project}-db"
  }
}

# DB Subnet Group
resource "aws_db_subnet_group" "main" {
  name       = "\${var.project}-db-subnet-group"
  subnet_ids = aws_subnet.public[*].id
  
  tags = {
    Name = "\${var.project}-db-subnet-group"
  }
}

# DB Security Group
resource "aws_security_group" "db" {
  name_prefix = "\${var.project}-db-"
  vpc_id      = aws_vpc.main.id
  
  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]
  }
  
  tags = {
    Name = "\${var.project}-sg-db"
  }
}

# ElastiCache Redis
resource "aws_elasticache_subnet_group" "main" {
  name       = "\${var.project}-redis-subnet-group"
  subnet_ids = aws_subnet.public[*].id
}

resource "aws_elasticache_cluster" "main" {
  cluster_id           = "\${var.project}-redis"
  engine               = "redis"
  node_type            = var.redis_node_type
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  port                 = 6379
  subnet_group_name    = aws_elasticache_subnet_group.main.name
  security_group_ids   = [aws_security_group.redis.id]
  
  tags = {
    Name = "\${var.project}-redis"
  }
}

# Redis Security Group
resource "aws_security_group" "redis" {
  name_prefix = "\${var.project}-redis-"
  vpc_id      = aws_vpc.main.id
  
  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]
  }
  
  tags = {
    Name = "\${var.project}-sg-redis"
  }
}

# Variables
variable "environment" {
  description = "Environment name"
  type        = string
  default     = "production"
}

variable "region" {
  description = "AWS region"
  type        = string
  default     = "us-west-2"
}

variable "project" {
  description = "Project name"
  type        = string
  default     = "bookreview"
}

variable "vpc_cidr" {
  description = "VPC CIDR block"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Availability zones"
  type        = list(string)
  default     = ["us-west-2a", "us-west-2b"]
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.large"
}

variable "desired_capacity" {
  description = "Desired capacity for Auto Scaling Group"
  type        = number
  default     = 3
}

variable "min_size" {
  description = "Minimum size for Auto Scaling Group"
  type        = number
  default     = 2
}

variable "max_size" {
  description = "Maximum size for Auto Scaling Group"
  type        = number
  default     = 10
}

variable "ami_id" {
  description = "AMI ID for EC2 instances"
  type        = string
  default     = "ami-12345678"
}

variable "db_allocated_storage" {
  description = "RDS allocated storage in GB"
  type        = number
  default     = 100
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "db_name" {
  description = "RDS database name"
  type        = string
  default     = "bookreview"
}

variable "db_username" {
  description = "RDS database username"
  type        = string
  default     = "admin"
}

variable "db_password" {
  description = "RDS database password"
  type        = string
  sensitive   = true
}

variable "redis_node_type" {
  description = "ElastiCache Redis node type"
  type        = string
  default     = "cache.t3.micro"
}

# Outputs
output "vpc_id" {
  description = "VPC ID"
  value       = aws_vpc.main.id
}

output "subnet_ids" {
  description = "Subnet IDs"
  value       = aws_subnet.public[*].id
}

output "load_balancer_dns" {
  description = "Load Balancer DNS name"
  value       = aws_lb.main.dns_name
}

output "rds_endpoint" {
  description = "RDS endpoint"
  value       = aws_db_instance.main.endpoint
}

output "redis_endpoint" {
  description = "ElastiCache Redis endpoint"
  value       = aws_elasticache_cluster.main.cache_nodes[0].address
}
      `,
      variables: {
        environment: 'production',
        region: 'us-west-2',
        project: 'bookreview',
        vpc_cidr: '10.0.0.0/16',
        availability_zones: ['us-west-2a', 'us-west-2b'],
        instance_type: 't3.large',
        desired_capacity: 3,
        min_size: 2,
        max_size: 10,
        ami_id: 'ami-12345678',
        db_allocated_storage: 100,
        db_instance_class: 'db.t3.micro',
        db_name: 'bookreview',
        db_username: 'admin',
        db_password: '${DB_PASSWORD}',
        redis_node_type: 'cache.t3.micro',
      },
      backend: {
        type: 's3',
        config: {
          bucket: 'bookreview-terraform-state',
          key: 'production/terraform.tfstate',
          region: 'us-west-2',
          encrypt: true,
        },
      },
      providers: [
        {
          name: 'aws',
          version: '~> 5.0',
          config: {
            region: 'us-west-2',
          },
        },
      ],
      modules: [],
      outputs: [
        {
          name: 'vpc_id',
          description: 'VPC ID',
          value: 'aws_vpc.main.id',
          sensitive: false,
        },
        {
          name: 'subnet_ids',
          description: 'Subnet IDs',
          value: 'aws_subnet.public[*].id',
          sensitive: false,
        },
        {
          name: 'load_balancer_dns',
          description: 'Load Balancer DNS name',
          value: 'aws_lb.main.dns_name',
          sensitive: false,
        },
        {
          name: 'rds_endpoint',
          description: 'RDS endpoint',
          value: 'aws_db_instance.main.endpoint',
          sensitive: false,
        },
      ],
      version: '1.0.0',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    this.configurations.set('bookreview-production-config', defaultConfig);
  }

  /**
   * Create new infrastructure stack
   */
  async createStack(data: Omit<InfrastructureStack, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<InfrastructureStack> {
    try {
      const stack: InfrastructureStack = {
        id: uuidv4(),
        ...data,
        status: 'planning',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.stacks.set(stack.id, stack);
      await this.cacheStack(stack);

      // Emit stack creation event
      this.emit('stackCreated', {
        stackId: stack.id,
        name: stack.name,
        provider: stack.provider,
        environment: stack.environment,
        timestamp: new Date(),
      });

      logger.info(`Created new infrastructure stack: ${stack.name} (${stack.id})`);
      return stack;
    } catch (error) {
      logger.error('Error creating infrastructure stack:', error);
      throw error;
    }
  }

  /**
   * Deploy infrastructure stack
   */
  async deployStack(stackId: string): Promise<DeploymentPlan> {
    try {
      const stack = this.stacks.get(stackId);
      if (!stack) {
        throw new Error(`Stack not found: ${stackId}`);
      }

      if (stack.status === 'deploying') {
        throw new Error(`Stack ${stackId} is already being deployed`);
      }

      // Update stack status
      stack.status = 'deploying';
      stack.updatedAt = new Date();
      this.stacks.set(stackId, stack);

      // Create deployment plan
      const deployment: DeploymentPlan = {
        id: uuidv4(),
        stackId,
        action: stack.status === 'destroyed' ? 'create' : 'update',
        status: 'planning',
        changes: [],
        summary: {
          add: 0,
          change: 0,
          destroy: 0,
        },
        estimatedCost: {
          monthly: 0,
          currency: 'USD',
        },
        startedAt: new Date(),
        logs: [],
        metadata: {
          deployedBy: 'system',
          source: 'terraform',
        },
      };

      this.deployments.set(deployment.id, deployment);

      // Simulate deployment process
      setTimeout(async () => {
        try {
          // Simulate planning phase
          deployment.status = 'planned';
          deployment.changes = [
            {
              resourceId: 'vpc-new',
              resourceName: 'bookreview-vpc',
              resourceType: 'aws_vpc',
              action: 'create',
              before: {},
              after: { cidr_block: '10.0.0.0/16' },
              requiresReplacement: false,
            },
          ];
          deployment.summary = { add: 1, change: 0, destroy: 0 };
          deployment.estimatedCost = { monthly: 150, currency: 'USD' };

          // Simulate applying phase
          deployment.status = 'applying';
          deployment.logs.push('Starting Terraform apply...');
          deployment.logs.push('Creating VPC...');
          deployment.logs.push('VPC created successfully');

          // Complete deployment
          deployment.status = 'completed';
          deployment.completedAt = new Date();
          deployment.logs.push('Deployment completed successfully');

          // Update stack status
          stack.status = 'deployed';
          stack.deployedAt = new Date();
          stack.updatedAt = new Date();

          this.stacks.set(stackId, stack);
          this.deployments.set(deployment.id, deployment);

          await this.cacheStack(stack);
          await this.cacheDeployment(deployment);

          // Emit deployment completed event
          this.emit('deploymentCompleted', {
            deploymentId: deployment.id,
            stackId: stack.id,
            stackName: stack.name,
            status: 'completed',
            timestamp: new Date(),
          });

        } catch (error) {
          logger.error(`Error completing deployment ${deployment.id}:`, error);
          
          deployment.status = 'failed';
          deployment.completedAt = new Date();
          deployment.logs.push(`Deployment failed: ${error.message}`);
          
          stack.status = 'failed';
          stack.updatedAt = new Date();
          
          this.stacks.set(stackId, stack);
          this.deployments.set(deployment.id, deployment);
        }
      }, 5000); // Simulate 5-second deployment

      // Emit deployment started event
      this.emit('deploymentStarted', {
        deploymentId: deployment.id,
        stackId: stack.id,
        stackName: stack.name,
        action: deployment.action,
        timestamp: new Date(),
      });

      logger.info(`Started deployment for stack: ${stack.name} (${stackId})`);
      return deployment;
    } catch (error) {
      logger.error('Error deploying stack:', error);
      throw error;
    }
  }

  /**
   * Get stack by ID
   */
  async getStack(stackId: string): Promise<InfrastructureStack | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`${this.INFRASTRUCTURE_CACHE_PREFIX}stack:${stackId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const stack = this.stacks.get(stackId);
      if (stack) {
        await this.cacheStack(stack);
      }

      return stack || null;
    } catch (error) {
      logger.error('Error getting stack:', error);
      return null;
    }
  }

  /**
   * Get all stacks
   */
  async getAllStacks(): Promise<InfrastructureStack[]> {
    try {
      const cacheKey = `${this.INFRASTRUCTURE_CACHE_PREFIX}all_stacks`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const stacks = Array.from(this.stacks.values());
      
      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(stacks), this.CACHE_TTL);

      return stacks;
    } catch (error) {
      logger.error('Error getting all stacks:', error);
      return [];
    }
  }

  /**
   * Get Terraform configuration
   */
  async getTerraformConfiguration(configId: string): Promise<TerraformConfiguration | null> {
    try {
      const config = this.configurations.get(configId);
      return config || null;
    } catch (error) {
      logger.error('Error getting Terraform configuration:', error);
      return null;
    }
  }

  /**
   * Get deployment plan
   */
  async getDeploymentPlan(deploymentId: string): Promise<DeploymentPlan | null> {
    try {
      // Check cache first
      const cached = await redisManager.get(`${this.INFRASTRUCTURE_CACHE_PREFIX}deployment:${deploymentId}`);
      if (cached) {
        return JSON.parse(cached);
      }

      const deployment = this.deployments.get(deploymentId);
      if (deployment) {
        await this.cacheDeployment(deployment);
      }

      return deployment || null;
    } catch (error) {
      logger.error('Error getting deployment plan:', error);
      return null;
    }
  }

  /**
   * Get cost analysis
   */
  async getCostAnalysis(stackId: string, period: { start: Date; end: Date }): Promise<CostAnalysis> {
    try {
      const cacheKey = `${this.INFRASTRUCTURE_CACHE_PREFIX}cost:${stackId}:${period.start.getTime()}:${period.end.getTime()}`;
      
      // Check cache first
      const cached = await redisManager.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Generate mock cost analysis
      const costAnalysis: CostAnalysis = {
        id: uuidv4(),
        stackId,
        period,
        totalCost: 450.75,
        currency: 'USD',
        breakdown: {
          compute: 250.50,
          storage: 75.25,
          network: 45.00,
          database: 60.00,
          other: 20.00,
        },
        resources: [
          {
            resourceId: 'vpc-12345678',
            resourceName: 'bookreview-vpc',
            cost: 0.00,
            usage: 0,
          },
          {
            resourceId: 'subnet-12345678',
            resourceName: 'bookreview-subnet-public-1a',
            cost: 0.00,
            usage: 0,
          },
          {
            resourceId: 'i-1234567890abcdef0',
            resourceName: 'bookreview-instance-1',
            cost: 125.25,
            usage: 720, // hours
          },
          {
            resourceId: 'i-0987654321fedcba0',
            resourceName: 'bookreview-instance-2',
            cost: 125.25,
            usage: 720, // hours
          },
          {
            resourceId: 'vol-1234567890abcdef0',
            resourceName: 'bookreview-ebs-1',
            cost: 25.00,
            usage: 100, // GB
          },
          {
            resourceId: 'vol-0987654321fedcba0',
            resourceName: 'bookreview-ebs-2',
            cost: 25.00,
            usage: 100, // GB
          },
          {
            resourceId: 'db-1234567890abcdef0',
            resourceName: 'bookreview-db',
            cost: 60.00,
            usage: 720, // hours
          },
        ],
        trends: [
          { date: '2024-01-01', cost: 450.75, usage: 720 },
          { date: '2024-01-02', cost: 450.75, usage: 720 },
          { date: '2024-01-03', cost: 450.75, usage: 720 },
        ],
        recommendations: [
          'Consider using Reserved Instances for predictable workloads',
          'Enable S3 Intelligent Tiering for cost optimization',
          'Use Spot Instances for non-critical workloads',
          'Implement auto-scaling to optimize resource utilization',
        ],
        generatedAt: new Date(),
      };

      // Cache result
      await redisManager.set(cacheKey, JSON.stringify(costAnalysis), this.CACHE_TTL);

      return costAnalysis;
    } catch (error) {
      logger.error('Error getting cost analysis:', error);
      throw error;
    }
  }

  // Private helper methods
  private async cacheStack(stack: InfrastructureStack): Promise<void> {
    try {
      await redisManager.set(
        `${this.INFRASTRUCTURE_CACHE_PREFIX}stack:${stack.id}`,
        JSON.stringify(stack),
        this.CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching stack:', error);
    }
  }

  private async cacheDeployment(deployment: DeploymentPlan): Promise<void> {
    try {
      await redisManager.set(
        `${this.INFRASTRUCTURE_CACHE_PREFIX}deployment:${deployment.id}`,
        JSON.stringify(deployment),
        this.CACHE_TTL
      );
    } catch (error) {
      logger.error('Error caching deployment:', error);
    }
  }

  /**
   * Clear infrastructure as code service cache
   */
  async clearCache(): Promise<void> {
    try {
      const keys = await redisManager.keys(`${this.INFRASTRUCTURE_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => redisManager.del(key)));
        logger.info(`Cleared ${keys.length} infrastructure as code service cache keys`);
      }
    } catch (error) {
      logger.error('Error clearing infrastructure as code service cache:', error);
    }
  }
}

export const infrastructureAsCodeService = new InfrastructureAsCodeService();
export default infrastructureAsCodeService;
