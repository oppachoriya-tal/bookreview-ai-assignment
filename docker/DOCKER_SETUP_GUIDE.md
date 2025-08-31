# 🐳 Book Review Application - Docker Setup Guide

This guide will help you run the complete Book Review application using Docker, including both frontend and backend services.

## 📋 Prerequisites

- Docker Desktop installed and running
- Docker Compose installed
- At least 4GB of available RAM
- Ports 80, 3000, 5173, 5432, 6379, 5050, 8081 available

## 🚀 Quick Start

### Option 1: Using the Startup Script (Recommended)

```bash
# Make the script executable (if not already done)
chmod +x start-app.sh

# Run the application
./start-app.sh
```

### Option 2: Manual Docker Compose

```bash
# Build and start all services
docker-compose up --build -d

# View service status
docker-compose ps

# View logs
docker-compose logs -f
```

## 🏗️ Architecture Overview

The application consists of the following services:

- **Frontend**: React application (port 80 for production, 5173 for development)
- **Backend**: Node.js API server (port 3000)
- **PostgreSQL**: Database (port 5432)
- **Redis**: Cache and session storage (port 6379)
- **pgAdmin**: Database management interface (port 5050)
- **Redis Commander**: Redis management interface (port 8081)

## 🌐 Access URLs

| Service | URL | Description |
|---------|-----|-------------|
| Frontend (Production) | http://localhost | Main application |
| Frontend (Development) | http://localhost:5173 | Development server with hot reload |
| Backend API | http://localhost:3000 | API endpoints |
| Database Admin | http://localhost:5050 | pgAdmin interface |
| Redis Manager | http://localhost:8081 | Redis Commander |

## 🔐 Default Credentials

### pgAdmin
- **Email**: admin@bookreview.com
- **Password**: admin

### Database
- **Host**: localhost
- **Port**: 5432
- **Database**: book_review_db
- **Username**: postgres
- **Password**: password

## 🛠️ Development vs Production

### Development Mode
- Frontend runs on port 5173 with hot reloading
- Backend runs in development mode with file watching
- Source code is mounted as volumes for live updates

### Production Mode
- Frontend runs on port 80 (optimized build)
- Backend runs in production mode
- No source code mounting (containerized)

## 📁 File Structure

```
BOOK_Review/
├── docker-compose.yml          # Main orchestration file
├── start-app.sh               # Startup script
├── BR_Backend/                # Backend service
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── src/
├── BR_Frontend/               # Frontend service
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   ├── docker-compose.yml
│   └── src/
└── infrastructure/            # Infrastructure code
```

## 🔧 Configuration

### Environment Variables

The application uses the following environment variables:

- `NODE_ENV`: Environment (development/production)
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: JWT signing secret
- `OPENAI_API_KEY`: OpenAI API key for AI features

### Customizing Configuration

1. Create a `.env` file in the root directory
2. Add your environment variables
3. Restart the services: `docker-compose restart`

## 📊 Monitoring and Management

### View Service Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Service Status

```bash
# Check running services
docker-compose ps

# Check service health
docker-compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"
```

### Database Management

1. Access pgAdmin at http://localhost:5050
2. Login with admin@bookreview.com / admin
3. Add server connection:
   - Host: postgres
   - Port: 5432
   - Database: book_review_db
   - Username: postgres
   - Password: password

## 🚨 Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Check what's using the port
lsof -i :3000

# Kill the process or change the port in docker-compose.yml
```

#### Database Connection Issues
```bash
# Check if PostgreSQL is running
docker-compose logs postgres

# Restart the database
docker-compose restart postgres
```

#### Frontend Not Loading
```bash
# Check frontend logs
docker-compose logs frontend

# Verify backend is running
docker-compose logs backend
```

### Reset Everything

```bash
# Stop and remove all containers, networks, and volumes
docker-compose down -v

# Remove all images
docker-compose down --rmi all

# Start fresh
docker-compose up --build -d
```

## 🧹 Cleanup

### Stop Services
```bash
# Stop all services
docker-compose down

# Stop and remove volumes (data will be lost)
docker-compose down -v
```

### Remove Images
```bash
# Remove all images
docker-compose down --rmi all

# Remove unused images
docker image prune -a
```

## 📚 Additional Commands

### Development Workflow

```bash
# Start only backend and database for development
docker-compose up postgres redis backend -d

# Start frontend in development mode
docker-compose --profile dev up frontend-dev -d

# View real-time logs
docker-compose logs -f backend frontend-dev
```

### Production Deployment

```bash
# Build production images
docker-compose build

# Start production services
docker-compose up -d

# Scale services (if needed)
docker-compose up -d --scale backend=2
```

## 🔄 Updates and Maintenance

### Update Dependencies
```bash
# Rebuild services with updated dependencies
docker-compose build --no-cache

# Restart services
docker-compose up -d
```

### Database Migrations
```bash
# Run database migrations
docker-compose exec backend npx prisma migrate deploy

# Generate Prisma client
docker-compose exec backend npx prisma generate
```

## 📞 Support

If you encounter issues:

1. Check the logs: `docker-compose logs -f`
2. Verify Docker is running: `docker info`
3. Check service status: `docker-compose ps`
4. Review this guide for common solutions

---

**Happy Coding! 🎉**
