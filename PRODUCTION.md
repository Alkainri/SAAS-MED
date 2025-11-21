# Production Deployment Configuration & Checklist

## 🚀 Pre-Production Checklist

Before deploying to production, verify all items:

### Environment & Secrets
- [ ] **DATABASE_URL** configured (PostgreSQL connection string)
- [ ] **JWT_SECRET** set (minimum 32 characters, should be random)
- [ ] **ANTHROPIC_API_KEY** configured (valid Claude API key)
- [ ] **NEXT_PUBLIC_API_BASE_URL** set to production domain
- [ ] No secrets committed to git (.env in .gitignore)
- [ ] Secrets stored in secure vault (GitHub Secrets, Vercel Secrets, AWS Secrets Manager)

### Database
- [ ] PostgreSQL 16+ running
- [ ] Database migrations executed (`npm run db:push`)
- [ ] Backups configured (daily, automated)
- [ ] Database user has minimal required permissions
- [ ] SSL/TLS enabled for database connections
- [ ] Connection pooling configured (PgBouncer recommended for serverless)

### Security
- [ ] HTTPS/TLS enabled (SSL certificate valid)
- [ ] Security headers configured (HSTS, CSP, X-Frame-Options)
- [ ] CORS properly configured (only allow trusted origins)
- [ ] Rate limiting enabled (API Gateway or nginx)
- [ ] DDoS protection enabled (Cloudflare or AWS Shield)
- [ ] API keys rotated before deployment
- [ ] No debug mode enabled
- [ ] Production logs configured (aggregation in ELK/DataDog)

### Application
- [ ] All environment variables set
- [ ] Node.js version matches (18+ recommended)
- [ ] Application builds without errors (`npm run build`)
- [ ] All tests pass (`npm test`)
- [ ] Linting clean (`npm run lint`)
- [ ] No console.log() or debug statements in production code
- [ ] Error handling implemented (try-catch, error boundaries)
- [ ] Monitoring configured (Sentry, New Relic, DataDog)

### Compliance
- [ ] GDPR compliant (audit logging enabled, privacy policy published)
- [ ] HIPAA measures implemented (encryption, access controls)
- [ ] Medical disclaimer displayed
- [ ] Terms of Service reviewed by legal
- [ ] Privacy Policy published and linked

### Operations
- [ ] Load balancing configured (if multi-instance)
- [ ] Health check endpoint monitored
- [ ] Alerts configured (uptime, errors, resource usage)
- [ ] Incident response plan documented
- [ ] Rollback procedure tested
- [ ] Database backups tested (restore process verified)
- [ ] On-call schedule established

---

## 🐳 Docker Production Setup

### Dockerfile Production Optimizations

The provided `Dockerfile` is production-ready:
- Multi-stage build (smaller final image)
- Alpine Linux base (minimal size)
- Security: Non-root user (future enhancement)
- Health check configured

### Docker Registry

To push to production registry:

```bash
# Build with registry tag
docker build -t your-registry.azurecr.io/saasmed:latest .

# Push to registry
docker push your-registry.azurecr.io/saasmed:latest

# Deploy from registry
docker run -d \
  -e DATABASE_URL="..." \
  -e JWT_SECRET="..." \
  -e ANTHROPIC_API_KEY="..." \
  your-registry.azurecr.io/saasmed:latest
```

---

## 🌐 Deployment Platform Specific

### Vercel (Recommended for Next.js)

```bash
# 1. Connect GitHub repo
vercel link

# 2. Set environment variables
vercel env add DATABASE_URL
vercel env add JWT_SECRET
vercel env add ANTHROPIC_API_KEY

# 3. Deploy
vercel deploy --prod

# 4. Monitor
vercel logs [deployment-id]
```

Vercel automatically:
- Builds and deploys on push
- Provides SSL certificate
- Handles auto-scaling
- Includes analytics

### Heroku

```bash
# 1. Create app
heroku create saasmed-prod

# 2. Add PostgreSQL
heroku addons:create heroku-postgresql:premium-2

# 3. Set environment variables
heroku config:set DATABASE_URL=postgresql://...
heroku config:set JWT_SECRET=...
heroku config:set ANTHROPIC_API_KEY=...

# 4. Deploy
git push heroku main

# 5. Run migrations
heroku run npm run db:push

# 6. Monitor
heroku logs --tail
```

### AWS ECS

```bash
# 1. Build and push image
aws ecr get-login-password | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
docker build -t saasmed:latest .
docker tag saasmed:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/saasmed:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/saasmed:latest

# 2. Create ECS task definition (task-definition.json)
aws ecs register-task-definition --cli-input-json file://task-definition.json

# 3. Create service
aws ecs create-service --cluster production --service-name saasmed --task-definition saasmed --desired-count 3

# 4. Monitor
aws ecs describe-services --cluster production --services saasmed
```

### Google Cloud Run

```bash
# 1. Build and push
gcloud builds submit --tag gcr.io/project-id/saasmed

# 2. Deploy
gcloud run deploy saasmed \
  --image gcr.io/project-id/saasmed:latest \
  --platform managed \
  --memory 2Gi \
  --set-env-vars DATABASE_URL=...,JWT_SECRET=...

# 3. Monitor
gcloud run logs read saasmed --limit 100
```

