import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/presentation/hooks/auth/useAuth'
import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner'
import { AuthResponse } from '@/domain/auth/entities/User'

const GoogleCallbackPage: React.FC = () => {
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

        // Get the data parameter from the URL
        const dataParam = searchParams.get('data')
        
        console.log('GoogleCallback: Data parameter exists:', !!dataParam)

        if (dataParam) {
          try {
            const decodedData = decodeURIComponent(dataParam)
            const authResponse: AuthResponse = JSON.parse(decodedData)
            
            console.log('GoogleCallback: Parsed auth response:', {
              hasAccessToken: !!authResponse.accessToken,
              hasRefreshToken: !!authResponse.refreshToken,
              user: authResponse.user ? { id: authResponse.user.id, email: authResponse.user.email, name: authResponse.user.name } : null,
              isActive: authResponse.user?.isActive,
              role: authResponse.user?.role
            })

            if (authResponse.accessToken && authResponse.refreshToken && authResponse.user) {
              handleGoogleCallback(authResponse)
              console.log('GoogleCallback: Auth callback completed')
              // Navigation is handled by handleGoogleCallback
            } else {
              console.error('GoogleCallback: Missing required data in response')
              setError('Authentication failed. Missing required data.')
              setTimeout(() => navigate('/login'), 3000)
            }
          } catch (parseError) {
            console.error('GoogleCallback: Error parsing auth data:', parseError)
            setError('Failed to parse authentication data.')
            setTimeout(() => navigate('/login'), 3000)
          }
        } else {
          console.error('GoogleCallback: Missing data parameter')
          setError('Authentication failed. No data received.')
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

export default GoogleCallbackPage
