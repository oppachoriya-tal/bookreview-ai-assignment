#!/bin/bash

# Infrastructure Verification Script for Book Review Platform
# This script verifies that all required infrastructure components are properly configured

set -e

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

# Function to check if file exists
file_exists() {
    [ -f "$1" ]
}

# Function to check if directory exists
dir_exists() {
    [ -d "$1" ]
}

# Function to verify Docker setup
verify_docker() {
    print_status "Verifying Docker setup..."
    
    if ! command_exists docker; then
        print_error "Docker is not installed"
        return 1
    fi
    
    if ! docker info >/dev/null 2>&1; then
        print_error "Docker is not running"
        return 1
    fi
    
    if ! command_exists docker-compose; then
        print_error "Docker Compose is not installed"
        return 1
    fi
    
    print_success "Docker setup verified"
    return 0
}

# Function to verify Terraform setup
verify_terraform() {
    print_status "Verifying Terraform setup..."
    
    if ! command_exists terraform; then
        print_error "Terraform is not installed"
        return 1
    fi
    
    local tf_version
    tf_version=$(terraform version -json | jq -r '.terraform_version' 2>/dev/null || echo "unknown")
    
    if [ "$tf_version" = "unknown" ]; then
        print_error "Could not determine Terraform version"
        return 1
    fi
    
    print_success "Terraform setup verified (version: $tf_version)"
    return 0
}

