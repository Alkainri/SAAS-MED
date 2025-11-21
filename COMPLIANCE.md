# COMPLIANCE.md - Conformité & Régulations Médicales

## ⚖️ Cadre Légal

Cette application respecte les régulations françaises pour les outils médicaux.

### 1. RGPD (Règlement Général sur la Protection des Données)

#### ✅ Implémenté

- **Audit Logging**: Tous les accès aux données patients sont enregistrés
  ```prisma
  AuditLog {
    userId, action, details, ipAddress, timestamp
  }
  ```
- **Chiffrement des connexions**: HTTPS obligatoire en production
- **Hachage des mots de passe**: bcryptjs (10 rounds)
- **JWT stateless**: Pas de données sensibles en session serveur
- **Données minimales**: Seulement prénom/nom/date naissance

#### ⏳ À Implémenter

- **Droit à l'oubli** (Right to be forgotten)
  - Endpoint: `DELETE /api/users/{id}/data`
  - Supprime toutes données patient (avec rétention légale)
  
- **Data Portability**
  - Export JSON complet des données personnelles
  - Format standard (JSON-LD)

- **Consentement explicite**
  - Checkbox lors de la création de compte
  - Traçabilité des consentements

- **Chiffrement au repos**
  - AES-256 pour données sensibles
  - Key management sécurisé

#### Rétention des Données

```
.env:
GDPR_DATA_RETENTION_DAYS=90

Rules:
- Consultations: 90 jours (durable légale: 6 ans, archiver après)
- Audit logs: 1 an
- Données anonymisées: Illimitée
```

### Conformité CNIL

- Déclaration CNIL recommandée: Oui
- Type: Gestion données patients (niveau élevé)
- Données de santé: Catégories spéciales → protection renforcée
- Responsable de traitement: Prestataire médical
- Sous-traitants: Anthropic (LLM), AWS/GCP (infrastructure)

---

## 🏥 HIPAA (Health Insurance Portability & Accountability Act)

Bien qu'orientée US, applicable aux données de santé sensibles.

### ✅ Implémenté

- HTTPS/TLS 1.2+ obligatoire
- Access logging
- Data integrity checks

### ⏳ À Implémenter

- **Encryption at rest**: AES-256
- **Business Associate Agreement (BAA)**: Anthropic, hébergeur
- **Breach notification protocol**: <60 jours
- **2FA/MFA**: Multi-facteur authentication
- **Role-Based Access Control (RBAC)**

---

## 🇫🇷 Régulations Médicales Françaises

### Responsabilité Professionnelle

**⚠️ DISCLAIMER OBLIGATOIRE:**

```
CETTE PLATEFORME EST UN OUTIL D'AIDE À LA DÉCISION ET NON UN DIAGNOSTIC.

Le médecin reste responsable de:
- La codification finale et l'exactitude
- La conformité aux recommandations CNAM
- L'audit/justification des codes choisis
- Le respect du Code de la Santé Publique

L'application génère des SUGGESTIONS basées sur l'IA.
Le médecin DOIT valider manuellement avant utilisation.
```

### Conformité CNAM

- **Cotation NGAP**: Sélection appropriée des codes
- **Sources légales**: Références documentées
- **Audit trail**: Justifications sauvegardées pour contrôles CPAM
- **T2A/CCAM**: Codes officiels uniquement

### Validation des Codes

Les codes générés par IA doivent correspondre à:

```
1. Nomenclature officielle CNAM
2. Guides CCAM (Sécurité Sociale)
3. Circulaires ministériales actuelles
4. Référentiels régionaux (if applicable)
```

---

## 🔒 Sécurité des Données Sensibles

### Classification

```
Level 1 (Public)
- Titres d'articles
- Documentation générale

Level 2 (Internal)
- Architecture, API documentation
- Code source (si accès autorisé)

Level 3 (Confidential)
- Credentials d'API
- JWT secrets
- Database passwords

Level 4 (Restricted - Medical)
- Patient names, dates of birth
- Medical conclusions
- Suggested codes
- Justifications
```

### Mesures

1. **Encryption in Transit**
   - TLS 1.2+ (HTTPS only)
   - Perfect Forward Secrecy

2. **Encryption at Rest** (TODO)
   - AES-256-GCM for encrypted columns
   - Key rotation every 90 days

3. **Access Control**
   - JWT with short expiry (24h)
   - User ownership checks on all resources
   - No elevation of privileges

4. **Secrets Management**
   ```bash
   # ❌ NEVER
   DATABASE_URL=postgresql://user:pass@host/db
   ANTHROPIC_API_KEY=sk-ant-xxx
   
   # ✅ YES
   Use environment secrets (Vercel, GitHub, AWS Secrets Manager)
   ```

