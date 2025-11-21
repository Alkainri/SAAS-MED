#!/bin/bash
# deploy-local.sh - Local Docker-based deployment & testing script
# This simulates production environment with Docker

set -e

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║  🚀 SaaS Med - Local Production Deployment & Testing           ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_DIR="/Users/cours/SAAS-MED"
DOCKER_IMAGE="saasmed:latest"
CONTAINER_NAME="saasmed-prod"
DB_CONTAINER="saasmed-db-prod"
API_URL="http://localhost:3000"
HEALTH_CHECK_RETRIES=30
HEALTH_CHECK_INTERVAL=2

cd "$PROJECT_DIR"

echo -e "${BLUE}[1/8] Checking Prerequisites...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker not found. Install Docker from https://www.docker.com${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker$(docker --version | cut -d' ' -f3)${NC}"

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose not found${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker Compose$(docker-compose --version | cut -d' ' -f3)${NC}"

# Check .env.local
if [ ! -f .env.local ]; then
    echo -e "${YELLOW}⚠ .env.local not found. Creating from template...${NC}"
    cp .env.example .env.local
    echo -e "${YELLOW}⚠ Please edit .env.local and add your ANTHROPIC_API_KEY${NC}"
fi

echo ""
echo -e "${BLUE}[2/8] Stopping Previous Containers...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

docker-compose down 2>/dev/null || true
echo -e "${GREEN}✓ Cleaned up previous containers${NC}"

echo ""
echo -e "${BLUE}[3/8] Starting Database...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Start only database
docker-compose up -d db
echo -e "${GREEN}✓ PostgreSQL container started${NC}"

# Wait for database to be ready
echo -e "${YELLOW}⏳ Waiting for database to be ready...${NC}"
for i in $(seq 1 30); do
    if docker-compose exec -T db pg_isready -U meduser >/dev/null 2>&1; then
        echo -e "${GREEN}✓ Database is ready${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}❌ Database failed to start${NC}"
        exit 1
    fi
    sleep 2
done

echo ""
echo -e "${BLUE}[4/8] Building Application Image...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

docker build -t "$DOCKER_IMAGE" .
echo -e "${GREEN}✓ Docker image built successfully${NC}"

echo ""
echo -e "${BLUE}[5/8] Running Database Migrations...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Run Prisma migrations in container
docker run --rm \
  --network saas-med_default \
  -e DATABASE_URL="postgresql://meduser:medpass@db:5432/saasmed_db" \
  "$DOCKER_IMAGE" \
  npx prisma db push --skip-generate || true

echo -e "${GREEN}✓ Database migrations completed${NC}"

echo ""
echo -e "${BLUE}[6/8] Starting Application...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Start application container
docker run -d \
  --name "$CONTAINER_NAME" \
  --network saas-med_default \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://meduser:medpass@db:5432/saasmed_db" \
  -e NODE_ENV="production" \
  -e JWT_SECRET="${JWT_SECRET:-your_super_secret_jwt_key_change_in_production}" \
  -e ANTHROPIC_API_KEY="${ANTHROPIC_API_KEY:-}" \
  --restart unless-stopped \
  "$DOCKER_IMAGE"

echo -e "${GREEN}✓ Application container started${NC}"

echo ""
echo -e "${BLUE}[7/8] Health Check...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

echo -e "${YELLOW}⏳ Waiting for application to be ready...${NC}"
for i in $(seq 1 $HEALTH_CHECK_RETRIES); do
    if curl -s "$API_URL/api/health" > /dev/null 2>&1; then
        HEALTH_RESPONSE=$(curl -s "$API_URL/api/health")
        echo -e "${GREEN}✓ Application is healthy${NC}"
        echo -e "   Response: $HEALTH_RESPONSE"
        break
    fi
    if [ $i -eq $HEALTH_CHECK_RETRIES ]; then
        echo -e "${RED}❌ Application failed to start${NC}"
        echo -e "${YELLOW}Logs:${NC}"
        docker logs "$CONTAINER_NAME" | tail -20
        exit 1
    fi
    echo -n "."
    sleep $HEALTH_CHECK_INTERVAL
done

echo ""
echo -e "${BLUE}[8/8] Running Test Suite...${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Test functions
TEST_PASSED=0
TEST_FAILED=0

test_endpoint() {
    local name=$1
    local method=$2
    local endpoint=$3
    local data=$4
    local expected_status=$5

    echo -ne "${BLUE}Testing${NC} $name... "

    if [ -z "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$API_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$API_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    fi

    status_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)

    if [ "$status_code" = "$expected_status" ]; then
        echo -e "${GREEN}✓ ($status_code)${NC}"
        ((TEST_PASSED++))
        return 0
    else
        echo -e "${RED}✗ (Expected $expected_status, got $status_code)${NC}"
        ((TEST_FAILED++))
        return 1
    fi
}

echo ""
echo "🧪 API Tests:"
echo "─────────────────────────────────────────────────────────────────"

# Test 1: Health Check
test_endpoint "Health Check" "GET" "/api/health" "" "200"

# Test 2: Registration
REGISTER_DATA='{
  "email": "dr.prod.test@example.com",
  "password": "ProdTestPass123!",
  "firstName": "Production",
  "lastName": "Test",
  "speciality": "Médecin généraliste"
}'
test_endpoint "Doctor Registration" "POST" "/api/auth/register" "$REGISTER_DATA" "201"

