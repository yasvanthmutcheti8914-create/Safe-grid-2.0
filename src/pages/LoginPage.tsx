import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Lock, User, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('operator');
  const [password, setPassword] = useState('operator123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await login(username, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    try {
      setLoading(true);
      setError('');
      await login(u, p);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1712] text-[#ECFDF5] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#12241C] border border-[#1F3A2E] rounded-xl p-8 space-y-6 shadow-2xl">
        {/* Brand */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-[#1F3A2E] border border-[#34D399]/40 rounded-xl flex items-center justify-center mx-auto text-[#34D399] shadow-md">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#ECFDF5]">
            SafeGrid AI
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            Public Safety Monitoring & Behaviour Detection Platform
          </p>
        </div>

        {/* Ethical Limitation Notice */}
        <div className="bg-[#0B1712] border border-[#1F3A2E] rounded-md p-3 text-[11px] text-[#9CA3AF] leading-relaxed">
          <strong className="text-[#34D399]">Notice:</strong> AI flags possible incidents. People verify evidence. Authorized responders decide what happens next.
        </div>

        {error && (
          <div className="bg-red-950/80 border border-red-800 rounded-md p-3 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] uppercase mb-1">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#6B7280] absolute left-3 top-3" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-[#0B1712] border border-[#1F3A2E] rounded-md pl-9 pr-3 py-2 text-xs text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] uppercase mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6B7280] absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0B1712] border border-[#1F3A2E] rounded-md pl-9 pr-3 py-2 text-xs text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold py-2.5 rounded-md text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            {loading ? 'Authenticating...' : 'Sign In to SafeGrid Control Room'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Role Selection for Hackathon Reviewers */}
        <div className="border-t border-[#1F3A2E] pt-4 space-y-2">
          <span className="text-[10px] uppercase font-bold text-[#6B7280] block text-center">
            One-Click Demo Credentials
          </span>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => handleQuickLogin('operator', 'operator123')}
              className="bg-[#0B1712] hover:bg-[#183025] border border-[#1F3A2E] p-2 rounded text-center text-[#34D399] font-medium transition-colors"
            >
              Operator
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('admin', 'admin123')}
              className="bg-[#0B1712] hover:bg-[#183025] border border-[#1F3A2E] p-2 rounded text-center text-[#ECFDF5] font-medium transition-colors"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('viewer', 'viewer123')}
              className="bg-[#0B1712] hover:bg-[#183025] border border-[#1F3A2E] p-2 rounded text-center text-[#9CA3AF] font-medium transition-colors"
            >
              Viewer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
