#!/bin/bash

echo "🔍 Book Review Application Troubleshooting"
echo "=========================================="

echo ""
echo "📊 Docker Status:"
if docker info > /dev/null 2>&1; then
    echo "✅ Docker is running"
else
    echo "❌ Docker is not running"
    exit 1
fi

echo ""
echo "🐳 Container Status:"
docker-compose ps

echo ""
echo "🌐 Port Usage Check:"
echo "Checking if required ports are available..."

ports=(80 3000 5173 5432 6379 5050 8081)
for port in "${ports[@]}"; do
    if lsof -i :$port > /dev/null 2>&1; then
        echo "⚠️  Port $port is in use"
        lsof -i :$port | head -2
    else
        echo "✅ Port $port is available"
    fi
done

echo ""
echo "📝 Recent Logs (last 10 lines):"
echo "Backend:"
docker-compose logs --tail=10 backend 2>/dev/null || echo "Backend not running"

echo ""
echo "Frontend:"
docker-compose logs --tail=10 frontend 2>/dev/null || echo "Frontend not running"

echo ""
echo "Database:"
docker-compose logs --tail=10 postgres 2>/dev/null || echo "Database not running"

echo ""
echo "🔧 Quick Fixes:"
echo "1. Restart all services: docker-compose restart"
echo "2. Rebuild and restart: docker-compose up --build -d"
echo "3. Check logs: docker-compose logs -f"
echo "4. Reset everything: docker-compose down -v && docker-compose up --build -d"
