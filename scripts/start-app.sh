#!/bin/bash

# Book Review Platform - Application Startup Script
# This script handles both development and production environments

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check Docker status
check_docker() {
    if ! command_exists docker; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi

    if ! docker info >/dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker first."
        exit 1
    fi

    if ! command_exists docker-compose; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi

    print_success "Docker and Docker Compose are available"
}

# Function to check environment file
check_env() {
    if [ ! -f .env ]; then
        print_warning "No .env file found. Creating from template..."
        if [ -f env.template ]; then
            cp env.template .env
            print_warning "Please edit .env file with your configuration values"
            print_warning "Press Enter to continue or Ctrl+C to exit and edit .env"
            read -r
        else
            print_error "env.template not found. Please create a .env file manually."
            exit 1
        fi
    fi

    # Source environment variables
    if [ -f .env ]; then
        export $(grep -v '^#' .env | xargs)
        print_success "Environment variables loaded"
    fi
}

# Function to setup database
setup_database() {
    print_status "Setting up database..."
    
    # Wait for PostgreSQL to be ready
    print_status "Waiting for PostgreSQL to be ready..."
    timeout=60
    counter=0
    
    while ! docker exec book-review-postgres pg_isready -U postgres >/dev/null 2>&1; do
        if [ $counter -ge $timeout ]; then
            print_error "PostgreSQL failed to start within $timeout seconds"
            exit 1
        fi
        print_status "Waiting for PostgreSQL... ($counter/$timeout)"
        sleep 2
        counter=$((counter + 2))
    done
    
    print_success "PostgreSQL is ready"
    
    # Run database migrations
    print_status "Running database migrations..."
    if docker exec book-review-backend npm run prisma:migrate:deploy; then
        print_success "Database migrations completed"
    else
        print_warning "Database migrations failed, but continuing..."
    fi
    
    # Seed database
    print_status "Seeding database..."
    if docker exec book-review-backend npm run prisma:seed; then
        print_success "Database seeding completed"
    else
        print_warning "Database seeding failed, but continuing..."
    fi
}

# Function to start development environment
start_development() {
    print_status "Starting development environment..."
    
    # Start core services
    docker-compose up -d postgres redis
    
    # Wait for services to be ready
    sleep 10
    
    # Setup database
    setup_database
    
    # Start backend in development mode
    print_status "Starting backend in development mode..."
    docker-compose up -d backend
    
    # Wait for backend to be ready
    print_status "Waiting for backend to be ready..."
    timeout=60
    counter=0
    
    while ! curl -f http://localhost:3000/health >/dev/null 2>&1; do
        if [ $counter -ge $timeout ]; then
            print_error "Backend failed to start within $timeout seconds"
            exit 1
        fi
        print_status "Waiting for backend... ($counter/$timeout)"
        sleep 2
        counter=$((counter + 2))
    done
    
    print_success "Backend is ready"
    
    # Start frontend in development mode
    print_status "Starting frontend in development mode..."
    docker-compose --profile dev up -d frontend-dev
    
    print_success "Development environment started successfully!"
    print_status "Services available at:"
    print_status "  - Frontend: http://localhost:5173"
    print_status "  - Backend API: http://localhost:3000"
    print_status "  - PostgreSQL: localhost:5432"
    print_status "  - Redis: localhost:6379"
    print_status "  - pgAdmin: http://localhost:5050"
    print_status "  - Redis Commander: http://localhost:8081"
}

# Function to start production environment
start_production() {
    print_status "Starting production environment..."
    
    # Check if production environment file exists
    if [ ! -f .env.production ]; then
        print_error "Production environment file .env.production not found"
        print_status "Please create .env.production with production values"
        exit 1
    fi
    
    # Start production services
    docker-compose -f docker-compose.prod.yml --env-file .env.production up -d
    
    print_success "Production environment started successfully!"
    print_status "Services available at:"
    print_status "  - Frontend: http://localhost:80"
    print_status "  - Backend API: http://localhost:3000"
    print_status "  - PostgreSQL: localhost:5432"
    print_status "  - Redis: localhost:6379"
    print_status "  - Prometheus: http://localhost:9090"
    print_status "  - Grafana: http://localhost:3001"
}

# Function to stop all services
stop_services() {
    print_status "Stopping all services..."
    
    # Stop development services
    docker-compose down
    
    # Stop production services if running
    if [ -f docker-compose.prod.yml ]; then
        docker-compose -f docker-compose.prod.yml down
    fi
    
    print_success "All services stopped"
}

# Function to show status
show_status() {
    print_status "Service Status:"
    echo ""
    
    # Development services
    if docker-compose ps | grep -q "Up"; then
        print_success "Development services are running:"
        docker-compose ps
    else
        print_warning "No development services are running"
    fi
    
    echo ""
    
    # Production services
    if [ -f docker-compose.prod.yml ] && docker-compose -f docker-compose.prod.yml ps | grep -q "Up"; then
        print_success "Production services are running:"
        docker-compose -f docker-compose.prod.yml ps
    else
        print_warning "No production services are running"
    fi
}

# Function to show logs
show_logs() {
    local service=${1:-"all"}
    
    if [ "$service" = "all" ]; then
        print_status "Showing logs for all services..."
        docker-compose logs -f
    else
        print_status "Showing logs for $service..."
        docker-compose logs -f "$service"
    fi
}

# Function to cleanup
cleanup() {
    print_status "Cleaning up Docker resources..."
    
    # Remove stopped containers
    docker container prune -f
    
    # Remove unused networks
    docker network prune -f
    
    # Remove unused volumes (be careful with this in production)
    if [ "$NODE_ENV" = "development" ]; then
        docker volume prune -f
    fi
    
    print_success "Cleanup completed"
}

# Function to show help
show_help() {
    echo "Book Review Platform - Application Startup Script"
    echo ""
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  dev          Start development environment (default)"
    echo "  prod         Start production environment"
    echo "  stop         Stop all services"
    echo "  restart      Restart all services"
    echo "  status       Show service status"
    echo "  logs [SERVICE] Show logs (default: all services)"
    echo "  cleanup      Clean up Docker resources"
    echo "  help         Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0              # Start development environment"
    echo "  $0 prod         # Start production environment"
    echo "  $0 logs backend # Show backend logs"
    echo "  $0 cleanup      # Clean up Docker resources"
}

# Main script logic
main() {
    local command=${1:-"dev"}
    
    case $command in
        "dev")
            print_status "Starting Book Review Platform in development mode..."
            check_docker
            check_env
            start_development
            ;;
        "prod")
            print_status "Starting Book Review Platform in production mode..."
            check_docker
            check_env
            start_production
            ;;
        "stop")
            stop_services
            ;;
        "restart")
            stop_services
            sleep 2
            main "dev"
            ;;
        "status")
            show_status
            ;;
        "logs")
            show_logs "$2"
            ;;
        "cleanup")
            cleanup
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            print_error "Unknown command: $command"
            show_help
            exit 1
            ;;
    esac
}

# Trap Ctrl+C and cleanup
trap 'print_status "Interrupted. Cleaning up..."; stop_services; exit 1' INT

# Run main function with all arguments
main "$@"
