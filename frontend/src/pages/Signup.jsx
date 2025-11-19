import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Menu, Mail, Lock, User, Phone, AlertCircle, CheckCircle } from 'lucide-react';

function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [contact, setContact] = useState(''); // Added from your code
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Basic frontend validation for password
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    
    setLoading(true);
    setError('');
    try {
      // --- API Call ---
      await axios.post('http://localhost:3001/api/auth/signup', { name, email, password, contact });
      setSuccess(true);
      // Redirect to login after 3 seconds
      setTimeout(() => navigate('/login'), 3000);

    } catch (error) {
      setError(error.response?.data?.error || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // --- Success Screen ---
  // This screen is shown after a successful signup
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4">
        <div className="max-w-sm w-full bg-white/95 backdrop-blur rounded-xl shadow-2xl border border-green-100 p-6">
          <div className="flex flex-col items-center text-center">
            <CheckCircle className="w-14 h-14 sm:w-16 sm:h-16 text-green-600 mx-auto mb-3" />
            <h2 className="text-lg sm:text-xl font-semibold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-2">Account Created!</h2>
            <p className="text-sm text-slate-700 mb-3">
              Your account has been created successfully.
            </p>
            <p className="text-xs sm:text-sm text-gray-500">Redirecting to login page...</p>
          </div>
        </div>
      </div>
    );
  }

  // --- Main Signup Form ---
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4">
      
      <div className="max-w-sm w-full">
        {/* --- Modern Signup Card --- */}
        <div className="bg-white/95 backdrop-blur rounded-xl shadow-2xl border border-blue-100 p-5 sm:p-6">
          
          {/* 1. Integrated Header/Logo */}
          <div className="flex flex-col items-center mb-5">
            <div className="flex items-center mb-2">
              <Menu className="text-blue-600" size={24} />
              <span className="text-xl sm:text-2xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent ml-2">Forms</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent">Create your account</h2>
            <p className="text-xs sm:text-sm text-slate-600">Get started in seconds</p>
          </div>

          {/* 2. Main Form */}
          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            
            {/* Modernized Error Display */}
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-300 text-red-800 px-3 py-2 rounded-lg shadow-sm text-xs sm:text-sm">
                <AlertCircle className="text-red-600 shrink-0" size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Input: Full Name */}
            <div>
              <label htmlFor="name" className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" size={16} />
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm hover:border-blue-400"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
            
            {/* Input: Email */}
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
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Input: Password */}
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
                  minLength="6"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm hover:border-blue-400"
                  placeholder="Create a password (min 6)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {/* Input: Contact Number (Optional) */}
            <div>
              <label htmlFor="contact" className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">
                Contact Number <span className="text-slate-500">(Optional)</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" size={16} />
                <input
                  id="contact"
                  name="contact"
                  type="tel"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm hover:border-blue-400"
                  placeholder="Your phone number"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
            </div>

            {/* Submit Button with Loading Spinner */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2.5 px-4 text-sm rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300 ease-in-out shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating...</span>
                </>
              ) : (
                'Create account'
              )}
            </button>
          </form>

          {/* Footer Link to Login */}
          <div className="mt-4 text-center">
            <Link to="/login" className="text-blue-600 hover:text-purple-600 hover:underline text-xs sm:text-sm font-semibold transition-colors">
              Already have an account? Sign in
            </Link>
          </div>
        </div>

        {/* --- Footer Text --- */}
        <div className="mt-3 text-center text-[10px] sm:text-xs text-gray-500">
          <p>By creating an account, you agree to our Terms of Service</p>
        </div>
      </div>
    </div>
  );
}

export default Signup;