# Function to verify infrastructure files
verify_infrastructure_files() {
    print_status "Verifying infrastructure files..."
    
    local missing_files=()
    
    # Check Terraform files
    if ! file_exists "infrastructure/terraform/main.tf"; then
        missing_files+=("infrastructure/terraform/main.tf")
    fi
    
    if ! file_exists "infrastructure/terraform/variables.tf"; then
        missing_files+=("infrastructure/terraform/variables.tf")
    fi
    
    if ! file_exists "infrastructure/terraform/outputs.tf"; then
        missing_files+=("infrastructure/terraform/outputs.tf")
    fi
    
    # Check Terraform modules
    local required_modules=("vpc" "security" "database" "ecs" "alb" "monitoring")
    for module in "${required_modules[@]}"; do
        if ! dir_exists "infrastructure/terraform/modules/$module"; then
            missing_files+=("infrastructure/terraform/modules/$module")
        fi
    done
    
    # Check GitHub Actions workflows
    if ! file_exists "infrastructure/.github/workflows/infrastructure-pipeline.yml"; then
        missing_files+=("infrastructure/.github/workflows/infrastructure-pipeline.yml")
    fi
    
    if ! file_exists "infrastructure/.github/workflows/application-deployment.yml"; then
        missing_files+=("infrastructure/.github/workflows/application-deployment.yml")
    fi
    
    if [ ${#missing_files[@]} -eq 0 ]; then
        print_success "All infrastructure files present"
        return 0
    else
        print_error "Missing infrastructure files:"
        for file in "${missing_files[@]}"; do
            print_error "  - $file"
        done
        return 1
    fi
}

# Function to verify Docker Compose files
verify_docker_compose() {
    print_status "Verifying Docker Compose files..."
    
    local missing_files=()
    
    if ! file_exists "docker-compose.yml"; then
        missing_files+=("docker-compose.yml")
    fi
    
    if ! file_exists "docker-compose.prod.yml"; then
        missing_files+=("docker-compose.prod.yml")
    fi
    
    if [ ${#missing_files[@]} -eq 0 ]; then
        print_success "All Docker Compose files present"
        return 0
    else
        print_error "Missing Docker Compose files:"
        for file in "${missing_files[@]}"; do
            print_error "  - $file"
        done
        return 1
    fi
}

# Function to verify environment configuration
verify_environment() {
    print_status "Verifying environment configuration..."
    
    if ! file_exists "env.template"; then
        print_error "env.template not found"
        return 1
    fi
    
    if ! file_exists ".env" && ! file_exists ".env.example"; then
        print_warning "No .env file found (will be created from template)"
    fi
    
    print_success "Environment configuration verified"
    return 0
}

# Function to verify application structure
verify_application_structure() {
    print_status "Verifying application structure..."
    
    local missing_dirs=()
    
    if ! dir_exists "BR_Frontend"; then
        missing_dirs+=("BR_Frontend")
    fi
    
    if ! dir_exists "BR_Backend"; then
        missing_dirs+=("BR_Backend")
    fi
    
    if ! dir_exists "infrastructure"; then
        missing_dirs+=("infrastructure")
    fi
    
    if ! dir_exists "scripts"; then
        missing_dirs+=("scripts")
    fi
    
    if [ ${#missing_dirs[@]} -eq 0 ]; then
        print_success "Application structure verified"
        return 0
    else
        print_error "Missing application directories:"
        for dir in "${missing_dirs[@]}"; do
            print_error "  - $dir"
        done
        return 1
    fi
}

# Function to verify Terraform configuration
verify_terraform_config() {
    print_status "Verifying Terraform configuration..."
    
    cd infrastructure/terraform
    
    if ! terraform init -backend=false >/dev/null 2>&1; then
        print_error "Terraform initialization failed"
        cd - >/dev/null
        return 1
    fi
    
    if ! terraform validate >/dev/null 2>&1; then
        print_error "Terraform validation failed"
        cd - >/dev/null
        return 1
    fi
    
    cd - >/dev/null
    print_success "Terraform configuration verified"
    return 0
}

# Function to verify GitHub Actions workflows
verify_github_actions() {
    print_status "Verifying GitHub Actions workflows..."
    
    local workflows_dir="infrastructure/.github/workflows"
    local missing_workflows=()
    
    # Check required workflows
    local required_workflows=(
        "infrastructure-pipeline.yml"
        "application-deployment.yml"
    )
    
    for workflow in "${required_workflows[@]}"; do
        if ! file_exists "$workflows_dir/$workflow"; then
            missing_workflows+=("$workflow")
        fi
    done
    
    if [ ${#missing_workflows[@]} -eq 0 ]; then
        print_success "GitHub Actions workflows verified"
        return 0
    else
        print_error "Missing GitHub Actions workflows:"
        for workflow in "${missing_workflows[@]}"; do
            print_error "  - $workflow"
        done
        return 1
    fi
}

# Function to verify database setup
verify_database_setup() {
    print_status "Verifying database setup..."
    
    if ! file_exists "BR_Backend/prisma/schema.prisma"; then
        print_error "Prisma schema not found"
        return 1
    fi
    
    if ! file_exists "BR_Backend/prisma/seed.ts"; then
        print_error "Database seed file not found"
        return 1
    fi
    
    if ! file_exists "BR_Backend/prisma/init.sql"; then
        print_error "Database initialization script not found"
        return 1
    fi
    
    print_success "Database setup verified"
    return 0
}

# Function to verify testing setup
verify_testing_setup() {
    print_status "Verifying testing setup..."
    
    local missing_tests=()
    
    # Check backend tests
    if ! dir_exists "BR_Backend/src/__tests__"; then
        missing_tests+=("BR_Backend/src/__tests__")
    fi
    
    if ! file_exists "BR_Backend/jest.config.js"; then
        missing_tests+=("BR_Backend/jest.config.js")
    fi
    
    # Check frontend tests
    if ! dir_exists "BR_Frontend/src/test"; then
        missing_tests+=("BR_Frontend/src/test")
    fi
    
    if ! file_exists "BR_Frontend/jest.config.js"; then
        missing_tests+=("BR_Frontend/jest.config.js")
    fi
    
    if [ ${#missing_tests[@]} -eq 0 ]; then
        print_success "Testing setup verified"
        return 0
    else
        print_warning "Missing testing components:"
        for test in "${missing_tests[@]}"; do
            print_warning "  - $test"
        done
        return 0  # Warning, not error
    fi
}

# Function to verify monitoring setup
verify_monitoring_setup() {
    print_status "Verifying monitoring setup..."
    
    local missing_monitoring=()
    
    # Check Prometheus configuration
    if ! file_exists "monitoring/prometheus.yml"; then
        missing_monitoring+=("monitoring/prometheus.yml")
    fi
    
    # Check Grafana configuration
    if ! dir_exists "monitoring/grafana"; then
        missing_monitoring+=("monitoring/grafana")
    fi
    
    if [ ${#missing_monitoring[@]} -eq 0 ]; then
        print_success "Monitoring setup verified"
        return 0
    else
        print_warning "Missing monitoring components:"
        for component in "${missing_monitoring[@]}"; do
            print_warning "  - $component"
        done
        return 0  # Warning, not error
    fi
}

# Function to generate summary report
generate_summary() {
    local total_checks=$1
    local passed_checks=$2
    local failed_checks=$3
    local warnings=$4
    
    echo ""
    echo "=========================================="
    echo "           VERIFICATION SUMMARY            "
    echo "=========================================="
    echo "Total Checks: $total_checks"
    echo "Passed: $passed_checks"
    echo "Failed: $failed_checks"
    echo "Warnings: $warnings"
    echo ""
    
    if [ $failed_checks -eq 0 ]; then
        print_success "🎉 All critical infrastructure requirements are met!"
        print_status "Your Book Review Platform is ready for deployment."
    else
        print_error "❌ Some critical requirements are not met."
        print_status "Please fix the issues above before proceeding."
    fi
    
    if [ $warnings -gt 0 ]; then
        print_warning "⚠️  Some optional components are missing."
        print_status "These are recommended but not required for basic operation."
    fi
}

# Main verification function
main() {
    echo "🔍 Book Review Platform - Infrastructure Verification"
    echo "=================================================="
    echo ""
    
    local total_checks=0
    local passed_checks=0
    local failed_checks=0
    local warnings=0
    
    # Run all verifications
    local verifications=(
        "verify_docker"
        "verify_terraform"
        "verify_infrastructure_files"
        "verify_docker_compose"
        "verify_environment"
        "verify_application_structure"
        "verify_terraform_config"
        "verify_github_actions"
        "verify_database_setup"
        "verify_testing_setup"
        "verify_monitoring_setup"
    )
    
    for verification in "${verifications[@]}"; do
        total_checks=$((total_checks + 1))
        
        if $verification; then
            passed_checks=$((passed_checks + 1))
        else
            failed_checks=$((failed_checks + 1))
        fi
    done
    
    # Generate summary
    generate_summary $total_checks $passed_checks $failed_checks $warnings
    
    # Exit with appropriate code
    if [ $failed_checks -eq 0 ]; then
        exit 0
    else
        exit 1
    fi
}

# Run main function
main "$@"