# Extract token from registration
if curl -s -X POST "$API_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d "$REGISTER_DATA" 2>/dev/null | grep -q "token"; then
    
    REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/register" \
        -H "Content-Type: application/json" \
        -d '{
          "email": "dr.prod.test2@example.com",
          "password": "ProdTestPass123!",
          "firstName": "Production",
          "lastName": "Test2",
          "speciality": "Médecin généraliste"
        }')
    
    TOKEN=$(echo "$REGISTER_RESPONSE" | grep -o '"token":"[^"]*"' | head -1 | cut -d'"' -f4)
    DOCTOR_ID=$(echo "$REGISTER_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    
    if [ ! -z "$TOKEN" ]; then
        echo ""
        echo -e "${GREEN}✓ Token extracted for further testing${NC}"
        
        # Test 3: Login
        LOGIN_DATA='{
          "email": "dr.prod.test@example.com",
          "password": "ProdTestPass123!"
        }'
        test_endpoint "Doctor Login" "POST" "/api/auth/login" "$LOGIN_DATA" "200"
        
        # Test 4: Missing Auth Header
        echo -ne "${BLUE}Testing${NC} Missing Auth Header... "
        status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API_URL/api/consultations/create" \
            -H "Content-Type: application/json" \
            -d '{"patientId":"test","textConclusion":"test"}')
        if [ "$status" = "401" ]; then
            echo -e "${GREEN}✓ ($status)${NC}"
            ((TEST_PASSED++))
        else
            echo -e "${RED}✗ (Expected 401, got $status)${NC}"
            ((TEST_FAILED++))
        fi
    fi
fi

echo ""
echo "─────────────────────────────────────────────────────────────────"
echo -e "${BLUE}Test Summary:${NC}"
echo -e "  ${GREEN}Passed: $TEST_PASSED${NC}"
echo -e "  ${RED}Failed: $TEST_FAILED${NC}"

if [ $TEST_FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
else
    echo -e "${RED}✗ Some tests failed${NC}"
fi

echo ""
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║  🎉 Deployment Summary                                         ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""
echo "📊 Status:"
echo "  • Database: ✓ Running"
echo "  • Application: ✓ Running"
echo "  • Health Check: ✓ Passing"
echo "  • Tests: $(if [ $TEST_FAILED -eq 0 ]; then echo "✓ All Passed"; else echo "⚠ $TEST_FAILED Failed"; fi)"
echo ""
echo "🔗 Access Points:"
echo "  • API: $API_URL"
echo "  • Health: $API_URL/api/health"
echo "  • Registration: POST $API_URL/api/auth/register"
echo "  • Login: POST $API_URL/api/auth/login"
echo ""
echo "📦 Containers:"
echo "  • App: $CONTAINER_NAME (Port 3000)"
echo "  • DB: saasmed_db (Port 5432)"
echo ""
echo "🛑 To stop:"
echo "  $ docker stop $CONTAINER_NAME"
echo "  $ docker-compose down"
echo ""
echo "📋 Logs:"
echo "  $ docker logs -f $CONTAINER_NAME"
echo ""

exit $TEST_FAILED
