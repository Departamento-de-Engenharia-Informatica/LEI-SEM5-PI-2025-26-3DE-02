import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { LoadingSpinner } from '@/components/ui/loading-spinner'

const GoogleCallback: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { handleGoogleCallback } = useAuth()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log('GoogleCallback: Processing authentication...')
        
        // Check for error in URL
        const errorParam = searchParams.get('error')
        if (errorParam) {
          console.error('GoogleCallback: Error from backend:', errorParam)
          setError(`Authentication failed: ${errorParam}`)
          setTimeout(() => navigate('/login'), 3000)
          return
        }

        // Get token and user from query params
        const token = searchParams.get('token')
        const userStr = searchParams.get('user')

        console.log('GoogleCallback: Token exists:', !!token)
        console.log('GoogleCallback: User data exists:', !!userStr)

        if (token && userStr) {
          try {
            const user = JSON.parse(decodeURIComponent(userStr))
            console.log('GoogleCallback: Parsed user:', user)
            handleGoogleCallback(token, user)
            console.log('GoogleCallback: Auth callback completed, navigating to /')
            // Navigation is handled by handleGoogleCallback
          } catch (parseError) {
            console.error('GoogleCallback: Error parsing user data:', parseError)
            setError('Failed to parse user data.')
            setTimeout(() => navigate('/login'), 3000)
          }
        } else {
          console.error('GoogleCallback: Missing token or user data')
          setError('Authentication failed. No token received.')
          setTimeout(() => navigate('/login'), 3000)
        }
      } catch (err) {
        console.error('GoogleCallback: Error processing callback:', err)
        setError('Authentication error. Redirecting to login...')
        setTimeout(() => navigate('/login'), 3000)
      }
    }

    handleCallback()
  }, [searchParams, navigate, handleGoogleCallback])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-red-600 text-lg font-semibold mb-2">Authentication Error</div>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <LoadingSpinner />
        <p className="mt-4 text-gray-600">Completing sign in...</p>
      </div>
    </div>
  )
}

export default GoogleCallback