---

## 📊 Monitoring & Observability

### Health Check

```bash
# Monitor endpoint
curl https://saasmed.production.com/api/health

# Response
{
  "status": "ok",
  "timestamp": "2024-11-21T10:30:00.000Z"
}
```

### Key Metrics to Monitor

1. **Uptime**
   - API availability (target: 99.9%)
   - Database connectivity

2. **Performance**
   - Response time (p50, p95, p99)
   - Request rate (RPS)
   - CPU, memory usage

3. **Errors**
   - Error rate (target: < 0.1%)
   - 4xx errors (client errors)
   - 5xx errors (server errors)

4. **Business Metrics**
   - Registrations per day
   - Consultations per day
   - Authentication failures
   - API key usage

### Alerting Rules

```
Alert if:
- API down for > 2 minutes
- Error rate > 1%
- Response time p95 > 2 seconds
- Database connection pool exhausted
- Disk usage > 80%
- Memory usage > 90%
```

---

## 🔄 Continuous Deployment (GitHub Actions)

The provided `.github/workflows/ci-cd.yml` includes:

1. **Lint & Test** - On every PR
2. **Build** - On PR merge
3. **Deploy to Staging** - On merge to `develop`
4. **Deploy to Production** - On merge to `main`

### Manual Deployment

```bash
# Deploy to staging
git push origin feature-branch
# Create PR to develop
# CI/CD automatically deploys to staging

# Deploy to production
git push origin main
# Automatically deployed to production
```

---

## 🛑 Rollback Procedure

### If Something Goes Wrong

```bash
# 1. Immediate: Stop traffic to new version
# In Vercel, rollback to previous deployment
vercel rollback

# In Heroku:
heroku releases
hercel rollback v123

# In Docker:
docker stop saasmed-prod
docker run -d ... docker-registry.io/saasmed:previous-stable

# 2. Investigate
# Review logs and errors

# 3. Fix
# Create hotfix branch, merge, redeploy

# 4. Communication
# Notify users of issue and resolution
```

---

## 📋 Post-Deployment Validation

After each deployment:

```bash
# 1. Health check
curl https://saasmed.production.com/api/health

# 2. Smoke test
./test-production.sh https://saasmed.production.com

# 3. Database
# Verify migrations ran
# Check data integrity

# 4. Monitoring
# Check error rates
# Verify metrics flowing in

# 5. User communication
# Post deployment notice if needed
# Monitor support channels
```

---

## 📞 Incident Response

### During an Incident

1. **Assess**: Determine scope and impact
2. **Communicate**: Notify team and users
3. **Mitigate**: Rollback or fix immediately
4. **Investigate**: Root cause analysis
5. **Resolve**: Deploy fix
6. **Post-mortem**: Learn and improve

### Incident Status Page

Recommended: https://www.statuspage.io/

---

## 🔐 Security Hardening

### Production-Only Configurations

```env
# Do NOT set in development
NODE_ENV=production
NEXT_PUBLIC_API_BASE_URL=https://api.saasmed.com

# Enable strict mode
NEXT_PUBLIC_STRICT_MODE=true

# Security headers
HEADER_X_FRAME_OPTIONS=DENY
HEADER_X_CONTENT_TYPE_OPTIONS=nosniff
HEADER_STRICT_TRANSPORT_SECURITY=max-age=31536000; includeSubDomains

# CORS (restrict to your domain)
CORS_ORIGIN=https://saasmed.com

# Rate limiting
RATE_LIMIT_WINDOW=60000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 💰 Cost Optimization

### Resource Management

- **Vercel**: ~$20-100/month (depends on usage)
- **PostgreSQL**: ~$30/month (shared tier)
- **Claude API**: ~$0.01-1 per 1M tokens
- **Monitoring**: ~$50/month (optional)
- **CDN/Security**: ~$20/month (optional)

**Total**: $120-250/month for production

### Cost Savings

- Use serverless (AWS Lambda, Google Cloud Run)
- Enable database auto-scaling
- Cache API responses (Claude is expensive)
- Monitor token usage closely

---

## 📝 Production Runbook

### Daily Tasks

- [ ] Check uptime dashboard (target: 99.9%+)
- [ ] Review error logs (should be < 0.1%)
- [ ] Monitor API latency (p95 < 2s)
- [ ] Verify database size (alert if > threshold)

### Weekly Tasks

- [ ] Review security logs
- [ ] Check backup status
- [ ] Update dependencies (security patches)
- [ ] Review cost trends

### Monthly Tasks

- [ ] Full backup test (restore and verify)
- [ ] Security audit
- [ ] Performance review
- [ ] Capacity planning

---

## 🎉 Production Deployment Complete

Once all items checked:

1. ✅ Environment configured
2. ✅ Database verified
3. ✅ Security hardened
4. ✅ Monitoring active
5. ✅ Backups tested
6. ✅ Team trained

**You're ready for production!**

---

**Last Updated**: November 21, 2024
**Maintainer**: SaaS Med Team
**Status**: Production Ready ✅