5. **Database Security**
   - Parameterized queries (Prisma prevents SQL injection)
   - Row-level security (PostgreSQL RLS)
   - Minimal permissions per role

---

## 🚨 Incident Response

### Breach Protocol

```
1. DETECTION (< 1 hour)
   - Monitor logs for anomalies
   - Alert if data exfiltration suspected

2. CONTAINMENT (< 4 hours)
   - Isolate affected systems
   - Revoke compromised credentials
   - Enable enhanced logging

3. INVESTIGATION (< 24 hours)
   - Determine scope of breach
   - Identify data types exposed
   - Root cause analysis

4. NOTIFICATION (< 72 hours per GDPR)
   - Notify CNIL (France)
   - Notify affected users if high risk
   - Document incident

5. REMEDIATION (< 1 week)
   - Patch vulnerabilities
   - Update security measures
   - Re-enable normal operations
```

### Emergency Contacts

```
CNIL Incident Line: [TO BE CONFIGURED]
Security Officer: [TO BE CONFIGURED]
Legal Review: [TO BE CONFIGURED]
```

---

## 📋 Checklist de Conformité

### Avant Go-Live

- [ ] RGPD
  - [ ] Audit logging fonctionnel
  - [ ] HTTPS en production
  - [ ] Privacy policy rédigée
  - [ ] Conditions d'utilisation approuvées légalement
  - [ ] DPA/BAA signés (Anthropic, hébergeur)

- [ ] HIPAA (si applicable US)
  - [ ] 2FA activé
  - [ ] Chiffrement au repos
  - [ ] Business Associate Agreement
  - [ ] Breach notification plan

- [ ] Médical
  - [ ] Disclaimers affichés
  - [ ] Tests de validation clinique
  - [ ] Codes CNAM/CCAM à jour
  - [ ] Documentation de justification

- [ ] Sécurité
  - [ ] Penetration testing
  - [ ] Secrets management
  - [ ] SSL certificate (auto-renew)
  - [ ] Incident response plan

- [ ] Documentation
  - [ ] README.md complet
  - [ ] ARCHITECTURE.md
  - [ ] COMPLIANCE.md (this file)
  - [ ] API documentation
  - [ ] Security policies

### Maintenance Continue

- **Quartely**: Audit logs review
- **Monthly**: Security patches
- **Bi-weekly**: Dependency updates
- **Weekly**: Monitoring/alerts check

---

## 📊 Data Processing Agreement (DPA)

### Responsable de Traitement
**Médecin / Structure Médicale**
- Collecte les données patients
- Utilise la plateforme
- Responsable légal final

### Sous-Traitants

1. **Anthropic** (Claude API)
   - Traitement: Analyse texte médical
   - Durée: Durée de consultation
   - Données: Text conclusion seulement
   - Garanties: SOC 2, confidentialité

2. **Infrastructure Cloud** (AWS/GCP/Vercel)
   - Traitement: Hébergement données
   - Durée: Durée abonnement
   - Données: Toutes données client
   - Garanties: Encryption, backups, SLA

### Transferts de Données

```
France → USA (Anthropic API)
- Safe Harbor: Adoptive framework
- Clauses contractuelles types
- Impact assessment required
```

---

## 🎓 Training & Validation

### Documentation Requise

- [ ] Guide utilisateur (docteurs)
- [ ] Procédure d'audit CNAM
- [ ] FAQ compliance
- [ ] Security awareness training

### Validation Clinique

```
Phase 1: Internal
- Test cases avec codes complexes
- Validation contre referentiels CNAM

Phase 2: Beta
- ~20 doctors test en production reelle
- Feedback sur pertinence codes
- Rapprochement données CPAM

Phase 3: Go-live
- Monitoring étroit premiers mois
- Ajustements règles basées sur erreurs
```

---

## 📞 Support & Questions

Pour questions de conformité:

1. **RGPD/CNIL**: [contact-legal@saasmed.local](mailto:contact-legal@saasmed.local)
2. **Sécurité**: [security@saasmed.local](mailto:security@saasmed.local)
3. **Médical**: [medical-advisor@saasmed.local](mailto:medical-advisor@saasmed.local)

---

## ⚡ Important Legal Notice

```
This tool is provided "AS-IS" for medical professionals as a DECISION SUPPORT tool.

By using this platform, you acknowledge:
✓ You are a licensed medical professional
✓ You understand this is NOT a diagnostic or treatment tool
✓ You retain full responsibility for billing accuracy & compliance
✓ You have reviewed all applicable regulations
✓ You accept all liability for your use of suggested codes

LA PLATEFORME N'EST PAS UN DIAGNOSTIC.
LE MÉDECIN EST RESPONSABLE DE LA COTATION FINALE.
```

---

**Last Updated:** November 21, 2024  
**Version:** 1.0  
**Status:** Alpha - Consult legal counsel before production
