import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/presentation/hooks/auth/useAuth';
import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';
import api from '@/infrastructure/api';
import { getApiBaseUrl } from '@/config/environment';

const ActivationPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { handleGoogleCallback, logout } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'validating' | 'redirecting' | 'error'>('validating');

  useEffect(() => {
    const handleActivation = async () => {
      try {
        const token = searchParams.get('token');

        if (!token) {
          setError('Invalid activation link. No token provided.');
          setStatus('error');
          setTimeout(() => navigate('/login'), 3000);
          return;
        }

        console.log('Activation: Validating token...');
        setStatus('validating');

        // First, validate the token
        const validateResponse = await api.get(`/auth/activation/validate?token=${token}`);
        const { userId, email } = validateResponse.data;

        console.log('Activation: Token valid for user', email);

        // Redirect to Google login with state containing the activation token
        // The token will be used after Google authentication to complete activation
        const authUrl = `${getApiBaseUrl()}/auth/login/google?state=${encodeURIComponent(
          JSON.stringify({ activationToken: token, userId, email })
        )}`;

        console.log('Activation: Redirecting to Google for authentication...');
        setStatus('redirecting');

        // Give user a moment to see the status before redirect
        setTimeout(() => {
          window.location.href = authUrl;
        }, 500);

      } catch (err: any) {
        console.error('Activation: Error:', err);
        const message =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          'Failed to process activation link';
        setError(message);
        setStatus('error');
        setTimeout(() => navigate('/login'), 5000);
      }
    };

    handleActivation();
  }, [searchParams, navigate]);

  if (status === 'error' && error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="mb-4">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Activation Failed</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <p className="text-sm text-gray-500">Redirecting to login page...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <LoadingSpinner />
        <h2 className="mt-6 text-2xl font-bold text-gray-900 mb-2">
          {status === 'validating' && 'Validating Activation Link'}
          {status === 'redirecting' && 'Redirecting to Google'}
        </h2>
        <p className="text-gray-600">
          {status === 'validating' && 'Please wait while we verify your activation link...'}
          {status === 'redirecting' && 'Please sign in with your Google account to activate...'}
        </p>
      </div>
    </div>
  );
};

export default ActivationPage;
