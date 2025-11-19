import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Menu, Mail, Lock, AlertCircle } from 'lucide-react';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // --- API Call ---
      // This remains the same, assuming your backend is at this endpoint.
      const response = await axios.post('http://localhost:3001/api/auth/login', { email, password });
      
      // --- Token & Navigation ---
      localStorage.setItem('token', response.data.token);
      // We navigate to '/dashboard' now, as '/' might be a landing page.
      // You can change this back to '/' if you prefer.
      navigate('/dashboard'); 

    } catch (error) {
      setError(error.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header - Responsive */}
      <header className="bg-white/80 backdrop-blur-md border-b border-blue-100 px-4 sm:px-6 lg:px-8 py-3 shadow-sm">
        <div className="flex items-center space-x-2 max-w-7xl mx-auto">
          <Menu className="text-blue-600" size={24} />
          <span className="text-xl sm:text-2xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Forms</span>
        </div>
      </header>

      {/* Main Content - Responsive */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="bg-white/95 backdrop-blur rounded-xl shadow-2xl border border-blue-100 p-5 sm:p-6">
            <div className="text-center mb-5">
              <h2 className="text-lg sm:text-xl font-semibold bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent mb-1">Sign in</h2>
              <p className="text-xs sm:text-sm text-slate-600">to continue to Forms</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-300 text-red-800 px-3 py-2 rounded-lg shadow-sm text-xs sm:text-sm">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" size={16} />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm hover:border-blue-400"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" size={16} />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm hover:border-blue-400"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2.5 px-4 text-sm font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Signing in...</span>
                  </>
                ) : 'Sign in'}
              </button>
            </form>

            <div className="mt-4 text-center">
              <Link to="/signup" className="text-blue-600 hover:text-purple-600 text-xs sm:text-sm font-semibold hover:underline transition-colors">
                Don't have an account? Create account
              </Link>
            </div>
          </div>

          <div className="mt-3 text-center text-[10px] sm:text-xs text-gray-500">
            <p>By signing in, you agree to our Terms of Service and Privacy Policy</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
