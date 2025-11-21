import React, { useState } from 'react'
import type { NextPage } from 'next'

const Home: NextPage = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', padding: '20px' }}>
      <header>
        <h1>🏥 SaaS Med - Cotation Médicale Automatisée</h1>
        <p>Simplifiez la facturation de vos consultations avec l'IA</p>
      </header>

      <section style={{ marginTop: '40px' }}>
        {!isLoggedIn ? (
          <div>
            <h2>Bienvenue</h2>
            <p>
              Connectez-vous ou créez un compte pour commencer à générer automatiquement vos codes
              de cotation NGAP/T2A/CCAM.
            </p>
            <button onClick={() => setIsLoggedIn(true)}>Se connecter</button>
          </div>
        ) : (
          <div>
            <h2>Tableau de bord</h2>
            <p>Application en développement. Consultations bientôt disponibles.</p>
          </div>
        )}
      </section>

      <footer style={{ marginTop: '60px', borderTop: '1px solid #ccc', paddingTop: '20px' }}>
        <p>
          © 2024 SaaS Med. Respecte RGPD et normes médicales. En développement.
        </p>
      </footer>
    </div>
  )
}

export default Home
