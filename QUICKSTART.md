# QUICKSTART.md - Guide Démarrage Rapide

## ⚡ 5 Minutes pour Commencer

### 1️⃣ Prérequis

- Node.js 18+
- Docker & docker-compose
- Clé API Anthropic (https://console.anthropic.com)

### 2️⃣ Cloner & Configurer

```bash
# Clone
git clone https://github.com/yourusername/saas-med.git
cd saas-med

# Copy env
cp .env.example .env.local

# Edit .env.local - remplir ces variables:
# DATABASE_URL=postgresql://meduser:medpass@localhost:5432/saasmed_db
# ANTHROPIC_API_KEY=sk-ant-xxx...
# JWT_SECRET=your_secret_min_32_chars
```

### 3️⃣ Démarrer Infrastructure

```bash
# Terminal 1: Database + Cache
docker-compose up -d

# Wait for postgres
sleep 10

# Terminal 2: Install & Setup
npm install
npm run prisma:generate
npm run db:push

# Optionnel: Seed données
npm run db:seed
```

### 4️⃣ Démarrer Serveur Dev

```bash
npm run dev
```

Accéder à **http://localhost:3000**

---

## 🧪 Tester l'API

### 1. Register Doctor

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "dr.test@example.com",
    "password": "TestPass123",
    "firstName": "Jean",
    "lastName": "Dupont",
    "speciality": "Médecin généraliste"
  }'
```

**Response:**
```json
{
  "user": {
    "id": "cuid...",
    "email": "dr.test@example.com",
    "firstName": "Jean",
    "lastName": "Dupont"
  },
  "token": "eyJhbGci..."
}
```

### 2. Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "dr.test@example.com",
    "password": "TestPass123"
  }'
```

Save the `token` for next requests.

### 3. Create Patient (via Prisma Studio)

```bash
npm run prisma:studio
# Go to http://localhost:5555
# Create a Patient record manually
# Copy the patient ID
```

Or via direct DB:

```bash
PATIENT_ID=$(psql -h localhost -U meduser -d saasmed_db -c \
  "INSERT INTO patients (id, \"userId\", \"firstName\", \"lastName\", ald) \
   VALUES (gen_random_uuid(), '$USER_ID', 'Marie', 'Martin', true) RETURNING id" -t | head -1)
echo "Patient ID: $PATIENT_ID"
```

### 4. Generate Billing Codes

```bash
TOKEN="eyJhbGci..." # From login response
PATIENT_ID="cuid..." # From creation

curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Hypertension découverte, ECG normal, prescription antihypertenseur",
    "ageAtConsultation": 58,
    "isAld": true,
    "isDomiciliary": false,
    "isTechnical": true
  }'
```

**Response:**
```json
{
  "consultation": {
    "id": "cuid...",
    "textConclusion": "...",
    "createdAt": "2024-11-21T..."
  },
  "suggestedCodes": [
    {
      "code": "C",
      "label": "Consultation",
      "amount": 25.0,
      "confidence": 0.95,
      "justification": "Consultation standard pour découverte HTA",
      "legalReference": "NGAP Article 1"
    }
  ],
  "warnings": ["Vérifier droits ALD du patient"],
  "notes": "..."
}
```

---

## 🔧 Debugging

### Voir les logs

```bash
# Application
npm run dev

# Database logs
docker logs saasmed_postgres

# Full stack trace
tail -f logs/debug.log
```

### Prisma Studio (GUI)

```bash
npm run prisma:studio
# Open http://localhost:5555
```

### Inspect requests

```bash
# View all consultations
psql -h localhost -U meduser -d saasmed_db \
  -c "SELECT * FROM consultations;"

# View all suggested codes
psql -h localhost -U meduser -d saasmed_db \
  -c "SELECT * FROM billing_codes JOIN consultations ON billing_codes.\"consultationId\" = consultations.id;"
```

---

## 📚 Fichiers Importants

| Fichier | Purpose |
|---------|---------|
| `.env.local` | Secrets & config (never commit) |
| `prisma/schema.prisma` | Database schema |
| `pages/api/` | API routes |
| `lib/` | Business logic (auth, AI, prompts) |
| `__tests__/` | Tests |

---

## 🚨 Problèmes Courants

### "Cannot find module 'next'"

```bash
npm install
npm run prisma:generate
```

### PostgreSQL connection refused

```bash
# Check if container is running
docker ps | grep postgres

# If not:
docker-compose up -d db
sleep 10
```

### AI API Key error

```bash
# Verify in .env.local
echo $ANTHROPIC_API_KEY

# Test API key:
curl -s https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" | grep -q "error" && echo "Invalid key" || echo "OK"
```

### Port 3000 already in use

```bash
# Kill process
lsof -i :3000 | grep LISTEN | awk '{print $2}' | xargs kill -9

# Or use different port
PORT=3001 npm run dev
```

---

## ✅ Checklist Démarrage

- [ ] Node.js 18+ installé
- [ ] Docker/docker-compose prêt
- [ ] `.env.local` configuré
- [ ] `docker-compose up -d` exécuté
- [ ] `npm install` complété
- [ ] `npm run db:push` exécuté
- [ ] `npm run dev` en cours
- [ ] http://localhost:3000 accessible
- [ ] Register doctor testé
- [ ] Login testé
- [ ] Consultation créée

---

## 📖 Ressources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Tutorial](https://www.prisma.io/docs/getting-started)
- [Anthropic API Guide](https://docs.anthropic.com/en/api/getting-started)

---

**Besoin d'aide?** Consultez README.md et ARCHITECTURE.md
