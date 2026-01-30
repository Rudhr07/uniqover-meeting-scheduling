import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function AuthCallback() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      const errorParam = searchParams.get('error');

      if (errorParam) {
        setError('Authentication failed. Please try again.');
        toast.error('Authentication failed');
        setTimeout(() => navigate('/login'), 2000);
        return;
      }

      if (!code) {
        setError('No authorization code received.');
        setTimeout(() => navigate('/login'), 2000);
        return;
      }

      try {
        const response = await axios.post(`${API}/auth/google/callback`, null, {
          params: { code }
        });

        const { access_token, user } = response.data;
        login(access_token, user);
        toast.success('Login successful!');
        navigate('/dashboard');
      } catch (error) {
        console.error('Callback error:', error);
        setError(error.response?.data?.detail || 'Authentication failed. Please try again.');
        toast.error(error.response?.data?.detail || 'Authentication failed');
        setTimeout(() => navigate('/login'), 2000);
      }
    };

    handleCallback();
  }, [searchParams, login, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        {!error ? (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <h2 className="mt-6 text-xl font-heading font-semibold text-slate-900">
              Completing sign in...
            </h2>
            <p className="mt-2 text-text-secondary">Please wait while we authenticate you.</p>
          </>
        ) : (
          <>
            <div className="text-red-500 text-5xl mb-4">✕</div>
            <h2 className="text-xl font-heading font-semibold text-slate-900">{error}</h2>
            <p className="mt-2 text-text-secondary">Redirecting to login page...</p>
          </>
        )}
      </div>
    </div>
  );
}

export default AuthCallback;