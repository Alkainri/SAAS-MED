# DEPLOYMENT.md - Guides de Déploiement

## 🚀 Déploiement Options

### 1. Vercel (Recommandé pour Next.js)

#### ✅ Avantages
- Déploiement automatique depuis GitHub
- Serverless functions (gratuit)
- Environnement staging automatique
- Custom domains
- Analytics inclus

#### Setup

```bash
# 1. Connecter repo GitHub
npm i -g vercel
vercel link

# 2. Ajouter secrets (via Vercel Dashboard)
# Settings → Environment Variables
DATABASE_URL=postgresql://...
JWT_SECRET=...
ANTHROPIC_API_KEY=...

# 3. Deploy
vercel deploy --prod

# 4. Domain
# Vercel Dashboard → Settings → Domains
```

#### Pricing
- Hobby: Gratuit (serverless functions limités)
- Pro: $20/month (plus features)

---

### 2. Heroku

#### ✅ Avantages
- PostgreSQL inclus
- Simple CLI
- Auto-scaling
- HIPAA compliance (plans payants)

#### Setup

```bash
# 1. Create app
heroku create saasmed
heroku stack:set container

# 2. Database
heroku addons:create heroku-postgresql:premium-2

# 3. Env vars
heroku config:set JWT_SECRET=xxx
heroku config:set ANTHROPIC_API_KEY=xxx

# 4. Deploy
git push heroku main

# 5. Run migrations
heroku run npm run db:push

# 6. Monitor
heroku logs --tail
heroku ps
```

#### Pricing
- Hobby: $7/month (basic)
- Standard: $50/month
- Premium Database: $50+/month

---

### 3. AWS (EC2 + RDS)

#### ✅ Avantages
- Full control
- HIPAA compliance
- Highly scalable
- VPC/security groups

#### Architecture

```
┌─────────────┐
│   Route 53  │ (DNS)
└──────┬──────┘
       │
┌──────▼────────────┐
│   CloudFront      │ (CDN)
└──────┬────────────┘
       │
┌──────▼────────────────────┐
│  ALB (Load Balancer)       │
└──────┬─────────────────────┘
       │
   ┌───┴────┬─────────┐
   │         │         │
┌──▼──┐  ┌──▼──┐  ┌──▼──┐
│EC2-1│  │EC2-2│  │EC2-3│ (Auto-scaling group)
└─────┘  └─────┘  └─────┘
   │         │         │
   └────┬────┴────┬────┘
        │         │
   ┌────▼───┬─────▼────┐
   │ RDS    │  ElastiCache│
   │Primary │  (Redis)   │
   │ + Read │            │
   │ Replica│            │
   └────────┴────────────┘
```

#### Setup

```bash
# 1. Create EC2 instance
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t3.medium \
  --key-name mykey \
  --security-groups saasmed-sg

# 2. Create RDS
aws rds create-db-instance \
  --db-instance-identifier saasmed-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username meduser \
  --master-user-password CHANGEME \
  --allocated-storage 100

# 3. SSH & Setup
ssh -i mykey.pem ec2-user@your-instance
git clone https://github.com/yourusername/saas-med.git
cd saas-med
npm install
npm run build

# 4. Start PM2
npm i -g pm2
pm2 start "npm start" --name saasmed
pm2 startup
pm2 save

# 5. Setup nginx
sudo yum install nginx
sudo systemctl start nginx
# Configure as reverse proxy
```

#### Pricing
- EC2: $20-50/month (t3.medium)
- RDS: $30-100+/month

---

### 4. Google Cloud Platform (Cloud Run + CloudSQL)

#### ✅ Avantages
- Serverless containers
- Auto-scaling
- Integrated monitoring
- Free tier available

#### Setup

```bash
# 1. Create CloudSQL instance
gcloud sql instances create saasmed-db \
  --database-version=POSTGRES_16 \
  --tier=db-g1-small \
  --region=us-central1

# 2. Create database
gcloud sql databases create saasmed_db \
  --instance=saasmed-db

# 3. Build & push image
gcloud builds submit --tag gcr.io/your-project/saasmed

# 4. Deploy to Cloud Run
gcloud run deploy saasmed \
  --image gcr.io/your-project/saasmed \
  --platform managed \
  --region us-central1 \
  --memory 2Gi \
  --set-env-vars DATABASE_URL=$DATABASE_URL

# 5. Setup custom domain
gcloud run domain-mappings create \
  --service saasmed \
  --domain saasmed.com
```

