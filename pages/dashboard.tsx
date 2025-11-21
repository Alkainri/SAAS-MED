// pages/dashboard.tsx - Main dashboard (protected)
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'

const Dashboard: React.FC = () => {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [consultations, setConsultations] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')

    if (!token || !userData) {
      router.push('/login')
      return
    }

    setUser(JSON.parse(userData))
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    router.push('/login')
  }

  if (!user) {
    return <p>Chargement...</p>
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px' }}>
        <h1>Tableau de Bord - SaaS Med</h1>
        <div>
          <p>Bienvenue {user.firstName} {user.lastName}</p>
          <button onClick={handleLogout}>Déconnexion</button>
        </div>
      </header>

      <section style={{ marginBottom: '40px' }}>
        <h2>Nouvelles Consultations</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Annuler' : '+ Nouvelle consultation'}
        </button>

        {showForm && (
          <div style={{ border: '1px solid #ccc', padding: '20px', marginTop: '20px' }}>
            <h3>Créer une consultation</h3>
            <p>Formulaire de consultation (à implémenter complètement)</p>
            {/* TODO: Implement full consultation form */}
          </div>
        )}
      </section>

      <section>
        <h2>Historique Consultations</h2>
        {consultations.length === 0 ? (
          <p>Aucune consultation trouvée.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ border: '1px solid #ddd', padding: '10px' }}>Date</th>
                <th style={{ border: '1px solid #ddd', padding: '10px' }}>Patient</th>
                <th style={{ border: '1px solid #ddd', padding: '10px' }}>Codes</th>
                <th style={{ border: '1px solid #ddd', padding: '10px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* TODO: Render consultations */}
            </tbody>
          </table>
        )}
      </section>

      <footer style={{ marginTop: '60px', borderTop: '1px solid #ccc', paddingTop: '20px' }}>
        <p>
          Besoin d'aide? Consultez la <a href="/docs">documentation</a>
        </p>
      </footer>
    </div>
  )
}

export default Dashboard
