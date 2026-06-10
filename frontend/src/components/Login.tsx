import React, { useState } from 'react';
import api from '../services/api';
import { KeyRound, Lock, Mail, Vote, AlertCircle, Loader2 } from 'lucide-react';

interface LoginProps {
  onVoterLogin: (voterData: { token: string; class: string }) => void;
  onAdminLogin: (adminData: { name: string; email: string }) => void;
}

export default function Login({ onVoterLogin, onAdminLogin }: LoginProps) {
  const [activeTab, setActiveTab] = useState<'voter' | 'admin'>('voter');
  
  // Voter Form State
  const [token, setToken] = useState('');
  const [voterError, setVoterError] = useState('');
  const [voterLoading, setVoterLoading] = useState(false);

  // Admin Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  const handleVoterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) {
      setVoterError('Silakan masukkan token pemilihan Anda.');
      return;
    }

    setVoterError('');
    setVoterLoading(true);

    try {
      const response = await api.post('/voter/validate', { token: token.trim() });
      if (response.data.valid) {
        onVoterLogin(response.data.token);
      }
    } catch (err: any) {
      setVoterError(
        err.response?.data?.message || 
        'Terjadi kesalahan saat memverifikasi token. Pastikan koneksi server aktif.'
      );
    } finally {
      setVoterLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setAdminError('Silakan masukkan email dan password admin.');
      return;
    }

    setAdminError('');
    setAdminLoading(true);

    try {
      const response = await api.post('/admin/login', {
        email: email.trim(),
        password: password,
      });

      const { token, user } = response.data;
      localStorage.setItem('admin_token', token);
      onAdminLogin(user);
    } catch (err: any) {
      setAdminError(
        err.response?.data?.message || 
        'Email atau password salah. Pastikan kredensial Anda benar.'
      );
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-container">
        
        {/* Brand/Header */}
        <div style={{ marginBottom: '40px' }}>
          <div style={{ display: 'inline-flex', padding: '16px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '24px', marginBottom: '16px', color: '#a78bfa' }}>
            <Vote size={48} />
          </div>
          <h1 className="brand-title">E-Voting OSIS</h1>
          <p className="brand-subtitle">Sistem Pemilihan Ketua dan Wakil Ketua OSIS Terpercaya</p>
        </div>

        {/* Tab Selection */}
        <div className="login-tabs">
          <button 
            type="button" 
            className={`login-tab ${activeTab === 'voter' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('voter');
              setVoterError('');
              setAdminError('');
            }}
          >
            Voter (Siswa)
          </button>
          <button 
            type="button" 
            className={`login-tab ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('admin');
              setVoterError('');
              setAdminError('');
            }}
          >
            Administrator
          </button>
        </div>

        {/* Voter Section */}
        {activeTab === 'voter' && (
          <div className="glass-card">
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '8px', textAlign: 'left' }}>Mulai Memilih</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px', textAlign: 'left' }}>
              Masukkan kode token unik yang telah dibagikan oleh panitia pemilihan.
            </p>

            {voterError && (
              <div className="alert alert-error">
                <AlertCircle size={20} style={{ flexShrink: 0 }} />
                <span>{voterError}</span>
              </div>
            )}

            <form onSubmit={handleVoterSubmit}>
              <div className="form-group">
                <label htmlFor="token">Token Pemilihan</label>
                <div style={{ position: 'relative' }}>
                  <KeyRound size={20} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="token"
                    type="text"
                    className="input-control"
                    placeholder="Contoh: OSIS-7A-XXXX"
                    style={{ paddingLeft: '48px', textTransform: 'uppercase' }}
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    disabled={voterLoading}
                    autoComplete="off"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%', padding: '14px', marginTop: '8px' }}
                disabled={voterLoading}
              >
                {voterLoading ? (
                  <>
                    <Loader2 className="spinner" size={20} style={{ margin: 0, animation: 'spin 1s linear infinite' }} />
                    <span>Memverifikasi Token...</span>
                  </>
                ) : (
                  <span>Masuk ke Bilik Suara</span>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Admin Section */}
        {activeTab === 'admin' && (
          <div className="glass-card">
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '8px', textAlign: 'left' }}>Dashboard Admin</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px', textAlign: 'left' }}>
              Masuk sebagai administrator untuk memantau hasil dan mengelola kandidat.
            </p>

            {adminError && (
              <div className="alert alert-error">
                <AlertCircle size={20} style={{ flexShrink: 0 }} />
                <span>{adminError}</span>
              </div>
            )}

            <form onSubmit={handleAdminSubmit}>
              <div className="form-group">
                <label htmlFor="email">Email Administrator</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={20} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="email"
                    type="email"
                    className="input-control"
                    placeholder="admin@osis.com"
                    style={{ paddingLeft: '48px' }}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={adminLoading}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={20} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="password"
                    type="password"
                    className="input-control"
                    placeholder="••••••••"
                    style={{ paddingLeft: '48px' }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={adminLoading}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%', padding: '14px', marginTop: '8px' }}
                disabled={adminLoading}
              >
                {adminLoading ? (
                  <>
                    <Loader2 className="spinner" size={20} style={{ margin: 0, animation: 'spin 1s linear infinite' }} />
                    <span>Mengautentikasi...</span>
                  </>
                ) : (
                  <span>Login Admin</span>
                )}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
