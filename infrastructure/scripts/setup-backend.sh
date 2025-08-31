#!/bin/bash

# Book Review Platform - Backend Infrastructure Setup Script
# This script sets up the backend infrastructure using Terraform

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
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

# Check if required tools are installed
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    if ! command -v terraform &> /dev/null; then
        print_error "Terraform is not installed. Please install Terraform first."
        exit 1
    fi
    
    if ! command -v aws &> /dev/null; then
        print_error "AWS CLI is not installed. Please install AWS CLI first."
        exit 1
    fi
    
    if ! aws sts get-caller-identity &> /dev/null; then
        print_error "AWS credentials are not configured. Please run 'aws configure' first."
        exit 1
    fi
    
    print_status "Prerequisites check passed!"
}

# Setup S3 backend for Terraform state
setup_backend() {
    print_status "Setting up S3 backend for Terraform state..."
    
    BUCKET_NAME="book-review-terraform-state-$(aws sts get-caller-identity --query Account --output text)"
    REGION="us-east-1"
    
    # Create S3 bucket if it doesn't exist
    if ! aws s3 ls "s3://$BUCKET_NAME" &> /dev/null; then
        print_status "Creating S3 bucket: $BUCKET_NAME"
        aws s3 mb "s3://$BUCKET_NAME" --region "$REGION"
        aws s3api put-bucket-versioning --bucket "$BUCKET_NAME" --versioning-configuration Status=Enabled
        aws s3api put-bucket-encryption --bucket "$BUCKET_NAME" --server-side-encryption-configuration '{
            "Rules": [
                {
                    "ApplyServerSideEncryptionByDefault": {
                        "SSEAlgorithm": "AES256"
                    }
                }
            ]
        }'
    else
        print_status "S3 bucket already exists: $BUCKET_NAME"
    fi
    
    # Create DynamoDB table for state locking if it doesn't exist
    TABLE_NAME="terraform-state-lock"
    if ! aws dynamodb describe-table --table-name "$TABLE_NAME" &> /dev/null; then
        print_status "Creating DynamoDB table: $TABLE_NAME"
        aws dynamodb create-table \
            --table-name "$TABLE_NAME" \
            --attribute-definitions AttributeName=LockID,AttributeType=S \
            --key-schema AttributeName=LockID,KeyType=HASH \
            --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 \
            --region "$REGION"
        
        # Wait for table to be active
        aws dynamodb wait table-exists --table-name "$TABLE_NAME" --region "$REGION"
    else
        print_status "DynamoDB table already exists: $TABLE_NAME"
    fi
    
    print_status "Backend setup completed!"
}

# Initialize Terraform
init_terraform() {
    print_status "Initializing Terraform..."
    
    cd infrastructure/terraform
    
    # Initialize Terraform with backend
    terraform init
    
    print_status "Terraform initialization completed!"
}

# Plan Terraform changes
plan_terraform() {
    print_status "Planning Terraform changes..."
    
    cd infrastructure/terraform
    
    # Check if terraform.tfvars exists
    if [ ! -f "terraform.tfvars" ]; then
        print_error "terraform.tfvars file not found. Please copy terraform.tfvars.example and update the values."
        exit 1
    fi
    
    # Plan the changes
    terraform plan -out=tfplan
    
    print_status "Terraform planning completed!"
}

# Apply Terraform changes
apply_terraform() {
    print_status "Applying Terraform changes..."
    
    cd infrastructure/terraform
    
    # Check if plan file exists
    if [ ! -f "tfplan" ]; then
        print_error "tfplan file not found. Please run the plan step first."
        exit 1
    fi
    
    # Apply the changes
    terraform apply tfplan
    
    print_status "Terraform application completed!"
}

# Show Terraform outputs
show_outputs() {
    print_status "Showing Terraform outputs..."
    
    cd infrastructure/terraform
    
    terraform output
    
    print_status "Outputs displayed!"
}

# Main function
main() {
    print_status "Starting Book Review Platform Backend Infrastructure Setup..."
    
    # Check prerequisites
    check_prerequisites
    
    # Setup backend
    setup_backend
    
    # Initialize Terraform
    init_terraform
    
    # Plan changes
    plan_terraform
    
    # Ask for confirmation before applying
    echo
    read -p "Do you want to apply these changes? (y/N): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        # Apply changes
        apply_terraform
        
        # Show outputs
        show_outputs
        
        print_status "Infrastructure setup completed successfully!"
        print_status "You can now deploy your applications using the deployment pipeline."
    else
        print_warning "Changes not applied. You can run this script again to apply the changes."
    fi
}

# Run main function
main "$@"
