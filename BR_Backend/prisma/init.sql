-- Book Review Platform Database Initialization
-- This script creates the database and initial seed data

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS book_review;

-- Connect to the database
\c book_review;

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create initial tables (if not using Prisma migrations)
-- Note: Prisma will handle table creation in production

-- Insert initial seed data
-- Users
INSERT INTO "User" (id, email, username, name, bio, avatarUrl, location, isVerified, isPremium, createdAt, updatedAt) VALUES
('seed-user-1', 'john.doe@example.com', 'johndoe', 'John Doe', 'Passionate reader and book reviewer', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face', 'New York, NY', true, true, NOW(), NOW()),
('seed-user-2', 'sarah.wilson@example.com', 'sarahwilson', 'Sarah Wilson', 'Academic researcher and book lover', 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face', 'Boston, MA', true, false, NOW(), NOW()),
('seed-user-3', 'mike.chen@example.com', 'mikechen', 'Mike Chen', 'Tech enthusiast and avid reader', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face', 'San Francisco, CA', true, true, NOW(), NOW());

-- Categories
INSERT INTO "Category" (id, name, description, icon, createdAt, updatedAt) VALUES
('seed-cat-1', 'Fiction', 'Fictional literature and novels', '📚', NOW(), NOW()),
('seed-cat-2', 'Non-Fiction', 'Non-fictional literature and reference', '📖', NOW(), NOW()),
('seed-cat-3', 'Science Fiction', 'Science fiction and fantasy', '🚀', NOW(), NOW()),
('seed-cat-4', 'Mystery', 'Mystery and thriller novels', '🔍', NOW(), NOW()),
('seed-cat-5', 'Biography', 'Biographies and memoirs', '👤', NOW(), NOW());

-- Books
INSERT INTO "Book" (id, title, author, isbn, description, coverImage, publishedDate, pageCount, language, categoryId, createdAt, updatedAt) VALUES
('seed-book-1', 'The Great Gatsby', 'F. Scott Fitzgerald', '978-0743273565', 'A story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan', 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=300&h=400&fit=crop', '1925-04-10', 180, 'English', 'seed-cat-1', NOW(), NOW()),
('seed-book-2', 'To Kill a Mockingbird', 'Harper Lee', '978-0446310789', 'The story of young Scout Finch and her father Atticus in a racially divided Alabama town', 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&h=400&fit=crop', '1960-07-11', 281, 'English', 'seed-cat-1', NOW(), NOW()),
('seed-book-3', '1984', 'George Orwell', '978-0451524935', 'A dystopian novel about totalitarianism and surveillance society', 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=300&h=400&fit=crop', '1949-06-08', 328, 'English', 'seed-cat-3', NOW(), NOW());

-- Reviews
INSERT INTO "Review" (id, bookId, userId, rating, title, content, isPublic, createdAt, updatedAt) VALUES
('seed-review-1', 'seed-book-1', 'seed-user-1', 5, 'A Masterpiece of American Literature', 'Fitzgerald''s prose is absolutely beautiful. The story captures the essence of the American Dream and its corruption.', true, NOW(), NOW()),
('seed-review-2', 'seed-book-2', 'seed-user-2', 4, 'Powerful and Timeless', 'This book remains relevant today. Lee''s storytelling is compelling and the message is important.', true, NOW(), NOW()),
('seed-review-3', 'seed-book-3', 'seed-user-3', 5, 'Disturbingly Prescient', 'Orwell''s vision of the future is eerily accurate. A must-read for understanding modern society.', true, NOW(), NOW());

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE book_review TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_email ON "User"(email);
CREATE INDEX IF NOT EXISTS idx_user_username ON "User"(username);
CREATE INDEX IF NOT EXISTS idx_book_title ON "Book"(title);
CREATE INDEX IF NOT EXISTS idx_book_author ON "Book"(author);
CREATE INDEX IF NOT EXISTS idx_review_book_id ON "Review"(bookId);
CREATE INDEX IF NOT EXISTS idx_review_user_id ON "Review"(userId);

-- Enable row level security (optional)
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Book" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;

-- Create policies (basic examples)
CREATE POLICY "Users can view their own profile" ON "User" FOR SELECT USING (id = current_user_id());
CREATE POLICY "Books are viewable by everyone" ON "Book" FOR SELECT USING (true);
CREATE POLICY "Reviews are viewable by everyone" ON "Review" FOR SELECT USING (isPublic = true);

-- Set up logging
ALTER SYSTEM SET log_statement = 'all';
ALTER SYSTEM SET log_min_duration_statement = 1000;
SELECT pg_reload_conf();

-- Create a function to get current user ID (for RLS)
CREATE OR REPLACE FUNCTION current_user_id()
RETURNS TEXT AS $$
BEGIN
  RETURN current_setting('app.current_user_id', true);
END;
$$ LANGUAGE plpgsql;

-- Insert sample data for testing
INSERT INTO "User" (id, email, username, name, bio, avatarUrl, location, isVerified, isPremium, createdAt, updatedAt) VALUES
('test-user-1', 'test1@example.com', 'testuser1', 'Test User 1', 'Test user for development', 'https://via.placeholder.com/150', 'Test City', true, false, NOW(), NOW()),
('test-user-2', 'test2@example.com', 'testuser2', 'Test User 2', 'Another test user', 'https://via.placeholder.com/150', 'Test City', false, false, NOW(), NOW());

-- Verify the setup
SELECT 'Database initialization completed successfully!' as status;
SELECT COUNT(*) as user_count FROM "User";
SELECT COUNT(*) as book_count FROM "Book";
SELECT COUNT(*) as review_count FROM "Review";
SELECT COUNT(*) as category_count FROM "Category";
