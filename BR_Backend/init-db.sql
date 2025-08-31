-- Initialize database for Book Review Platform
CREATE DATABASE IF NOT EXISTS book_review_prod;

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE book_review_prod TO postgres;
