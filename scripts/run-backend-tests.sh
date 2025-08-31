#!/bin/bash

# Book Review - Backend Test Runner Script
# This script runs backend tests from the root directory

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/BR_Backend"

# Function to print colored output
print_status() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# Function to print header
print_header() {
    echo -e "\n${BLUE}================================${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}================================${NC}\n"
}

# Function to check if backend directory exists
check_backend() {
    if [ ! -d "$BACKEND_DIR" ]; then
        print_status "$RED" "Error: Backend directory not found at $BACKEND_DIR"
        exit 1
    fi
    
    if [ ! -f "$BACKEND_DIR/package.json" ]; then
        print_status "$RED" "Error: Backend package.json not found"
        exit 1
    fi
}

# Function to run tests with Docker
run_tests_docker() {
    print_header "Running Backend Tests with Docker"
    
    cd "$BACKEND_DIR"
    
    # Check if Docker is available
    if ! command -v docker >/dev/null 2>&1; then
        print_status "$RED" "Error: Docker is required for this operation"
        exit 1
    fi
    
    # Build and run test containers
    print_status "$BLUE" "Building test containers..."
    docker-compose -f docker-compose.test.yml build
    
    print_status "$BLUE" "Starting test services..."
    docker-compose -f docker-compose.test.yml up --abort-on-container-exit
    
    # Get test results
    if [ -d "test-results" ]; then
        print_status "$GREEN" "✓ Tests completed. Results available in test-results/"
    fi
    
    if [ -d "coverage" ]; then
        print_status "$GREEN" "✓ Coverage report available in coverage/"
        print_status "$BLUE" "View coverage at: http://localhost:8080"
    fi
    
    # Clean up
    print_status "$BLUE" "Cleaning up test containers..."
    docker-compose -f docker-compose.test.yml down -v
    
    cd "$PROJECT_ROOT"
}

# Function to run tests locally
run_tests_local() {
    print_header "Running Backend Tests Locally"
    
    cd "$BACKEND_DIR"
    
    # Check if Node.js is available
    if ! command -v node >/dev/null 2>&1; then
        print_status "$RED" "Error: Node.js is required for local testing"
        exit 1
    fi
    
    # Install dependencies if needed
    if [ ! -d "node_modules" ]; then
        print_status "$BLUE" "Installing dependencies..."
        npm install
    fi
    
    # Run tests
    print_status "$BLUE" "Running tests..."
    npm run test:coverage
    
    cd "$PROJECT_ROOT"
}

# Function to run specific test categories
run_test_category() {
    local category=$1
    
    print_header "Running $category Tests"
    
    cd "$BACKEND_DIR"
    
    case $category in
        unit)
            npm run test:unit
            ;;
        middleware)
            npm run test:middleware
            ;;
        services)
            npm run test:services
            ;;
        routes)
            npm run test:routes
            ;;
        integration)
            npm run test:integration
            ;;
        e2e)
            npm run test:e2e
            ;;
        *)
            print_status "$RED" "Unknown test category: $category"
            exit 1
            ;;
    esac
    
    cd "$PROJECT_ROOT"
}

# Function to run tests with database
run_tests_with_db() {
    print_header "Running Backend Tests with Database"
    
    cd "$BACKEND_DIR"
    
    # Check if Docker is available
    if ! command -v docker >/dev/null 2>&1; then
        print_status "$RED" "Error: Docker is required for database tests"
        exit 1
    fi
    
    # Start only database services
    print_status "$BLUE" "Starting test database services..."
    docker-compose -f docker-compose.test.yml up -d postgres_test redis_test
    
    # Wait for services to be ready
    print_status "$BLUE" "Waiting for services to be ready..."
    sleep 15
    
    # Run tests
    print_status "$BLUE" "Running tests with database..."
    npm run test:integration
    
    # Stop services
    print_status "$BLUE" "Stopping test services..."
    docker-compose -f docker-compose.test.yml down
    
    cd "$PROJECT_ROOT"
}

# Function to show test coverage
show_coverage() {
    print_header "Test Coverage Report"
    
    cd "$BACKEND_DIR"
    
    if [ -d "coverage" ]; then
        print_status "$GREEN" "Coverage report found!"
        print_status "$BLUE" "HTML Report: $BACKEND_DIR/coverage/lcov-report/index.html"
        print_status "$BLUE" "LCOV Report: $BACKEND_DIR/coverage/lcov.info"
        
        # Show summary if available
        if [ -f "coverage/coverage-summary.json" ]; then
            print_status "$BLUE" "Coverage Summary:"
            cat coverage/coverage-summary.json | jq '.total' 2>/dev/null || echo "Install jq for better formatting"
        fi
    else
        print_status "$YELLOW" "No coverage report found. Run tests first."
    fi
    
    cd "$PROJECT_ROOT"
}

# Function to clean test artifacts
clean_test_artifacts() {
    print_header "Cleaning Test Artifacts"
    
    cd "$BACKEND_DIR"
    
    # Remove test directories
    local dirs_to_clean=("coverage" "test-results" "logs" "dist-test" ".jest-cache")
    
    for dir in "${dirs_to_clean[@]}"; do
        if [ -d "$dir" ]; then
            print_status "$BLUE" "Removing $dir..."
            rm -rf "$dir"
        fi
    done
    
    # Clean Docker test containers
    if command -v docker >/dev/null 2>&1; then
        print_status "$BLUE" "Cleaning Docker test containers..."
        docker-compose -f docker-compose.test.yml down -v 2>/dev/null || true
        
        # Remove test images
        docker rmi book_review_backend_test 2>/dev/null || true
        docker rmi book_review_postgres_test 2>/dev/null || true
        docker rmi book_review_redis_test 2>/dev/null || true
    fi
    
    print_status "$GREEN" "✓ Test artifacts cleaned"
    
    cd "$PROJECT_ROOT"
}

# Function to show help
show_help() {
    echo "Book Review - Backend Test Runner"
    echo ""
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  --docker              Run tests with Docker (recommended)"
    echo "  --local               Run tests locally (requires Node.js)"
    echo "  --with-db             Run tests with database (requires Docker)"
    echo "  --category <type>     Run specific test category"
    echo "                        (unit, middleware, services, routes, integration, e2e)"
    echo "  --coverage            Show test coverage report"
    echo "  --clean               Clean test artifacts"
    echo "  --help                Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 --docker           # Run all tests with Docker"
    echo "  $0 --local            # Run all tests locally"
    echo "  $0 --category unit    # Run unit tests only"
    echo "  $0 --with-db          # Run tests with database"
    echo "  $0 --coverage         # Show coverage report"
    echo "  $0 --clean            # Clean test artifacts"
}

# Main execution
main() {
    # Check backend directory
    check_backend
    
    # Parse command line arguments
    case "${1:-}" in
        --docker)
            run_tests_docker
            ;;
        --local)
            run_tests_local
            ;;
        --with-db)
            run_tests_with_db
            ;;
        --category)
            if [ -z "$2" ]; then
                print_status "$RED" "Error: Test category is required"
                echo "Usage: $0 --category <type>"
                exit 1
            fi
            run_test_category "$2"
            ;;
        --coverage)
            show_coverage
            ;;
        --clean)
            clean_test_artifacts
            ;;
        --help|*)
            show_help
            exit 0
            ;;
    esac
    
    print_status "$GREEN" "\n🎉 Backend test operation completed!"
}

# Run main function with all arguments
main "$@"
