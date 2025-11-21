# ARCHITECTURE.md - Architecture Overview

## 🏗️ System Architecture

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js)                        │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  React Components                                        │  │
│  │  - Login/Register Pages                                 │  │
│  │  - Consultation Form (free text + patient flags)        │  │
│  │  - Results Display (codes + justifications + links)     │  │
│  │  - History & Export (PDF/CSV)                           │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────┬──────────────────────────────────────────┘
                      │
                      │ HTTPS/JSON
                      ↓
┌─────────────────────────────────────────────────────────────────┐
│                   API LAYER (Next.js Routes)                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  /api/auth/                                              │  │
│  │    - register (POST)                                     │  │
│  │    - login (POST)                                        │  │
│  │  /api/consultations/                                     │  │
│  │    - create (POST) [JWT protected]                       │  │
│  │    - get (GET) [JWT protected]                           │  │
│  │    - list (GET) [JWT protected]                          │  │
│  │  /api/health (GET)                                       │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────┬──────────────────────────────────────────┘
                      │
                      │ Internal
                      ↓
┌─────────────────────────────────────────────────────────────────┐
│                   BUSINESS LOGIC LAYER                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  lib/auth.ts                                             │  │
│  │    - JWT generation/verification                         │  │
│  │    - Password hashing (bcryptjs)                         │  │
│  │  lib/ai-prompt.ts                                        │  │
│  │    - Prompt template building                            │  │
│  │  lib/ai-service.ts                                       │  │
│  │    - LLM integration (Claude)                            │  │
│  │    - Response validation                                 │  │
│  │  lib/billing-rules.ts (TODO)                             │  │
│  │    - Fallback rules engine                               │  │
│  │    - Confidence scoring                                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────┬──────────────────────────────────────────┘
                      │
         ┌────────────┼────────────┐
         │            │            │
         ↓            ↓            ↓
   ┌──────────┐  ┌──────────┐  ┌──────────┐
   │ DATABASE │  │ AI/LLM   │  │  AUDIT   │
   │ Prisma   │  │ Claude   │  │  Logger  │
   │PostgreSQL│  │ Anthropic│  │ AuditLog │
   └──────────┘  └──────────┘  └──────────┘
```

---

## 📊 Data Flow - Consultation Generation

```
1. DOCTOR INPUT
   ├─ Patient selection
   ├─ Consultation text (free form)
   ├─ Context flags (ALD, age, domiciliary, technical)
   └─ Submit

2. API VALIDATION
   ├─ JWT token verification
   ├─ Input sanitization
   ├─ Patient ownership check
   └─ Store consultation record

3. PROMPT BUILDING
   ├─ Build templated prompt with context
   ├─ Inject medical rules & regulations
   ├─ Add compliance notes
   └─ Prepare for LLM

4. AI GENERATION
   ├─ Call Claude 3.5 Sonnet API
   ├─ Parse JSON response
   ├─ Validate medical codes
   ├─ Extract justifications
   └─ Score confidence

5. DATA PERSISTENCE
   ├─ Save consultation
   ├─ Save suggested codes
   ├─ Log audit trail (GDPR)
   └─ Cache results (optional)

6. RESPONSE
   ├─ Return codes with confidence
   ├─ Include justifications
   ├─ Add legal references
   ├─ Warnings if applicable
   └─ Export options

7. DOCTOR REVIEW
   ├─ Verify AI suggestions
   ├─ Modify if needed
   ├─ Confirm and save
   └─ Optional: Export PDF
```

---

## 🗄️ Database Schema Relationships

```
┌─────────────────┐
│     Users       │ (Doctors)
├─────────────────┤
│ id (PK)         │
│ email (UQ)      │
│ password        │
│ firstName       │
│ lastName        │
│ speciality      │
│ license         │
│ createdAt       │
│ updatedAt       │
└────────┬────────┘
         │ 1:N
         ├─────────────────────┬────────────────────────┐
         │                     │                        │
         ↓                     ↓                        ↓
    ┌─────────────┐  ┌──────────────────┐  ┌──────────────────┐
    │  Patients   │  │  Consultations   │  │   AuditLogs      │
    ├─────────────┤  ├──────────────────┤  ├──────────────────┤
    │ id (PK)     │  │ id (PK)          │  │ id (PK)          │
    │ userId (FK) │  │ userId (FK)      │  │ userId (FK)      │
    │ firstName   │  │ patientId (FK)   │  │ action           │
    │ lastName    │  │ textConclusion   │  │ details (JSON)   │
    │ dateOfBirth │  │ ageAtConsultation│  │ ipAddress        │
    │ ald         │  │ isAld            │  │ createdAt        │
    │ createdAt   │  │ isDomiciliary    │  └──────────────────┘
    │ updatedAt   │  │ isTechnical      │
    └─────────────┘  │ createdAt        │
         │ 1:N       │ updatedAt        │
         │           └────────┬─────────┘
         └─────────────────────┤
                               │ 1:N
                               ↓
                    ┌──────────────────────┐
                    │   BillingCodes       │
                    ├──────────────────────┤
                    │ id (PK)              │
                    │ consultationId (FK)  │
                    │ code                 │
                    │ label                │
                    │ amount               │
                    │ confidence           │
                    │ justification        │
                    │ legalReference       │
                    │ createdAt            │
                    └──────────────────────┘
