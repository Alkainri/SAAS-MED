# 🏥 SaaS Med - Cotation Médicale Automatisée par IA

Plateforme SaaS pour les médecins généralistes combinant **Intelligence Artificielle** et **Facturation Médicale Optimisée**. Génère automatiquement les codes de cotation NGAP/T2A/CCAM à partir d'une simple conclusion de consultation.

---

## 📋 Table des matières

- [Objectif](#objectif)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Démarrage](#démarrage)
- [API Routes](#api-routes)
- [Workflow](#workflow)
- [Conformité & Sécurité](#conformité--sécurité)
- [Roadmap](#roadmap)

---

## 🧠 Objectif

Simplifier la vie du médecin généraliste en proposant la cotation **NGAP/T2A/CCAM** la plus appropriée à partir d'un texte libre :

```
Input:  "plaintes digestives + test CRP positif + prescription PPI"
Output: [C, ECG, MCG (si ALD), justifications + sources]
```

---

## 🏗 Architecture

### Stack Technique

```
Frontend:          Next.js 14 + React 18 + TypeScript
Backend:           Next.js API Routes (Node.js)
Database:          PostgreSQL 16 + Prisma ORM
AI/LLM:            Anthropic Claude 3.5 Sonnet
Auth:              JWT + bcryptjs
Containerization:  Docker + docker-compose
Testing:           Jest + React Testing Library
CI/CD:             GitHub Actions (planned)
```

### Schéma de Base de Données

```
Users (médecins)
  ├── email (unique)
  ├── password (hashed)
  ├── firstName, lastName
  ├── speciality (Médecin généraliste)
  └── license (Numéro d'ordre)

Patients
  ├── firstName, lastName
  ├── dateOfBirth
  ├── ald (Affection de Longue Durée)
  └── userId (ref: Users)

Consultations
  ├── textConclusion (free text)
  ├── ageAtConsultation
  ├── isAld, isDomiciliary, isTechnical (flags)
  ├── userId, patientId
  └── suggestedCodes (rel: BillingCode[])

BillingCode
  ├── code (C, V, ECG, etc.)
  ├── label, amount, confidence
  ├── justification, legalReference
  └── consultationId

AuditLog (GDPR compliance)
  ├── action, details, ipAddress, timestamp
  └── userId

Settings
  ├── key (global or per-user)
  └── value (JSON)
```

---

## 📦 Prérequis

- **Node.js** >= 18.x
- **Docker** & **docker-compose** (pour développement local)
- **PostgreSQL** 16+ (ou utiliser docker-compose)
- **Clé API Anthropic** (Claude)

---

## 🚀 Installation

### 1. Cloner le repository

```bash
git clone https://github.com/yourusername/saas-med.git
cd saas-med
```

### 2. Configurer l'environnement

```bash
cp .env.example .env.local
```

Éditer `.env.local` et renseigner :
```env
DATABASE_URL=postgresql://meduser:medpass@localhost:5432/saasmed_db
JWT_SECRET=your_super_secret_key_min_32_chars
ANTHROPIC_API_KEY=sk-ant-xxx
```

### 3. Installer les dépendances

```bash
npm install
```

### 4. Initialiser la base de données

```bash
npm run prisma:generate
npm run db:push
# Ou avec migration:
npm run prisma:migrate
```

---

## ▶️ Démarrage

### Développement Local (avec Docker)

```bash
docker-compose up -d
npm run dev
```

Accéder à **http://localhost:3000**

### Développement Local (sans Docker)

```bash
# Démarrer PostgreSQL séparément
# Puis:
npm run dev
```

### Production

```bash
npm run build
npm start
```

---

## 🔌 API Routes

### Authentification

#### `POST /api/auth/register`
```json
{
  "email": "dr.dupont@example.com",
  "password": "SecurePassword123",
  "firstName": "Jean",
  "lastName": "Dupont",
  "speciality": "Médecin généraliste"
}
```

**Response:**
```json
{
  "user": { "id": "cuid", "email": "dr.dupont@example.com", "firstName": "Jean", "lastName": "Dupont" },
  "token": "eyJhbGci..."
}
```

#### `POST /api/auth/login`
```json
{
  "email": "dr.dupont@example.com",
  "password": "SecurePassword123"
}
```

---

### Consultations

#### `POST /api/consultations/create`
**Headers:** `Authorization: Bearer <token>`

```json
{
  "patientId": "cuid_patient",
  "textConclusion": "Hypertension découverte, ECG normal, prescription antihypertenseur",
  "ageAtConsultation": 58,
  "isAld": false,
  "isDomiciliary": false,
  "isTechnical": true
}
```

**Response:**
```json
{
  "consultation": { "id": "cuid", "textConclusion": "...", "createdAt": "2024-11-21T..." },
  "suggestedCodes": [
    {
      "code": "C",
      "label": "Consultation",
      "amount": 25.00,
      "confidence": 0.95,
      "justification": "Consultation standard pour découverte HTA",
      "legalReference": "NGAP Article 1"
    },
    {
      "code": "ECG",
      "label": "Électrocardiogramme",
      "amount": 12.00,
      "confidence": 0.90,
      "justification": "Acte technique de bilan cardiaque",
      "legalReference": "CCAM DEQP001"
    }
  ],
  "warnings": ["Vérifier droits ALD du patient"],
  "notes": "Consultation à bien documenter pour justifier actes techniques"
}
```

---

## 🔄 Workflow

```
1. Médecin connecté
   ↓
2. Saisit/sélectionne patient + contexte (ALD, visite domicile, acte technique)
   ↓
3. Rédige conclusion libre ou sélectionne template
   ↓
4. Soumet → API `/consultations/create`
   ↓
5. Backend génère prompt + appelle Claude AI
   ↓
6. AI retourne codes JSON + justifications
   ↓
7. Codes sauvegardés en base + audit log
   ↓
8. Frontend affiche résultats avec:
   - Codes suggérés + montants
   - Confiance IA
   - Justifications
   - Liens CNAM/Ameli/CCAM
   ↓
9. Médecin confirme/modifie/exporte PDF
   ↓
10. Audit trail enregistré (GDPR)
```

---

## 🔒 Conformité & Sécurité

### RGPD (GDPR)
- ✅ Audit logging complet (`AuditLog` table)
- ✅ Hachage des mots de passe (bcryptjs)
- ✅ JWT stateless (pas de sessions server)
- ✅ Donnée de rétention configurable (`.env`)
- ⏳ Droit à l'oubli (à implémenter)

### HIPAA (données médicales sensibles)
- ✅ Chiffrement en transit (HTTPS obligatoire en prod)
- ⏳ Chiffrement au repos (AES-256 planned)
- ⏳ Double authentification (2FA/MFA planned)

### Validation Clinique
- ⏳ Intégration avec référentiel CNAM officiel
- ⏳ Tests de conformité NGAP/T2A/CCAM
- ⏳ Validation médicale par experts

### Secrets & Variables d'Environnement
```bash
# Jamais committer .env
# Utiliser .env.example pour documentation
# Variables sensibles via secrets management (Vercel/GitHub/vault)
```

---

## 📚 Scripts Disponibles

```bash
npm run dev              # Développement (hot reload)
npm run build            # Build production
npm start                # Start production server
npm run lint             # ESLint
npm test                 # Jest unit tests
npm run test:watch      # Jest watch mode
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Interactive migration
npm run prisma:studio    # Prisma Studio GUI (http://localhost:5555)
npm run db:push         # Push schema to DB
npm run db:seed         # Seed sample data
```

---

## 📂 Structure du Projet

```
.
├── pages/
│   ├── api/
│   │   ├── health.ts                 # Health check
│   │   ├── auth/
│   │   │   ├── register.ts
│   │   │   └── login.ts
│   │   └── consultations/
│   │       └── create.ts             # Main billing generation
│   ├── index.tsx                     # Home page
│   └── _app.tsx                      # Next.js app wrapper
├── lib/
│   ├── auth.ts                       # JWT + bcrypt utilities
│   ├── ai-prompt.ts                  # Prompt templates
│   └── ai-service.ts                 # Claude integration
├── middleware/
│   └── auth.ts                       # JWT verification middleware
├── prisma/
│   ├── schema.prisma                 # Database schema
│   └── migrations/                   # Migration files
├── public/                           # Static assets
├── styles/                           # CSS (TODO)
├── __tests__/                        # Unit & integration tests
├── docker-compose.yml                # Local dev environment
├── Dockerfile                        # Production image
├── .env.example                      # Environment template
├── next.config.js                    # Next.js config
├── tsconfig.json                     # TypeScript config
├── jest.config.js                    # Jest config
└── README.md                         # This file
```

---

## 🧪 Tests

### Lancer les tests

```bash
npm test
npm run test:watch
```

### Structure des tests (à créer)

```
__tests__/
├── unit/
│   ├── lib/auth.test.ts
│   ├── lib/ai-prompt.test.ts
│   └── lib/ai-service.test.ts
└── integration/
    ├── api/auth.integration.test.ts
    └── api/consultations.integration.test.ts
```

---

## 🐳 Docker

### Build image

```bash
docker build -t saasmed:latest .
```

### Lancer avec docker-compose

```bash
docker-compose up --build
docker-compose down
```

### PostgreSQL console

```bash
docker exec -it saasmed_postgres psql -U meduser -d saasmed_db
```

---

## 🚀 Déploiement

### Vercel (Next.js recommandé)

```bash
# Connecter repo GitHub
# Ajouter variables d'environnement:
# - DATABASE_URL
# - JWT_SECRET
# - ANTHROPIC_API_KEY

# Deploy
vercel deploy --prod
```

### Heroku

```bash
heroku create saasmed
heroku addons:create heroku-postgresql:standard-0
git push heroku main
heroku open
```

### GCP Cloud Run

```bash
gcloud run deploy saasmed \
  --source . \
  --platform managed \
  --memory 2Gi \
  --set-env-vars DATABASE_URL=$DATABASE_URL,JWT_SECRET=$JWT_SECRET
```

### Docker + Kubernetes

```yaml
# deployment.yaml (future)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: saasmed
spec:
  replicas: 3
  selector:
    matchLabels:
      app: saasmed
  template:
    metadata:
      labels:
        app: saasmed
    spec:
      containers:
      - name: saasmed
        image: saasmed:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: saasmed-secrets
              key: database-url
```

---

## 📖 Documentation Additionnelle

### Règles de Codification Médicale Implémentées

- **C (Consultation)**: NGAP standard 25€
- **V (Visite)**: NGAP 50€+ (domiciliary)
- **ECG**: CCAM DEQP001 ~12€
- **MCG (Monitoring)**: NGAP spécifique ALD
- **MPC/MCS**: Consultations complexes

### Sources Légales

- [NGAP Officiel](https://www.ameli.fr)
- [CCAM Base](https://www.codage.ext.cnamts.fr)
- [T2A Documentation](https://www.atih.sante.fr)
- [CNIL GDPR](https://www.cnil.fr)

### Prochaines Étapes (Roadmap)

- [ ] UI/UX complète (React + Tailwind)
- [ ] Export PDF/CSV + historique patient
- [ ] Intégration CIM-10 (diagnostic codes)
- [ ] Validation clinique contre référentiels
- [ ] 2FA/MFA authentication
- [ ] Chiffrement données au repos
- [ ] Analytics & dashboard
- [ ] Mobile app (React Native)
- [ ] WebRTC telemedicine integration
- [ ] Prescription electronique (e-prescription)

---

## 📞 Support & Contribution

- **Issues**: [GitHub Issues](https://github.com/yourusername/saas-med/issues)
- **Email**: support@saasmed.local
- **Docs**: [Wiki](https://github.com/yourusername/saas-med/wiki)

### Contribution Guidelines

1. Fork repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## ⚖️ License

MIT License - Voir `LICENSE` file.

---

## ⚠️ Disclaimer

**Cet outil est une aide décisionnelle et non un diagnostic médical.**
Le médecin reste responsable de la codification finale et de la conformité réglementaire.
Utilisez en accord avec les recommandations de la CNAM et du code de la santé publique.

---

**Dernière mise à jour:** 21 novembre 2024  
**Version:** 0.1.0 (alpha)  
**Status:** En développement actif 🚧
