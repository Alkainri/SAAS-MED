# CONTRIBUTING.md - Guide de Contribution

Merci de contribuer à SaaS Med! 🙏

## 📋 Code of Conduct

- Respectez tous les contributeurs
- Pas d'harcèlement ou discrimination
- Signalez les problèmes aux mainteneurs

## 🚀 Workflow

### 1. Fork et Clone

```bash
git clone https://github.com/your-username/saas-med.git
cd saas-med
git remote add upstream https://github.com/original-repo/saas-med.git
```

### 2. Créer une Branche

```bash
git checkout -b feature/my-amazing-feature
# ou
git checkout -b fix/bug-fix-description
```

Utiliser les préfixes:
- `feature/`: Nouvelle fonctionnalité
- `fix/`: Correction de bug
- `docs/`: Documentation
- `refactor/`: Refactorisation
- `test/`: Ajout de tests

### 3. Développer & Tester

```bash
npm install
npm run dev
npm test
npm run lint
```

Assurez-vous que:
- [ ] Les tests passent
- [ ] Le linter ne signale pas d'erreurs
- [ ] Votre code respecte les conventions

### 4. Commit et Push

```bash
git add .
git commit -m "feat: description courte et claire"
# Format conventional commits:
# feat: une nouvelle fonctionnalité
# fix: une correction de bug
# docs: documentation
# style: changements de style (pas de logique)
# refactor: refactorisation
# test: ajout de tests

git push origin feature/my-amazing-feature
```

### 5. Pull Request

1. Ouvrez PR sur GitHub
2. Remplissez le template
3. Assurez-vous que CI passe
4. Attendez review

#### Template PR

```markdown
## Description

Brève description de ce que fait cette PR.

## Type de Changement

- [ ] Bug fix (changement non-breaking)
- [ ] Nouvelle fonctionnalité (changement non-breaking)
- [ ] Breaking change (fix ou feature qui casse les API existantes)
- [ ] Mise à jour documentation

## Tests

Décrivez les tests effectués:
- [ ] Test A
- [ ] Test B

## Checklist

- [ ] Mon code respecte le style guide
- [ ] J'ai effectué une self-review
- [ ] Les commentaires expliquent les "why" (pas le "what")
- [ ] J'ai mis à jour la documentation
- [ ] Mes changements ne génèrent pas de warnings
- [ ] J'ai ajouté des tests qui le prouvent
- [ ] Les tests nouveaux et existants passent
```

---

## 📚 Structure du Projet

```
src/
├── pages/           # Next.js pages & API routes
├── lib/             # Business logic (auth, AI, rules)
├── middleware/      # Middleware (auth)
├── components/      # React components (TODO)
├── styles/          # CSS files (TODO)
└── types/           # TypeScript types

__tests__/
├── unit/            # Unit tests
└── integration/     # Integration tests

prisma/
├── schema.prisma    # Database schema
└── migrations/      # Database migrations
```

---

## 🧪 Tests

### Ajouter des Tests

```typescript
// __tests__/unit/my-feature.test.ts
describe('My Feature', () => {
  it('should do something', () => {
    expect(true).toBe(true)
  })
})
```

### Lancer les Tests

```bash
npm test                # Lancer tous les tests une fois
npm run test:watch     # Mode watch
npm test -- --coverage # Avec couverture
```

### Coverage

- Minimum: 80% pour les fichiers critiques (auth, AI, billing)
- Objectif: 90%

---

## 📝 Code Style

### TypeScript

```typescript
// ✅ BON
const getUserById = async (id: string): Promise<User> => {
  return await db.user.findUnique({ where: { id } })
}

// ❌ MAUVAIS
const getUserById = async (id) => {
  return db.user.findUnique({ where: { id } })
}
```

### Nommage

- `camelCase` pour variables/functions: `getUserById`
- `PascalCase` pour classes/types: `User`, `BillingCode`
- `UPPER_SNAKE_CASE` pour constants: `MAX_RETRIES`

### Commentaires

```typescript
// ✅ BON: Explique le "pourquoi"
// Cache consultation codes for 1 hour to reduce AI API calls
const CACHE_TTL = 3600

// ❌ MAUVAIS: Explique juste le "quoi"
// Get the user
const getUser = () => {}
```

### Imports

```typescript
// ✅ Organisés par groupe
import React from 'react'
import type { NextApiRequest, NextApiResponse } from 'next'

import { PrismaClient } from '@prisma/client'
import axios from 'axios'

import { generateToken } from '@/lib/auth'
import { withAuth } from '@/middleware/auth'
```

---

## 🔒 Sécurité

### Ce qui NE Doit Jamais être Committed

- ❌ Secrets (API keys, passwords)
- ❌ `.env` (utiliser `.env.example`)
- ❌ `node_modules/`
- ❌ Build artifacts

### Bonnes Pratiques

```typescript
// ✅ BON: Utiliser variables d'environnement
const apiKey = process.env.ANTHROPIC_API_KEY

// ❌ MAUVAIS: Hardcoder le secret
const apiKey = 'sk-ant-xxx...'
```

---

## 📖 Documentation

### Ajouter de la Documentation

1. Mettez à jour README.md si nécessaire
2. Ajoutez des commentaires pour code complexe
3. Créez ARCHITECTURE.md sections si changement structural

### Documenter une Nouvelle API

```markdown
## POST /api/consultations/create

Create a new consultation and generate suggested billing codes.

**Headers:**
- `Authorization: Bearer <token>`

**Body:**
```json
{
  "patientId": "string",
  "textConclusion": "string",
  "ageAtConsultation": "number (optional)",
  "isAld": "boolean"
}
```

**Response:**
```json
{
  "consultation": { ... },
  "suggestedCodes": [ ... ]
}
```

**Errors:**
- 401: Unauthorized
- 400: Invalid input
- 500: Server error
```

---

## 🐛 Signaler un Bug

### Template Issue

```markdown
**Description**
Brève description du bug.

**Reproduire**
Étapes pour reproduire le problème:
1. ...
2. ...

**Comportement Attendu**
Ce qui devrait se passer.

**Logs/Erreurs**
```
Stack trace ou logs d'erreur ici
```

**Environment**
- OS: macOS 14.1
- Node: 18.x
- Navigateur: Chrome 120
```

---

## 🎯 Roadmap & Issues

### Types d'Issues

- `bug`: Problème de fonctionnement
- `enhancement`: Amélioration
- `documentation`: Docs
- `help wanted`: Besoin d'aide
- `good first issue`: Pour nouveaux contributeurs

### Contribution Ideas

- [ ] UI/UX completion (forms, styling)
- [ ] Additional test coverage
- [ ] Performance optimization
- [ ] CCAM codes database
- [ ] Export PDF/CSV
- [ ] Mobile app (React Native)
- [ ] Documentation in English
- [ ] Translation (i18n)

---

## 📞 Questions?

- **Issues**: [GitHub Issues](https://github.com/yourusername/saas-med/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/saas-med/discussions)
- **Email**: contact@saasmed.local

---

## ✨ Merci!

Vos contributions font la différence. Merci de rendre SaaS Med mieux! 🎉