```

---

## 🔐 Authentication & Authorization

### JWT Flow

```
1. LOGIN
   POST /api/auth/login
   { email, password }
   ↓
2. SERVER
   - Verify credentials
   - Hash password check
   - Generate JWT (24h expiry)
   ↓
3. RESPONSE
   { user, token: "eyJhbGci..." }
   ↓
4. CLIENT
   Store token in localStorage/sessionStorage
   ↓
5. SUBSEQUENT REQUESTS
   Authorization: Bearer <token>
   ↓
6. MIDDLEWARE
   - Verify token signature
   - Check expiry
   - Extract userId
   - Attach to request
   ↓
7. HANDLER
   Access req.user = { userId, email }
```

### Protected Resources

- ✅ `/api/consultations/*` - Requires valid JWT
- ✅ `/api/patients/*` - Requires valid JWT
- ✅ POST endpoints - Always protected

---

## 🤖 AI/LLM Integration

### Claude API Call Flow

```
PROMPT BUILDING
    ↓
{
  "model": "claude-3-5-sonnet-20241022",
  "max_tokens": 1024,
  "messages": [
    {
      "role": "user",
      "content": "{{ medical_coding_prompt }}"
    }
  ]
}
    ↓
ANTHROPIC API
    ↓
RESPONSE:
{
  "id": "msg_...",
  "content": [
    {
      "type": "text",
      "text": "{ \"codes\": [...], \"warnings\": [...] }"
    }
  ],
  "usage": { "input_tokens": 256, "output_tokens": 512 }
}
    ↓
JSON PARSING
    ↓
VALIDATION
    ↓
STORE IN DB
```

### Prompt Template

```
Tu es un expert en codification médicale française (NGAP, T2A, CCAM).
Analyze the following medical consultation conclusion...

[Patient Context]
[Medical Rules]
[Code Definitions]

Return ONLY valid JSON:
{
  "codes": [
    {
      "code": "C",
      "label": "Consultation",
      "confidence": 0.95,
      "justification": "...",
      "amount": 25.00,
      "reference": "NGAP Article 1"
    }
  ],
  "warnings": [],
  "notes": ""
}
```

---

## 🏥 Medical Coding Rules

### Base Codes (NGAP)

| Code | Label | Amount | Rules |
|------|-------|--------|-------|
| C | Consultation | 25.00€ | Standard office visit |
| V | Home visit | 50.00€ | Domiciliary only |
| MPC | Complex consultation | 35.00€ | Multiple issues |
| MCS | Complex technical | 40.00€ | Acte technique complex |
| MCG | ALD monitoring | 9.00€ | ALD bonus |

### Technical Codes (CCAM)

| Code | Label | Amount | Indications |
|------|-------|--------|-------------|
| ECG | Electrocardiogram | 12.00€ | Cardiac symptoms |
| ECG+ | ECG + interpretation | 18.00€ | Cardio specialist |
| SPIR | Spirometry | 22.00€ | Respiratory assessment |
| PAS | Blood pressure 24h | 45.00€ | Hypertension monitoring |

### ALD Multipliers

- Standard: 1.0x
- ALD patient: +9€ (MCG)
- Over 80 years: +5€
- Combination: Cumulative (max caps apply)

---

## 🔄 Deployment Architecture

### Local Development

```
docker-compose.yml
├── db (postgres:16)
│   └── Port 5432
├── app (Next.js dev)
│   └── Port 3000
└── volumes
    └── postgres_data/
```

### Staging/Production

```
┌─────────────┐
│  Vercel     │ (Frontend + API)
├─────────────┤
│ - Next.js   │
│ - Node.js   │
│ - Serverless│
└──────┬──────┘
       │
       ↓
┌──────────────────┐
│ PostgreSQL       │ (Cloud: AWS RDS / GCP CloudSQL)
├──────────────────┤
│ - Automated      │
│   backups        │
│ - HA replicas    │
│ - Encryption     │
└──────────────────┘
       │
       ↓
┌──────────────────┐
│ Anthropic API    │ (External)
│ (Claude)         │
└──────────────────┘
```

---

## 📈 Scalability Considerations

### Current (MVP)

- Single Next.js instance
- Shared PostgreSQL
- Rate limiting via API keys
- In-memory caching (TODO)

### Future (Scale)

- Horizontal scaling (multiple instances)
- Load balancer (nginx/ALB)
- Redis for caching/sessions
- Async job queue (Bull/BullMQ)
- Event streaming (Kafka for audit logs)
- CDN for static assets (Cloudflare)

---

## 🔒 Security Layers

```
Client (HTTPS)
    ↓
API Gateway (Rate limiting, DDoS protection)
    ↓
Authentication (JWT verification)
    ↓
Authorization (User ownership checks)
    ↓
Input Validation (Sanitization, type checking)
    ↓
Business Logic (Medical rule validation)
    ↓
Database (Encrypted connections, encryption at rest)
    ↓
Audit Logging (All actions tracked)
```

---

## 📚 References

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs/)
- [Anthropic API](https://docs.anthropic.com)
- [NGAP CNAM](https://www.ameli.fr)
- [GDPR Compliance](https://www.cnil.fr)
