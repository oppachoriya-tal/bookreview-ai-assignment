-- Test Database Initialization Script
-- This script sets up the test database with necessary extensions and permissions

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Set timezone
SET timezone = 'UTC';

-- Create test-specific schemas if needed
CREATE SCHEMA IF NOT EXISTS test_schema;

-- Grant necessary permissions to test user
GRANT ALL PRIVILEGES ON DATABASE book_review_test TO test_user;
GRANT ALL PRIVILEGES ON SCHEMA public TO test_user;
GRANT ALL PRIVILEGES ON SCHEMA test_schema TO test_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO test_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA test_schema TO test_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO test_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA test_schema TO test_user;

-- Set default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO test_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO test_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA test_schema GRANT ALL ON TABLES TO test_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA test_schema GRANT ALL ON SEQUENCES TO test_user;

-- Create test-specific functions
CREATE OR REPLACE FUNCTION test_cleanup()
RETURNS void AS $$
BEGIN
    -- This function can be used to clean up test data
    -- It will be called after tests complete
    RAISE NOTICE 'Test cleanup function created';
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission on test functions
GRANT EXECUTE ON FUNCTION test_cleanup() TO test_user;

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'Test database initialization completed successfully';
    RAISE NOTICE 'Database: %', current_database();
    RAISE NOTICE 'User: %', current_user;
    RAISE NOTICE 'Timezone: %', current_setting('timezone');
END $$;
