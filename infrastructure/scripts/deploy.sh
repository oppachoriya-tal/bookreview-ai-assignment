#!/bin/bash

# Book Review Platform - Application Deployment Script
# This script deploys the frontend and backend applications to ECS

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}[HEADER]${NC} $1"
}

# Default values
ENVIRONMENT="dev"
SERVICE="both"
AWS_REGION="us-east-1"
FORCE_DEPLOY=false

# Function to show usage
show_usage() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  -e, --environment ENV    Environment to deploy to (dev, staging, prod) [default: dev]"
    echo "  -s, --service SERVICE    Service to deploy (backend, frontend, both) [default: both]"
    echo "  -r, --region REGION      AWS region [default: us-east-1]"
    echo "  -f, --force              Force deployment without confirmation"
    echo "  -h, --help               Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0                                    # Deploy both services to dev environment"
    echo "  $0 -e staging -s backend             # Deploy only backend to staging"
    echo "  $0 -e prod -s frontend -f            # Deploy frontend to prod without confirmation"
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -e|--environment)
            ENVIRONMENT="$2"
            shift 2
            ;;
        -s|--service)
            SERVICE="$2"
            shift 2
            ;;
        -r|--region)
            AWS_REGION="$2"
            shift 2
            ;;
        -f|--force)
            FORCE_DEPLOY=true
            shift
            ;;
        -h|--help)
            show_usage
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            show_usage
            exit 1
            ;;
    esac
done

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(dev|staging|prod)$ ]]; then
    print_error "Invalid environment: $ENVIRONMENT. Must be dev, staging, or prod."
    exit 1
fi

# Validate service
if [[ ! "$SERVICE" =~ ^(backend|frontend|both)$ ]]; then
    print_error "Invalid service: $SERVICE. Must be backend, frontend, or both."
    exit 1
fi

# Check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    if ! command -v aws &> /dev/null; then
        print_error "AWS CLI is not installed. Please install AWS CLI first."
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    if ! aws sts get-caller-identity &> /dev/null; then
        print_error "AWS credentials are not configured. Please run 'aws configure' first."
        exit 1
    fi
    
    print_status "Prerequisites check passed!"
}

# Get AWS account ID
get_account_id() {
    ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    ECR_REGISTRY="$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com"
    print_status "Using ECR registry: $ECR_REGISTRY"
}

# Login to ECR
login_ecr() {
    print_status "Logging in to Amazon ECR..."
    aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$ECR_REGISTRY"
}

# Build and push Docker images
build_and_push_images() {
    print_status "Building and pushing Docker images..."
    
    if [[ "$SERVICE" == "backend" || "$SERVICE" == "both" ]]; then
        print_status "Building backend image..."
        cd BR_Backend
        
        # Build image
        docker build -t "book-review-backend:latest" .
        
        # Tag and push to ECR
        docker tag "book-review-backend:latest" "$ECR_REGISTRY/book-review-backend:latest"
        docker tag "book-review-backend:latest" "$ECR_REGISTRY/book-review-backend:$ENVIRONMENT"
        docker tag "book-review-backend:latest" "$ECR_REGISTRY/book-review-backend:$(git rev-parse --short HEAD)"
        
        docker push "$ECR_REGISTRY/book-review-backend:latest"
        docker push "$ECR_REGISTRY/book-review-backend:$ENVIRONMENT"
        docker push "$ECR_REGISTRY/book-review-backend:$(git rev-parse --short HEAD)"
        
        cd ..
        print_status "Backend image built and pushed successfully!"
    fi
    
    if [[ "$SERVICE" == "frontend" || "$SERVICE" == "both" ]]; then
        print_status "Building frontend image..."
        cd BR_Frontend
        
        # Build image
        docker build -t "book-review-frontend:latest" .
        
        # Tag and push to ECR
        docker tag "book-review-frontend:latest" "$ECR_REGISTRY/book-review-frontend:latest"
        docker tag "book-review-frontend:latest" "$ECR_REGISTRY/book-review-frontend:$ENVIRONMENT"
        docker tag "book-review-frontend:latest" "$ECR_REGISTRY/book-review-frontend:$(git rev-parse --short HEAD)"
        
        docker push "$ECR_REGISTRY/book-review-frontend:latest"
        docker push "$ECR_REGISTRY/book-review-frontend:$ENVIRONMENT"
        docker push "$ECR_REGISTRY/book-review-frontend:$(git rev-parse --short HEAD)"
        
        cd ..
        print_status "Frontend image built and pushed successfully!"
    fi
}

