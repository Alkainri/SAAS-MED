# 📂 PROJECT STRUCTURE - SaaS Med

## 🏗️ Directory Tree

```
saas-med/
│
├── 📄 Files de Configuration Racine
│   ├── package.json                 # Dependencies & scripts
│   ├── tsconfig.json               # TypeScript configuration
│   ├── next.config.js              # Next.js configuration
│   ├── jest.config.js              # Jest testing configuration
│   ├── jest.setup.js               # Jest setup
│   ├── .eslintrc.json              # ESLint rules
│   ├── .gitignore                  # Git ignore patterns
│   ├── .env.example                # Environment variables template
│   ├── Dockerfile                  # Docker image for production
│   ├── docker-compose.yml          # Local dev environment
│   └── setup.sh                    # Initial setup script
│
├── 📚 Documentation
│   ├── README.md                   # Main documentation
│   ├── QUICKSTART.md               # 5-minute setup guide
│   ├── ARCHITECTURE.md             # System design & technical details
│   ├── COMPLIANCE.md               # GDPR, HIPAA, medical regulations
│   ├── DEPLOYMENT.md               # Deployment guides (5+ platforms)
│   ├── CONTRIBUTING.md             # Contribution guidelines
│   ├── CHANGELOG.md                # Version history
│   ├── LICENSE                     # MIT License + Medical Disclaimer
│   └── PROJECT_STRUCTURE.md        # This file
│
├── 📁 pages/                       # Next.js Pages & API Routes
│   ├── _app.tsx                    # App wrapper
│   ├── index.tsx                   # Home page
│   ├── login.tsx                   # Login page
│   ├── register.tsx                # Registration page
│   ├── dashboard.tsx               # Main dashboard
│   │
│   └── api/                        # API Routes (Backend)
│       ├── health.ts               # Health check endpoint
│       │
│       ├── auth/
│       │   ├── register.ts         # POST /api/auth/register
│       │   └── login.ts            # POST /api/auth/login
│       │
│       └── consultations/
│           └── create.ts           # POST /api/consultations/create
│
├── 📁 lib/                         # Business Logic & Utilities
│   ├── auth.ts                     # JWT + password utilities
│   ├── ai-prompt.ts                # Medical coding prompt templates
│   ├── ai-service.ts               # Anthropic Claude API integration
│   └── billing-rules.ts            # Fallback rules engine (NGAP/CCAM)
│
├── 📁 middleware/                  # Express/Next.js Middleware
│   └── auth.ts                     # JWT verification middleware
│
├── 📁 prisma/                      # Database Configuration
│   ├── schema.prisma               # Database schema definition
│   └── migrations/                 # Database migration files
│       └── .gitkeep
│
├── 📁 __tests__/                   # Test Files
│   └── unit/
│       ├── auth.test.ts            # Auth utilities tests
│       └── ai-prompt.test.ts       # Prompt building tests
│
├── 📁 scripts/                     # Utility Scripts
│   └── seed.ts                     # Database seeding script
│
├── 📁 .github/                     # GitHub Configuration
│   └── workflows/
│       └── ci-cd.yml               # GitHub Actions CI/CD pipeline
│
├── 📁 public/                      # Static Assets (TODO)
│   └── favicon.ico
│
└── 📁 styles/                      # CSS Files (TODO)
```

---

## 📋 File Reference Guide

### Configuration Files

| File | Purpose |
|------|---------|
| `package.json` | NPM dependencies, scripts, project metadata |
| `tsconfig.json` | TypeScript compiler options |
| `next.config.js` | Next.js settings (rewrites, env vars, etc.) |
| `jest.config.js` | Jest testing framework config |
| `.eslintrc.json` | Code style rules |
| `.env.example` | Environment variables template (NEVER commit .env) |
| `.gitignore` | Files to ignore in git |

### Documentation Files

| File | Purpose |
|------|---------|
| `README.md` | **Start here** - Full project overview |
| `QUICKSTART.md` | Fast setup (5 minutes) |
| `ARCHITECTURE.md` | Technical design & data flows |
| `COMPLIANCE.md` | Legal/regulatory requirements |
| `DEPLOYMENT.md` | How to deploy to various platforms |
| `CONTRIBUTING.md` | How to contribute code |
| `CHANGELOG.md` | Version history & changes |
| `LICENSE` | MIT License + Medical Disclaimer |

### Core Application Files

#### API Routes (`pages/api/`)

```
auth/
  register.ts          # Create new doctor account
  login.ts             # Authenticate doctor

consultations/
  create.ts            # Main endpoint: generate billing codes
  [consultationId].ts  # (TODO) Get specific consultation
  list.ts              # (TODO) List patient consultations
```

#### Business Logic (`lib/`)

```
auth.ts              # JWT generation/verification, password hashing
ai-prompt.ts         # Build prompts for medical coding
ai-service.ts        # Claude API calls, response parsing
billing-rules.ts     # Fallback rules engine (keywords → codes)
```

#### Database (`prisma/`)

```
schema.prisma        # Data models: User, Patient, Consultation, etc.
migrations/          # Database version history
```

### Testing Files (`__tests__/`)

```
unit/
  auth.test.ts       # Unit tests for JWT & password functions
  ai-prompt.test.ts  # Unit tests for prompt building
```

---

## 🔄 Data Flow Example