#### Pricing
- Cloud Run: Free (2M requests/month)
- CloudSQL: $10+/month

---

### 5. Docker Swarm / Kubernetes

#### Deploy via Docker Stack

```bash
# 1. Initialize swarm
docker swarm init

# 2. Create stack file (docker-compose.prod.yml)
version: '3.9'
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - db_data:/var/lib/postgresql/data
    deploy:
      replicas: 1
      restart_policy:
        condition: on-failure

  app:
    image: saasmed:latest
    environment:
      DATABASE_URL: ${DATABASE_URL}
    ports:
      - "3000:3000"
    deploy:
      replicas: 3
      restart_policy:
        condition: on-failure
    depends_on:
      - db

volumes:
  db_data:

# 3. Deploy
docker stack deploy -c docker-compose.prod.yml saasmed

# 4. Monitor
docker stack ps saasmed
docker service logs saasmed_app
```

#### Kubernetes (EKS/GKE)

```bash
# 1. Create deployment
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml

# 2. Monitor
kubectl logs -f deployment/saasmed
kubectl get pods
kubectl describe pod <pod-name>

# 3. Scale
kubectl scale deployment saasmed --replicas=5
```

---

## 📊 Monitoring & Logging

### Application Monitoring

```bash
# PM2 Monitoring
npm i -g pm2
pm2 monit

# Node.js built-in
node --prof app.js
node --prof-process isolate-*.log > profile.txt
```

### Log Aggregation

```bash
# ELK Stack (Elasticsearch + Logstash + Kibana)
docker run -d --name elasticsearch \
  -e discovery.type=single-node \
  docker.elastic.co/elasticsearch/elasticsearch:latest

# Send logs
npm install winston winston-elasticsearch

# Query logs
curl http://localhost:9200/logs/_search?q=error
```

### APM (Application Performance Monitoring)

```bash
# New Relic
npm install newrelic
# Add to top of server.js:
require('newrelic')

# DataDog
npm install dd-trace
# Or send metrics via StatsD
```

---

## 🔐 Security Checklist Before Production

- [ ] HTTPS/SSL certificate (Let's Encrypt)
- [ ] Environment variables secured (no hardcoding)
- [ ] Database backups automated
- [ ] WAF (Web Application Firewall) enabled
- [ ] DDoS protection (Cloudflare/AWS Shield)
- [ ] Security headers (CSP, HSTS)
- [ ] API rate limiting
- [ ] Input validation on all endpoints
- [ ] Dependencies up-to-date
- [ ] Secrets rotation schedule

---

## 🔄 CI/CD Pipeline

### GitHub Actions (Already configured)

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to Vercel
        run: vercel deploy --prod
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
```

---

## 📋 Pre-Launch Checklist

### 1 Week Before

- [ ] Load testing (k6/JMeter)
- [ ] Security audit (OWASP Top 10)
- [ ] Compliance review (GDPR/HIPAA)
- [ ] Documentation complete
- [ ] Staff training

### Day Before

- [ ] Database backup
- [ ] Incident response plan
- [ ] On-call schedule
- [ ] Monitoring alerts configured

### Launch Day

- [ ] Health checks green
- [ ] Monitor error rates
- [ ] Check user feedback
- [ ] Be ready to rollback

---

## 🔙 Rollback Plan

```bash
# If critical issue detected:

# 1. Stop traffic
gcloud run services update saasmed --no-traffic

# 2. Identify previous good version
gcloud run revisions list

# 3. Route traffic to previous
gcloud run services update-traffic saasmed \
  --to-revisions LATEST=50,PREVIOUS=50

# 4. Fix and redeploy
git revert <bad-commit>
git push
# Automated deployment triggers
```

---

**Questions?** Contact DevOps team or check infrastructure documentation.