# Update ECS services
update_ecs_services() {
    print_status "Updating ECS services..."
    
    CLUSTER_NAME="$ENVIRONMENT-book-review-cluster"
    
    if [[ "$SERVICE" == "backend" || "$SERVICE" == "both" ]]; then
        print_status "Updating backend service..."
        aws ecs update-service \
            --cluster "$CLUSTER_NAME" \
            --service "$ENVIRONMENT-book-review-backend" \
            --force-new-deployment \
            --region "$AWS_REGION"
    fi
    
    if [[ "$SERVICE" == "frontend" || "$SERVICE" == "both" ]]; then
        print_status "Updating frontend service..."
        aws ecs update-service \
            --cluster "$CLUSTER_NAME" \
            --service "$ENVIRONMENT-book-review-frontend" \
            --force-new-deployment \
            --region "$AWS_REGION"
    fi
}

# Wait for services to be stable
wait_for_services() {
    print_status "Waiting for services to be stable..."
    
    CLUSTER_NAME="$ENVIRONMENT-book-review-cluster"
    
    if [[ "$SERVICE" == "backend" || "$SERVICE" == "both" ]]; then
        print_status "Waiting for backend service to be stable..."
        aws ecs wait services-stable \
            --cluster "$CLUSTER_NAME" \
            --services "$ENVIRONMENT-book-review-backend" \
            --region "$AWS_REGION"
        print_status "Backend service is stable!"
    fi
    
    if [[ "$SERVICE" == "frontend" || "$SERVICE" == "both" ]]; then
        print_status "Waiting for frontend service to be stable..."
        aws ecs wait services-stable \
            --cluster "$CLUSTER_NAME" \
            --services "$ENVIRONMENT-book-review-frontend" \
            --region "$AWS_REGION"
        print_status "Frontend service is stable!"
    fi
}

# Health check
health_check() {
    print_status "Performing health checks..."
    
    # Get ALB DNS name
    ALB_NAME="$ENVIRONMENT-book-review-alb"
    ALB_DNS=$(aws elbv2 describe-load-balancers \
        --names "$ALB_NAME" \
        --query 'LoadBalancers[0].DNSName' \
        --output text \
        --region "$AWS_REGION")
    
    print_status "ALB DNS: $ALB_DNS"
    
    if [[ "$SERVICE" == "backend" || "$SERVICE" == "both" ]]; then
        print_status "Checking backend health..."
        for i in {1..30}; do
            if curl -f "https://$ALB_DNS/api/health" > /dev/null 2>&1; then
                print_status "Backend health check passed!"
                break
            fi
            print_warning "Waiting for backend health check... ($i/30)"
            sleep 10
        done
    fi
    
    if [[ "$SERVICE" == "frontend" || "$SERVICE" == "both" ]]; then
        print_status "Checking frontend health..."
        for i in {1..30}; do
            if curl -f "https://$ALB_DNS/" > /dev/null 2>&1; then
                print_status "Frontend health check passed!"
                break
            fi
            print_warning "Waiting for frontend health check... ($i/30)"
            sleep 10
        done
    fi
}

# Show deployment summary
show_summary() {
    print_header "Deployment Summary"
    echo "Environment: $ENVIRONMENT"
    echo "Service: $SERVICE"
    echo "Region: $AWS_REGION"
    echo "ECR Registry: $ECR_REGISTRY"
    echo ""
    echo "Images deployed:"
    
    if [[ "$SERVICE" == "backend" || "$SERVICE" == "both" ]]; then
        echo "- Backend: $ECR_REGISTRY/book-review-backend:latest"
        echo "- Backend: $ECR_REGISTRY/book-review-backend:$ENVIRONMENT"
        echo "- Backend: $ECR_REGISTRY/book-review-backend:$(git rev-parse --short HEAD)"
    fi
    
    if [[ "$SERVICE" == "frontend" || "$SERVICE" == "both" ]]; then
        echo "- Frontend: $ECR_REGISTRY/book-review-frontend:latest"
        echo "- Frontend: $ECR_REGISTRY/book-review-frontend:$ENVIRONMENT"
        echo "- Frontend: $ECR_REGISTRY/book-review-frontend:$(git rev-parse --short HEAD)"
    fi
    
    echo ""
    print_status "Deployment completed successfully!"
}

# Main function
main() {
    print_header "Book Review Platform Application Deployment"
    echo "Environment: $ENVIRONMENT"
    echo "Service: $SERVICE"
    echo "Region: $AWS_REGION"
    echo ""
    
    if [[ "$FORCE_DEPLOY" == false ]]; then
        read -p "Do you want to continue with the deployment? (y/N): " -n 1 -r
        echo
        
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_warning "Deployment cancelled."
            exit 0
        fi
    fi
    
    # Check prerequisites
    check_prerequisites
    
    # Get AWS account ID
    get_account_id
    
    # Login to ECR
    login_ecr
    
    # Build and push images
    build_and_push_images
    
    # Update ECS services
    update_ecs_services
    
    # Wait for services to be stable
    wait_for_services
    
    # Health check
    health_check
    
    # Show summary
    show_summary
}

# Run main function
main "$@"