```
Doctor submits consultation
         ↓
pages/api/consultations/create.ts
         ↓
withAuth middleware (JWT verification)
         ↓
Validate input + Save to DB (Prisma)
         ↓
lib/ai-prompt.ts (build prompt)
         ↓
lib/ai-service.ts (call Claude API)
         ↓
Parse & validate response
         ↓
Save billing codes to DB
         ↓
lib/billing-rules.ts (fallback if needed)
         ↓
Return results to doctor
```

---

## 🚀 Key Modules

### 1. Authentication (`lib/auth.ts`)
- Generate JWT tokens
- Verify JWT tokens
- Hash passwords (bcryptjs)
- Compare passwords

### 2. Medical Coding (`lib/ai-prompt.ts` + `lib/ai-service.ts`)
- Build templated prompts
- Call Anthropic Claude API
- Parse JSON responses
- Validate medical codes
- Extract justifications

### 3. Billing Rules (`lib/billing-rules.ts`)
- NGAP codes (C, V, MPC, MCS, MCG)
- CCAM technical codes
- Keyword matching
- Context modifiers (ALD, age, etc.)
- Confidence scoring

### 4. Middleware (`middleware/auth.ts`)
- Protect routes with JWT
- Attach user info to request
- Return 401 on invalid token

---

## 🗄️ Database Schema

### Users
- id, email (unique), password (hashed)
- firstName, lastName, speciality
- license, createdAt, updatedAt

### Patients
- id, userId (FK), firstName, lastName
- dateOfBirth, ald (boolean)
- createdAt, updatedAt

### Consultations
- id, userId (FK), patientId (FK)
- textConclusion, ageAtConsultation
- isAld, isDomiciliary, isTechnical
- createdAt, updatedAt

### BillingCodes
- id, consultationId (FK)
- code, label, amount, confidence
- justification, legalReference
- createdAt

### AuditLogs
- id, userId (FK), action, details, ipAddress
- createdAt

### Settings
- id, key (unique), value (JSON)
- createdAt, updatedAt

---

## 📦 Dependencies

### Core
- `next` - React framework
- `react`, `react-dom` - UI library
- `typescript` - Type checking

### Database
- `@prisma/client` - ORM
- `prisma` - Migration tools

### Authentication
- `jsonwebtoken` - JWT tokens
- `bcryptjs` - Password hashing

### API & Data
- `axios` - HTTP client
- `dotenv` - Environment variables

### Testing
- `jest` - Test runner
- `ts-jest` - TypeScript support for Jest
- `@testing-library/react` - React testing

### Development
- `eslint` - Code linting
- `next/lint` - Next.js linting

---

## 🔧 Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start development server (with hot reload) |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Check code style |
| `npm test` | Run tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Create database migrations |
| `npm run prisma:studio` | Open Prisma Studio GUI |
| `npm run db:push` | Push schema to database |
| `npm run db:seed` | Seed sample data |

---

## 🔒 Environment Variables

Required in `.env.local`:

```env
DATABASE_URL=postgresql://meduser:medpass@localhost:5432/saasmed_db
JWT_SECRET=your_super_secret_key_min_32_chars
ANTHROPIC_API_KEY=sk-ant-xxx...
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000

# Optional/Compliance
GDPR_DATA_RETENTION_DAYS=90
HIPAA_AUDIT_ENABLED=true
```

---

## 🐳 Docker

- `Dockerfile` - Production image
- `docker-compose.yml` - Local dev (PostgreSQL + app)

```bash
docker-compose up -d    # Start
docker-compose down     # Stop
docker-compose logs -f  # View logs
```

---

## 🚀 Deployment Files

- `docker-compose.yml` - Local development
- `Dockerfile` - Production image
- `.github/workflows/ci-cd.yml` - GitHub Actions
- `DEPLOYMENT.md` - Deployment guides

Supported platforms:
- Vercel (recommended for Next.js)
- Heroku
- AWS (EC2 + RDS)
- Google Cloud (Cloud Run + CloudSQL)
- Docker Swarm / Kubernetes

---

## 📊 Project Statistics

| Metric | Value |
|--------|-------|
| Total Files | ~40+ |
| TypeScript Files | ~15+ |
| Test Files | 2 (expandable) |
| Documentation Pages | 8 |
| API Routes | 5+ |
| Database Tables | 6 |
| Dependencies | ~20 |
| Dev Dependencies | ~10 |
| Lines of Documentation | 2000+ |

---

## 🎯 Next Steps

### To Get Started
1. Read `QUICKSTART.md` (5 minutes)
2. Run `npm install`
3. Configure `.env.local`
4. Run `docker-compose up -d`
5. Run `npm run dev`

### To Contribute
1. Read `CONTRIBUTING.md`
2. Fork the repository
3. Create feature branch
4. Make changes
5. Submit PR

### To Deploy
1. Read `DEPLOYMENT.md`
2. Choose platform
3. Follow setup steps
4. Deploy!

---

## 📞 Support

- **Docs**: See README.md, ARCHITECTURE.md
- **Issues**: GitHub Issues tracker
- **Discussions**: GitHub Discussions
- **Email**: contact@saasmed.local

---

**Version**: 0.1.0 (Alpha)  
**Last Updated**: November 21, 2024  
**Status**: 🚧 In Development
