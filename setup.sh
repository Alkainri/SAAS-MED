#!/bin/bash
# setup.sh - Script de configuration initiale du projet

set -e

echo "🚀 SaaS Med - Script de configuration"
echo "======================================"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé"
    echo "   Installez Node.js 18+ depuis https://nodejs.org"
    exit 1
fi

echo "✅ Node.js $(node --version) trouvé"

# Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm n'est pas installé"
    exit 1
fi

echo "✅ npm $(npm --version) trouvé"

# Install dependencies
echo ""
echo "📦 Installation des dépendances..."
npm install

# Generate Prisma Client
echo ""
echo "🔧 Génération du client Prisma..."
npm run prisma:generate

# Create .env.local if not exists
if [ ! -f .env.local ]; then
    echo ""
    echo "📝 Création de .env.local..."
    cp .env.example .env.local
    echo "⚠️  Configurez .env.local avec vos clés API!"
else
    echo "✅ .env.local existe déjà"
fi

echo ""
echo "✅ Configuration terminée!"
echo ""
echo "Prochaines étapes:"
echo "1. Configurez .env.local avec vos variables d'environnement"
echo "2. Lancez Docker: docker-compose up -d"
echo "3. Initialisez la DB: npm run db:push"
echo "4. Démarrez le dev server: npm run dev"
echo ""
