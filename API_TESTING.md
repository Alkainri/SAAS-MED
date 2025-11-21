# API_TESTING.md - Test l'API SaaS Med

Guide complet pour tester l'API sans UI - parfait pour développeurs.

---

## 🚀 Prérequis

```bash
# Assurez-vous que l'app est en cours d'exécution
npm run dev
# La base de données doit être prête
docker-compose up -d db
```

Outils requis:
- `curl` (préinstallé sur macOS/Linux)
- `jq` (optionnel, pour formater JSON)
- Terminal/Shell

---

## 📝 Test Variables

Définir variables d'environnement pour rendre les tests faciles à copier/coller:

```bash
# API Base URL
API_URL="http://localhost:3000"

# Doctor credentials (will be created)
DOCTOR_EMAIL="dr.test@example.com"
DOCTOR_PASSWORD="TestPass123"
DOCTOR_FIRST_NAME="Jean"
DOCTOR_LAST_NAME="Dupont"

# Patient info (will be created)
PATIENT_FIRST_NAME="Marie"
PATIENT_LAST_NAME="Martin"
```

---

## 1️⃣ Health Check

Vérifier que l'API est prête:

```bash
curl -X GET http://localhost:3000/api/health
```

**Expected Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-11-21T10:30:00.000Z"
}
```

---

## 2️⃣ Register Doctor

Créer un compte médecin:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "'$DOCTOR_EMAIL'",
    "password": "'$DOCTOR_PASSWORD'",
    "firstName": "'$DOCTOR_FIRST_NAME'",
    "lastName": "'$DOCTOR_LAST_NAME'",
    "speciality": "Médecin généraliste"
  }' | jq .
```

**Expected Response:**
```json
{
  "user": {
    "id": "clny1a2b3c4d5e6f7g8h9i0j",
    "email": "dr.test@example.com",
    "firstName": "Jean",
    "lastName": "Dupont"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Save token for next requests:**
```bash
# Copy the token from response
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
DOCTOR_ID="clny1a2b3c4d5e6f7g8h9i0j"
```

---

## 3️⃣ Login Doctor

Authentifier le médecin:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "'$DOCTOR_EMAIL'",
    "password": "'$DOCTOR_PASSWORD'"
  }' | jq .
```

**Expected Response:**
```json
{
  "user": {
    "id": "clny1a2b3c4d5e6f7g8h9i0j",
    "email": "dr.test@example.com",
    "firstName": "Jean",
    "lastName": "Dupont"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## 4️⃣ Create Patient (via Prisma Studio)

Créer un patient pour la consultation:

```bash
# Option 1: Utiliser Prisma Studio
npm run prisma:studio
# Puis naviguer à http://localhost:5555
# Créer un patient manuelle, copier son ID
```

Ou via psql directement:

```bash
# Option 2: Direct database
psql -h localhost -U meduser -d saasmed_db -c \
  "INSERT INTO patients (id, \"userId\", \"firstName\", \"lastName\", ald) \
   VALUES (gen_random_uuid(), '$DOCTOR_ID', 'Marie', 'Martin', true) RETURNING id;"
```

**Save patient ID:**
```bash
PATIENT_ID="clny2x9y0z1a2b3c4d5e6f7g"
```

---

## 5️⃣ Generate Billing Codes (Main Feature!)

Créer une consultation et générer les codes de facturation:

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Hypertension découverte lors de la consultation. ECG effectué et normal. Patient présente des plaintes digestives. Prescription dune antihypertenseur et PPI.",
    "ageAtConsultation": 58,
    "isAld": true,
    "isDomiciliary": false,
    "isTechnical": true
  }' | jq .
```

**Expected Response:**
```json
{
  "consultation": {
    "id": "clny3m4n5o6p7q8r9s0t1u2v",
    "userId": "clny1a2b3c4d5e6f7g8h9i0j",
    "patientId": "clny2x9y0z1a2b3c4d5e6f7g",
    "textConclusion": "Hypertension découverte...",
    "ageAtConsultation": 58,
    "isAld": true,
    "isDomiciliary": false,
    "isTechnical": true,
    "createdAt": "2024-11-21T10:35:00.000Z",
    "updatedAt": "2024-11-21T10:35:00.000Z"
  },
  "suggestedCodes": [
    {
      "id": "clny3m4n5o6p7q8r9s0t1u2v",
      "consultationId": "clny3m4n5o6p7q8r9s0t1u2v",
      "code": "C",
      "label": "Consultation",
      "amount": 25,
      "confidence": 0.95,
      "justification": "Consultation standard pour découverte HTA",
      "legalReference": "NGAP Article 1",
      "createdAt": "2024-11-21T10:35:00.000Z"
    },
    {
      "code": "ECG",
      "label": "Électrocardiogramme",
      "amount": 12,
      "confidence": 0.9,
      "justification": "Acte technique de bilan cardiaque",
      "legalReference": "CCAM DEQP001",
      "createdAt": "2024-11-21T10:35:00.000Z"
    },
    {
      "code": "MCG",
      "label": "Majoration ALD",
      "amount": 9,
      "confidence": 0.85,
      "justification": "Patient ALD - majoration applicable",
      "legalReference": "NGAP ALD",
      "createdAt": "2024-11-21T10:35:00.000Z"
    }
  ],
  "warnings": [],
  "notes": "..."
}
```

