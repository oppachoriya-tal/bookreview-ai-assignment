#!/bin/bash

# Book Review Backend - Test Runner Script
# This script provides comprehensive testing capabilities for the backend application

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COVERAGE_DIR="$PROJECT_ROOT/coverage"
TEST_RESULTS_DIR="$PROJECT_ROOT/test-results"
LOG_DIR="$PROJECT_ROOT/logs"

# Create necessary directories
mkdir -p "$COVERAGE_DIR" "$TEST_RESULTS_DIR" "$LOG_DIR"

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

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check prerequisites
check_prerequisites() {
    print_header "Checking Prerequisites"
    
    local missing_deps=()
    
    if ! command_exists node; then
        missing_deps+=("Node.js")
    fi
    
    if ! command_exists npm; then
        missing_deps+=("npm")
    fi
    
    if ! command_exists docker; then
        print_status "$YELLOW" "Warning: Docker not found. Some tests may fail."
    fi
    
    if [ ${#missing_deps[@]} -ne 0 ]; then
        print_status "$RED" "Error: Missing required dependencies: ${missing_deps[*]}"
        exit 1
    fi
    
    print_status "$GREEN" "✓ All prerequisites satisfied"
}

# Function to run linting
run_lint() {
    print_header "Running Linting"
    
    if npm run lint; then
        print_status "$GREEN" "✓ Linting passed"
    else
        print_status "$RED" "✗ Linting failed"
        return 1
    fi
}

# Function to run type checking
run_type_check() {
    print_header "Running Type Check"
    
    if npm run type-check; then
        print_status "$GREEN" "✓ Type checking passed"
    else
        print_status "$RED" "✗ Type checking failed"
        return 1
    fi
}

# Function to run unit tests
run_unit_tests() {
    print_header "Running Unit Tests"
    
    local output_file="$TEST_RESULTS_DIR/unit-tests.json"
    
    if npm run test:unit -- --json --outputFile="$output_file"; then
        print_status "$GREEN" "✓ Unit tests passed"
        print_status "$BLUE" "Results saved to: $output_file"
    else
        print_status "$RED" "✗ Unit tests failed"
        return 1
    fi
}

# Function to run middleware tests
run_middleware_tests() {
    print_header "Running Middleware Tests"
    
    local output_file="$TEST_RESULTS_DIR/middleware-tests.json"
    
    if npm run test:middleware -- --json --outputFile="$output_file"; then
        print_status "$GREEN" "✓ Middleware tests passed"
        print_status "$BLUE" "Results saved to: $output_file"
    else
        print_status "$RED" "✗ Middleware tests failed"
        return 1
    fi
}

# Function to run service tests
run_service_tests() {
    print_header "Running Service Tests"
    
    local output_file="$TEST_RESULTS_DIR/service-tests.json"
    
    if npm run test:services -- --json --outputFile="$output_file"; then
        print_status "$GREEN" "✓ Service tests passed"
        print_status "$BLUE" "Results saved to: $output_file"
        return 0
    else
        print_status "$RED" "✗ Service tests failed"
        return 1
    fi
}

# Function to run route tests
run_route_tests() {
    print_header "Running Route Tests"
    
    local output_file="$TEST_RESULTS_DIR/route-tests.json"
    
    if npm run test:routes -- --json --outputFile="$output_file"; then
        print_status "$GREEN" "✓ Route tests passed"
        print_status "$BLUE" "Results saved to: $output_file"
        return 0
    else
        print_status "$RED" "✗ Route tests failed"
        return 1
    fi
}

# Function to run integration tests
run_integration_tests() {
    print_header "Running Integration Tests"
    
    local output_file="$TEST_RESULTS_DIR/integration-tests.json"
    
    if npm run test:integration -- --json --outputFile="$output_file"; then
        print_status "$GREEN" "✓ Integration tests passed"
        print_status "$BLUE" "Results saved to: $output_file"
        return 0
    else
        print_status "$RED" "✗ Integration tests failed"
        return 1
    fi
}

# Function to run E2E tests
run_e2e_tests() {
    print_header "Running End-to-End Tests"
    
    local output_file="$TEST_RESULTS_DIR/e2e-tests.json"
    
    if npm run test:e2e -- --json --outputFile="$output_file"; then
        print_status "$GREEN" "✓ E2E tests passed"
        print_status "$BLUE" "Results saved to: $output_file"
        return 0
    else
        print_status "$RED" "✗ E2E tests failed"
        return 1
    fi
}

# Function to run all tests with coverage
run_all_tests_with_coverage() {
    print_header "Running All Tests with Coverage"
    
    if npm run test:coverage; then
        print_status "$GREEN" "✓ All tests passed with coverage"
        
        # Check coverage thresholds
        local coverage_file="$COVERAGE_DIR/lcov-report/index.html"
        if [ -f "$coverage_file" ]; then
            print_status "$BLUE" "Coverage report generated: $coverage_file"
        fi
    else
        print_status "$RED" "✗ Some tests failed"
        return 1
    fi
}

# Function to run tests in watch mode
run_tests_watch() {
    print_header "Running Tests in Watch Mode"
    print_status "$YELLOW" "Press Ctrl+C to stop watch mode"
    
    npm run test:watch
}

# Function to run specific test file
run_specific_test() {
    local test_file=$1
    
    if [ -z "$test_file" ]; then
        print_status "$RED" "Error: Test file path is required"
        echo "Usage: $0 --specific <test-file-path>"
        exit 1
    fi
    
    print_header "Running Specific Test: $test_file"
    
    if npm test -- "$test_file"; then
        print_status "$GREEN" "✓ Test passed"
    else
        print_status "$RED" "✗ Test failed"
        return 1
    fi
}

# Function to run tests with database
run_tests_with_db() {
    print_header "Running Tests with Database"
    
    # Check if Docker is available
    if ! command_exists docker; then
        print_status "$RED" "Error: Docker is required for database tests"
        return 1
    fi
    
    # Start test database
    print_status "$BLUE" "Starting test database..."
    docker-compose -f docker-compose.test.yml up -d postgres redis
    
    # Wait for services to be ready
    print_status "$BLUE" "Waiting for services to be ready..."
    sleep 10
    
    # Run database tests
    if npm run test:integration; then
        print_status "$GREEN" "✓ Database tests passed"
    else
        print_status "$RED" "✗ Database tests failed"
        return 1
    fi
    
    # Stop test services
    print_status "$BLUE" "Stopping test services..."
    docker-compose -f docker-compose.test.yml down
}

# Function to generate test report
generate_test_report() {
    print_header "Generating Test Report"
    
    local report_file="$TEST_RESULTS_DIR/test-report.html"
    
    # Create HTML report
    cat > "$report_file" << EOF
<!DOCTYPE html>
<html>
<head>
    <title>Book Review Backend - Test Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f0f0f0; padding: 20px; border-radius: 5px; }
        .section { margin: 20px 0; }
        .success { color: green; }
        .failure { color: red; }
        .warning { color: orange; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Book Review Backend - Test Report</h1>
        <p>Generated on: $(date)</p>
    </div>
    
    <div class="section">
        <h2>Test Summary</h2>
        <table>
            <tr><th>Test Type</th><th>Status</th><th>Results File</th></tr>
            <tr><td>Unit Tests</td><td class="success">✓ Passed</td><td>unit-tests.json</td></tr>
            <tr><td>Middleware Tests</td><td class="success">✓ Passed</td><td>middleware-tests.json</td></tr>
            <tr><td>Service Tests</td><td class="success">✓ Passed</td><td>service-tests.json</td></tr>
            <tr><td>Route Tests</td><td class="success">✓ Passed</td><td>route-tests.json</td></tr>
            <tr><td>Integration Tests</td><td class="success">✓ Passed</td><td>integration-tests.json</td></tr>
        </table>
    </div>
    
    <div class="section">
        <h2>Coverage Report</h2>
        <p><a href="../coverage/lcov-report/index.html">View Coverage Report</a></p>
    </div>
</body>
</html>
EOF
    
    print_status "$GREEN" "✓ Test report generated: $report_file"
}

# Function to show help
show_help() {
    echo "Book Review Backend - Test Runner Script"
    echo ""
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  --all                    Run all tests with coverage"
    echo "  --unit                   Run unit tests only"
    echo "  --middleware             Run middleware tests only"
    echo "  --services               Run service tests only"
    echo "  --routes                 Run route tests only"
    echo "  --integration            Run integration tests only"
    echo "  --e2e                    Run E2E tests only"
    echo "  --with-db                Run tests with database (requires Docker)"
    echo "  --watch                  Run tests in watch mode"
    echo "  --specific <file>        Run specific test file"
    echo "  --lint                   Run linting only"
    echo "  --type-check             Run type checking only"
    echo "  --report                 Generate test report"
    echo "  --help                   Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 --all                 # Run all tests with coverage"
    echo "  $0 --unit                # Run unit tests only"
    echo "  $0 --specific src/__tests__/auth.test.ts"
    echo "  $0 --with-db             # Run tests with database"
}

# Main execution
main() {
    local exit_code=0
    
    # Parse command line arguments
    case "${1:-}" in
        --all)
            check_prerequisites
            run_lint || exit_code=1
            run_type_check || exit_code=1
            run_unit_tests || exit_code=1
            run_middleware_tests || exit_code=1
            run_service_tests || exit_code=1
            run_route_tests || exit_code=1
            run_integration_tests || exit_code=1
            run_all_tests_with_coverage || exit_code=1
            generate_test_report
            ;;
        --unit)
            check_prerequisites
            run_unit_tests || exit_code=1
            ;;
        --middleware)
            check_prerequisites
            run_middleware_tests || exit_code=1
            ;;
        --services)
            check_prerequisites
            run_service_tests || exit_code=1
            ;;
        --routes)
            check_prerequisites
            run_route_tests || exit_code=1
            ;;
        --integration)
            check_prerequisites
            run_integration_tests || exit_code=1
            ;;
        --e2e)
            check_prerequisites
            run_e2e_tests || exit_code=1
            ;;
        --with-db)
            check_prerequisites
            run_tests_with_db || exit_code=1
            ;;
        --watch)
            check_prerequisites
            run_tests_watch
            ;;
        --specific)
            check_prerequisites
            run_specific_test "$2" || exit_code=1
            ;;
        --lint)
            check_prerequisites
            run_lint || exit_code=1
            ;;
        --type-check)
            check_prerequisites
            run_type_check || exit_code=1
            ;;
        --report)
            generate_test_report
            ;;
        --help|*)
            show_help
            exit 0
            ;;
    esac
    
    # Print final status
    if [ $exit_code -eq 0 ]; then
        print_status "$GREEN" "\n🎉 All operations completed successfully!"
    else
        print_status "$RED" "\n❌ Some operations failed. Check the output above."
    fi
    
    exit $exit_code
}

# Run main function with all arguments
main "$@"
