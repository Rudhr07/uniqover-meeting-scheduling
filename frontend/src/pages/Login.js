import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { LogIn } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Login() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get(`${API}/auth/google/url`);
      window.location.href = response.data.url;
    } catch (error) {
      console.error('Login failed:', error);
      toast.error(error.response?.data?.detail || 'Failed to initiate login. Please check if Google OAuth is configured.');
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1761489179568-1b2dcbf395d7?crop=entropy&cs=srgb&fm=jpg&q=85)'
        }}
      >
        <div className="absolute inset-0 bg-primary/80"></div>
      </div>

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 border border-slate-200">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <img 
              src="https://customer-assets.emergentagent.com/job_appointsync-4/artifacts/rnogskbt_uniqover_logo.png" 
              alt="UniQover Logo" 
              className="h-16 w-auto"
            />
          </div>

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold font-heading text-slate-900 tracking-tight mb-2">
              Welcome to UniQover
            </h1>
            <p className="text-base text-text-secondary">
              Meeting Scheduling Platform
            </p>
          </div>

          <Button
            data-testid="google-login-button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full bg-primary text-white hover:bg-primary-hover font-medium py-6 text-base rounded-md shadow-sm transition-all duration-200 hover:-translate-y-0.5"
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Connecting...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                <LogIn className="w-5 h-5" />
                <span>Sign in with Google</span>
              </div>
            )}
          </Button>

          <p className="mt-6 text-center text-sm text-text-muted">
            Company employees only. By signing in, you agree to our terms of service.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;