**Save consultation ID:**
```bash
CONSULTATION_ID="clny3m4n5o6p7q8r9s0t1u2v"
```

---

## 🧪 Test Scenarios

### Scenario 1: Simple Consultation (No Flags)

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Consultation de routine. Patient en bonne santé.",
    "ageAtConsultation": 45,
    "isAld": false,
    "isDomiciliary": false,
    "isTechnical": false
  }' | jq '.suggestedCodes[] | {code, label, amount, confidence}'
```

**Expected:** `C` code only (25€)

---

### Scenario 2: Domiciliary Visit (Visite à Domicile)

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Visite à domicile pour suivi post-hospitalisation.",
    "ageAtConsultation": 78,
    "isAld": true,
    "isDomiciliary": true,
    "isTechnical": false
  }' | jq '.suggestedCodes[] | {code, label, amount}'
```

**Expected:** `V` code (visite) + `MCG` (ALD)

---

### Scenario 3: Technical Procedure (ECG)

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Palpitations. ECG effectué. Arythmie détectée.",
    "ageAtConsultation": 65,
    "isAld": false,
    "isDomiciliary": false,
    "isTechnical": true
  }' | jq '.suggestedCodes[] | {code, label, amount, justification}'
```

**Expected:** `C` + `ECG` codes

---

### Scenario 4: Respiratory Assessment (Spirometry)

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Dyspnée d'effort. Spirométrie effectuée. Obstruction légère.",
    "ageAtConsultation": 72,
    "isAld": true,
    "isDomiciliary": false,
    "isTechnical": true
  }' | jq '.suggestedCodes[] | {code, label, amount, reference}'
```

**Expected:** `C` + `DEQP011` (spirometry) + `MCG`

---

## ❌ Test Error Cases

### Missing Authorization Header

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Test"
  }'
```

**Expected:** `401 Unauthorized`

### Invalid Token

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid_token_123" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "textConclusion": "Test"
  }'
```

**Expected:** `401 Invalid token`

### Missing Required Field

```bash
curl -X POST http://localhost:3000/api/consultations/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "textConclusion": "Missing patientId field"
  }'
```

**Expected:** `400 Bad Request`

---

## 📊 Database Queries (Verify Data)

### View All Consultations

```bash
psql -h localhost -U meduser -d saasmed_db -c \
  "SELECT id, \"textConclusion\", \"ageAtConsultation\", ald FROM consultations LIMIT 5;"
```

### View All Billing Codes

```bash
psql -h localhost -U meduser -d saasmed_db -c \
  "SELECT code, label, amount, confidence FROM billing_codes ORDER BY \"createdAt\" DESC LIMIT 10;"
```

### View Audit Log

```bash
psql -h localhost -U meduser -d saasmed_db -c \
  "SELECT action, details, \"createdAt\" FROM audit_logs ORDER BY \"createdAt\" DESC LIMIT 10;"
```

---

## 🔄 Automated Test Script

Créer `test-api.sh`:

```bash
#!/bin/bash

API_URL="http://localhost:3000"

echo "🧪 SaaS Med - API Test Suite"
echo "=============================="

# 1. Health Check
echo -e "\n1️⃣ Health Check..."
curl -s $API_URL/api/health | jq .

# 2. Register Doctor
echo -e "\n2️⃣ Registering Doctor..."
REGISTER_RESPONSE=$(curl -s -X POST $API_URL/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "dr.test@example.com",
    "password": "TestPass123",
    "firstName": "Jean",
    "lastName": "Dupont",
    "speciality": "Médecin généraliste"
  }')

echo "$REGISTER_RESPONSE" | jq .

TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.token')
DOCTOR_ID=$(echo "$REGISTER_RESPONSE" | jq -r '.user.id')

echo -e "\n✅ Token: $TOKEN"
echo -e "✅ Doctor ID: $DOCTOR_ID"

# 3. Login
echo -e "\n3️⃣ Testing Login..."
curl -s -X POST $API_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "dr.test@example.com",
    "password": "TestPass123"
  }' | jq '.user | {id, email, firstName}'

echo -e "\n✅ All tests completed!"
```

Utiliser:

```bash
chmod +x test-api.sh
./test-api.sh
```

---

## 📝 Notes

- **Timing**: Appels API Claude peuvent être lents (~2-5s) la première fois
- **Rate Limiting**: Pas de rate limiting en dev - attention en production!
- **Errors**: Vérifier les logs avec `npm run dev` si erreurs

---

## 🐛 Debugging

### Voir les requêtes HTTP complètes

```bash
curl -v -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{...}'
```

### Voir les réponses formatées

```bash
# Install jq first: brew install jq
curl -s ... | jq '.'
curl -s ... | jq '.suggestedCodes[0]'
curl -s ... | jq '.suggestedCodes[] | select(.code == "ECG")'
```

---

## 📚 Resources

- [curl documentation](https://curl.se/docs/)
- [jq manual](https://stedolan.github.io/jq/)
- [HTTP Status Codes](https://httpwg.org/specs/rfc7231.html#status.codes)

---

**Happy Testing! 🚀**
