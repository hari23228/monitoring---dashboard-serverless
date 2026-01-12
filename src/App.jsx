import React from 'react'
import EnhancedDashboardPage from './components/EnhancedDashboardPage'
import { AuthProvider } from './contexts/AuthContext'
import { EnvironmentProvider } from './contexts/EnvironmentContext'

function App() {
  return (
    <AuthProvider>
      <EnvironmentProvider>
        <div className="min-h-screen bg-gray-100">
          <EnhancedDashboardPage />
        </div>
      </EnvironmentProvider>
    </AuthProvider>
  )
}

export default App
