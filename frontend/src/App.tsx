import { useState, useEffect } from 'react';
import Login from './components/Login';
import VotingSystem from './components/VotingSystem';
import AdminDashboard from './components/AdminDashboard';
import './index.css';

interface VoterData {
  token: string;
  class: string;
}

interface AdminData {
  name: string;
  email: string;
}

function App() {
  const [voter, setVoter] = useState<VoterData | null>(null);
  const [admin, setAdmin] = useState<AdminData | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check persistent admin session on mount
  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    const adminName = localStorage.getItem('admin_name');
    const adminEmail = localStorage.getItem('admin_email');

    if (token && adminName && adminEmail) {
      setAdmin({
        name: adminName,
        email: adminEmail
      });
    }
    setCheckingSession(false);
  }, []);

  const handleVoterLogin = (voterData: VoterData) => {
    setVoter(voterData);
  };

  const handleVoterLogout = () => {
    setVoter(null);
  };

  const handleAdminLogin = (adminData: AdminData) => {
    localStorage.setItem('admin_name', adminData.name);
    localStorage.setItem('admin_email', adminData.email);
    setAdmin(adminData);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_name');
    localStorage.removeItem('admin_email');
    setAdmin(null);
  };

  if (checkingSession) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {voter ? (
        <VotingSystem voter={voter} onLogout={handleVoterLogout} />
      ) : admin ? (
        <AdminDashboard admin={admin} onLogout={handleAdminLogout} />
      ) : (
        <Login onVoterLogin={handleVoterLogin} onAdminLogin={handleAdminLogin} />
      )}
    </div>
  );
}

export default App;
