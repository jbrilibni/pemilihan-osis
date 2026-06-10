import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  BarChart3, Users, Award, Percent, Plus, Edit2, Trash2, 
  Search, Download, RefreshCw, Trash, LogOut, X, Save, Image, CheckCircle2 
} from 'lucide-react';

interface Candidate {
  id: number;
  candidate_number: number;
  name: string;
  photo: string | null;
  votes_count?: number;
  vision?: string;
  mission?: string;
}

interface ClassTurnout {
  class: string;
  total: number;
  voted: number;
}

interface VoterToken {
  id: number;
  token: string;
  class: string;
  is_used: boolean;
  voted_at: string | null;
}

interface DashboardData {
  summary: {
    total_candidates: number;
    total_voters: number;
    votes_cast: number;
    turnout_percentage: number;
  };
  results: Candidate[];
  class_turnout: ClassTurnout[];
  tokens: VoterToken[];
}

interface AdminDashboardProps {
  admin: { name: string; email: string };
  onLogout: () => void;
}

type TabType = 'results' | 'candidates' | 'tokens' | 'settings';

export default function AdminDashboard({ admin, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('results');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search filter for tokens
  const [searchToken, setSearchToken] = useState('');

  // Generation state
  const [tokenClass, setTokenClass] = useState('');
  const [tokenQty, setTokenQty] = useState(30);
  const [isGenerating, setIsGenerating] = useState(false);

  // Candidate CRUD modal states
  const [showCandidateModal, setShowCandidateModal] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [candidateForm, setCandidateForm] = useState({
    candidate_number: '',
    name: '',
    vision: '',
    mission: '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Danger zone confirmations
  const [confirmResetVotes, setConfirmResetVotes] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  // Fetch all dashboard data
  const fetchDashboardData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get('/admin/dashboard');
      setData(response.data);
      setError('');
    } catch (err: any) {
      if (err.response?.status === 401) {
        onLogout(); // Token expired or invalid
      } else {
        setError('Gagal memuat data dashboard. Silakan periksa koneksi backend.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Auto-refresh stats every 10 seconds if on the results tab
    const interval = setInterval(() => {
      if (activeTab === 'results') {
        fetchDashboardData(true);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [activeTab]);

  // Token Generation
  const handleGenerateTokens = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenClass.trim()) {
      alert('Silakan masukkan nama kelas (contoh: 8A).');
      return;
    }
    setIsGenerating(true);
    try {
      await api.post('/admin/tokens/generate', {
        class: tokenClass.trim(),
        qty: tokenQty,
      });
      setTokenClass('');
      fetchDashboardData(true);
      alert(`Berhasil membuat ${tokenQty} token baru untuk kelas ${tokenClass.toUpperCase()}`);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Gagal menghasilkan token.');
    } finally {
      setIsGenerating(false);
    }
  };

  // CSV Exporter
  const handleExportTokens = () => {
    if (!data || data.tokens.length === 0) return;
    
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Token Code,Class,Status,Voted At\n';
    
    data.tokens.forEach((t) => {
      const status = t.is_used ? 'Sudah Memilih' : 'Belum Memilih';
      const votedAt = t.voted_at ? new Date(t.voted_at).toLocaleString() : '-';
      csvContent += `"${t.token}","${t.class}","${status}","${votedAt}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `token_pemilih_osis_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Candidate Actions
  const openAddCandidateModal = () => {
    setEditingCandidate(null);
    setCandidateForm({
      candidate_number: '',
      name: '',
      vision: '',
      mission: '',
    });
    setPhotoFile(null);
    setPhotoPreview(null);
    setShowCandidateModal(true);
  };

  const openEditCandidateModal = async (candidate: Candidate) => {
    setLoading(true);
    try {
      const response = await api.get(`/admin/candidates/${candidate.id}`);
      const details = response.data;
      setEditingCandidate(candidate);
      setCandidateForm({
        candidate_number: details.candidate_number.toString(),
        name: details.name,
        vision: details.vision,
        mission: details.mission,
      });
      setPhotoFile(null);
      setPhotoPreview(details.photo);
      setShowCandidateModal(true);
    } catch (err: any) {
      alert('Gagal memuat detail kandidat.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCandidate = async (id: number, name: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus kandidat "${name}"?`)) return;
    try {
      await api.delete(`/admin/candidates/${id}`);
      fetchDashboardData(true);
      alert('Kandidat berhasil dihapus.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Gagal menghapus kandidat.');
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleCandidateFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { candidate_number, name, vision, mission } = candidateForm;
    if (!candidate_number || !name || !vision || !mission) {
      alert('Silakan lengkapi semua bidang.');
      return;
    }

    setFormSubmitting(true);

    const formData = new FormData();
    formData.append('candidate_number', candidate_number);
    formData.append('name', name);
    formData.append('vision', vision);
    formData.append('mission', mission);
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    try {
      if (editingCandidate) {
        // Laravel PUT workaround for FormData/File uploads
        formData.append('_method', 'PUT');
        await api.post(`/admin/candidates/${editingCandidate.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        alert('Kandidat berhasil diperbarui.');
      } else {
        await api.post('/admin/candidates', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        alert('Kandidat berhasil ditambahkan.');
      }
      setShowCandidateModal(false);
      fetchDashboardData(true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Terjadi kesalahan saat menyimpan data kandidat.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Reset Commands
  const handleResetVotes = async () => {
    try {
      const response = await api.post('/admin/reset', { action: 'reset_votes' });
      alert(response.data.message);
      setConfirmResetVotes(false);
      fetchDashboardData();
    } catch (err: any) {
      alert('Gagal mereset suara.');
    }
  };

  const handleDeleteAll = async () => {
    try {
      const response = await api.post('/admin/reset', { action: 'delete_all' });
      alert(response.data.message);
      setConfirmDeleteAll(false);
      fetchDashboardData();
    } catch (err: any) {
      alert('Gagal menghapus data.');
    }
  };

  // Filter Tokens
  const filteredTokens = data?.tokens.filter(t => 
    t.token.toLowerCase().includes(searchToken.toLowerCase()) ||
    t.class.toLowerCase().includes(searchToken.toLowerCase())
  ) || [];

  if (loading && !data) {
    return (
      <div className="spinner-container" style={{ minHeight: '100vh' }}>
        <div className="spinner"></div>
        <p style={{ color: 'var(--text-secondary)' }}>Memuat dashboard admin...</p>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-logo">
          <Award size={24} style={{ color: 'var(--accent-purple)' }} />
          <span>Admin <span>OSIS</span></span>
        </div>

        <ul className="sidebar-menu">
          <li className={`sidebar-item ${activeTab === 'results' ? 'active' : ''}`}>
            <button type="button" onClick={() => setActiveTab('results')}>
              <BarChart3 size={18} /> Hasil Pemilihan
            </button>
          </li>
          <li className={`sidebar-item ${activeTab === 'candidates' ? 'active' : ''}`}>
            <button type="button" onClick={() => setActiveTab('candidates')}>
              <Award size={18} /> Kelola Kandidat
            </button>
          </li>
          <li className={`sidebar-item ${activeTab === 'tokens' ? 'active' : ''}`}>
            <button type="button" onClick={() => setActiveTab('tokens')}>
              <Users size={18} /> Token Pemilih
            </button>
          </li>
          <li className={`sidebar-item ${activeTab === 'settings' ? 'active' : ''}`}>
            <button type="button" onClick={() => setActiveTab('settings')}>
              <RefreshCw size={18} /> Pengaturan
            </button>
          </li>
        </ul>

        <div className="sidebar-footer">
          <div style={{ padding: '0 12px 16px', textAlign: 'left' }}>
            <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{admin.name}</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{admin.email}</p>
          </div>
          <button 
            type="button" 
            className="btn btn-secondary" 
            style={{ width: '100%', padding: '10px 16px', fontSize: '0.85rem' }} 
            onClick={onLogout}
          >
            <LogOut size={16} /> Keluar
          </button>
        </div>
      </aside>

      {/* Main Admin View */}
      <main className="admin-main">
        <header className="admin-navbar">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
            {activeTab === 'results' && 'Hasil Suara Masuk'}
            {activeTab === 'candidates' && 'Manajemen Calon Ketua OSIS'}
            {activeTab === 'tokens' && 'Daftar Token Akses Pemilih'}
            {activeTab === 'settings' && 'Pengaturan Sistem Pemilihan'}
          </h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <div className="badge badge-admin">Server Online</div>
          </div>
        </header>

        {error && (
          <div style={{ padding: '24px 40px 0' }}>
            <div className="alert alert-error">
              <X size={20} />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div style={{ padding: '32px 40px', flex: 1 }}>

          {/* TAB 1: Live Results Dashboard */}
          {activeTab === 'results' && data && (
            <div>
              {/* Stats Widgets */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Total Kandidat</div>
                    <div className="stat-value">{data.summary.total_candidates}</div>
                  </div>
                  <div className="stat-icon-wrap stat-icon-1">
                    <Award size={24} />
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Total Daftar Token</div>
                    <div className="stat-value">{data.summary.total_voters}</div>
                  </div>
                  <div className="stat-icon-wrap stat-icon-1">
                    <Users size={24} />
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Suara Masuk</div>
                    <div className="stat-value">{data.summary.votes_cast}</div>
                  </div>
                  <div className="stat-icon-wrap stat-icon-2">
                    <CheckCircle2 size={24} />
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Persentase Partisipasi</div>
                    <div className="stat-value">{data.summary.turnout_percentage}%</div>
                  </div>
                  <div className="stat-icon-wrap stat-icon-3">
                    <Percent size={24} />
                  </div>
                </div>
              </div>

              {/* Graphic Panels */}
              <div className="dashboard-panels">
                {/* Horizontal Live Vote Shares */}
                <div className="panel-card">
                  <h3 className="panel-title">Perolehan Suara Calon</h3>
                  <div className="results-list">
                    {data.results.length === 0 ? (
                      <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>
                        Belum ada kandidat yang terdaftar.
                      </p>
                    ) : (
                      data.results.map((candidate) => {
                        const votes = candidate.votes_count || 0;
                        const percentage = data.summary.votes_cast > 0 
                          ? Math.round((votes / data.summary.votes_cast) * 100) 
                          : 0;

                        return (
                          <div key={candidate.id} className="result-item">
                            {candidate.photo ? (
                              <img src={candidate.photo} alt={candidate.name} className="result-avatar" />
                            ) : (
                              <div className="result-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--text-muted)' }}>
                                {candidate.candidate_number}
                              </div>
                            )}
                            <div className="result-details">
                              <div className="result-candidate-info">
                                <span className="result-candidate-name">
                                  No. 0{candidate.candidate_number} - {candidate.name}
                                </span>
                                <span className="result-candidate-votes">
                                  {votes} Suara ({percentage}%)
                                </span>
                              </div>
                              <div className="result-bar-bg">
                                <div 
                                  className="result-bar-fill" 
                                  style={{ width: `${percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Vertical Turnout by Class */}
                <div className="panel-card">
                  <h3 className="panel-title">Partisipasi Per Kelas</h3>
                  {data.class_turnout.length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>
                      Belum ada token kelas terdaftar.
                    </p>
                  ) : (
                    <div>
                      <div className="class-chart-container">
                        {data.class_turnout.map((cls) => {
                          const percent = cls.total > 0 ? Math.round((cls.voted / cls.total) * 100) : 0;
                          return (
                            <div key={cls.class} className="class-bar-group">
                              <span className="class-bar-percent">{percent}%</span>
                              <div className="class-bar-outer">
                                <div 
                                  className="class-bar-inner" 
                                  style={{ height: `${percent}%` }}
                                ></div>
                              </div>
                              <span className="class-bar-label">{cls.class}</span>
                            </div>
                          );
                        })}
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '12px' }}>
                        Grafik di atas menunjukkan rasio suara masuk dibanding total token terdistribusi.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Candidates CRUD */}
          {activeTab === 'candidates' && data && (
            <div className="glass-card" style={{ padding: '24px' }}>
              <div className="admin-card-header">
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Daftar Pasangan Calon</h3>
                <button type="button" className="btn btn-primary" onClick={openAddCandidateModal}>
                  <Plus size={16} /> Tambah Kandidat
                </button>
              </div>

              <div className="manage-table-container">
                <table className="manage-table">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>No. Urut</th>
                      <th style={{ width: '100px' }}>Foto</th>
                      <th>Nama Pasangan Calon</th>
                      <th>Visi & Misi</th>
                      <th style={{ width: '120px', textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px' }}>
                          Belum ada kandidat. Silakan tambahkan kandidat baru.
                        </td>
                      </tr>
                    ) : (
                      data.results.map((candidate) => (
                        <tr key={candidate.id}>
                          <td style={{ fontWeight: 800, fontSize: '1.1rem' }}>0{candidate.candidate_number}</td>
                          <td>
                            {candidate.photo ? (
                              <img src={candidate.photo} alt={candidate.name} style={{ width: '50px', height: '50px', borderRadius: '6px', objectFit: 'cover' }} />
                            ) : (
                              <div style={{ width: '50px', height: '50px', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                                0{candidate.candidate_number}
                              </div>
                            )}
                          </td>
                          <td style={{ fontWeight: 700 }}>{candidate.name}</td>
                          <td>
                            <div style={{ maxWidth: '400px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                              <p style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: '4px' }}>
                                <strong>Visi:</strong> {candidate.vision}
                              </p>
                            </div>
                          </td>
                          <td>
                            <div className="action-buttons" style={{ justifyContent: 'center' }}>
                              <button 
                                type="button" 
                                className="btn-icon" 
                                title="Edit"
                                onClick={() => openEditCandidateModal(candidate)}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button 
                                type="button" 
                                className="btn-icon btn-icon-delete" 
                                title="Hapus"
                                onClick={() => handleDeleteCandidate(candidate.id, candidate.name)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Voter Tokens */}
          {activeTab === 'tokens' && data && (
            <div className="glass-card" style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '32px', marginBottom: '24px' }}>
                
                {/* Generate Form */}
                <div style={{ borderRight: '1px solid var(--glass-border)', paddingRight: '32px', textAlign: 'left' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>Buat Token Baru</h3>
                  <form onSubmit={handleGenerateTokens}>
                    <div className="form-group">
                      <label htmlFor="tokenClass">Kelas/Tingkat</label>
                      <input 
                        id="tokenClass"
                        type="text" 
                        className="input-control" 
                        placeholder="Contoh: 8A, 9B, STAF" 
                        value={tokenClass}
                        onChange={(e) => setTokenClass(e.target.value)}
                        disabled={isGenerating}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="tokenQty">Jumlah Token</label>
                      <input 
                        id="tokenQty"
                        type="number" 
                        className="input-control" 
                        min="1" 
                        max="200" 
                        value={tokenQty}
                        onChange={(e) => setTokenQty(parseInt(e.target.value) || 1)}
                        disabled={isGenerating}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isGenerating}>
                      {isGenerating ? 'Menghasilkan...' : 'Buat Token'}
                    </button>
                  </form>
                </div>

                {/* Tokens display controls */}
                <div style={{ textAlign: 'left' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>Filter & Ekspor</h3>
                  <div className="token-controls">
                    <div className="search-input-wrap">
                      <Search className="search-icon" size={16} />
                      <input 
                        type="text" 
                        className="input-control" 
                        placeholder="Cari token atau kelas..." 
                        value={searchToken}
                        onChange={(e) => setSearchToken(e.target.value)}
                      />
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={handleExportTokens}
                      disabled={data.tokens.length === 0}
                    >
                      <Download size={16} /> Ekspor CSV
                    </button>
                  </div>

                  {/* Token Grid list */}
                  <div className="token-list-grid">
                    {filteredTokens.length === 0 ? (
                      <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        Tidak ada token yang cocok.
                      </div>
                    ) : (
                      filteredTokens.map((t) => (
                        <div key={t.id} className="token-card">
                          <div style={{ textAlign: 'left' }}>
                            <div className="token-code">{t.token}</div>
                            <div className="token-class-tag">Kelas {t.class}</div>
                          </div>
                          <span className={`token-status ${t.is_used ? 'status-used' : 'status-unused'}`}>
                            {t.is_used ? 'Sudah' : 'Belum'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 4: Settings */}
          {activeTab === 'settings' && (
            <div className="glass-card card-danger-zone">
              <h3 className="danger-header">Zona Berbahaya</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px', textAlign: 'left' }}>
                Tindakan di bawah ini bersifat destruktif dan akan mengubah data pemilihan secara permanen di database.
              </p>

              <div className="settings-section">
                
                {/* Reset Votes */}
                <div className="danger-item">
                  <div className="danger-info">
                    <h5>Reset Hasil Suara</h5>
                    <p>Menghapus semua suara yang telah masuk dari database dan mereset status semua token menjadi belum digunakan.</p>
                  </div>
                  <div>
                    {confirmResetVotes ? (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button type="button" className="btn btn-secondary" style={{ padding: '8px 12px' }} onClick={() => setConfirmResetVotes(false)}>
                          Batal
                        </button>
                        <button type="button" className="btn btn-danger" style={{ padding: '8px 12px' }} onClick={handleResetVotes}>
                          Ya, Reset
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="btn btn-secondary" style={{ borderColor: 'rgba(244, 63, 94, 0.4)', color: '#fda4af' }} onClick={() => setConfirmResetVotes(true)}>
                        <RefreshCw size={16} /> Reset Suara
                      </button>
                    )}
                  </div>
                </div>

                {/* Delete All Tokens & Votes */}
                <div className="danger-item">
                  <div className="danger-info">
                    <h5>Wipe Seluruh Data (Suara & Token)</h5>
                    <p>Menghapus seluruh rekaman suara masuk sekaligus menghapus seluruh token pemilih dari sistem database.</p>
                  </div>
                  <div>
                    {confirmDeleteAll ? (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button type="button" className="btn btn-secondary" style={{ padding: '8px 12px' }} onClick={() => setConfirmDeleteAll(false)}>
                          Batal
                        </button>
                        <button type="button" className="btn btn-danger" style={{ padding: '8px 12px' }} onClick={handleDeleteAll}>
                          Ya, Wipe Data
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="btn btn-danger" onClick={() => setConfirmDeleteAll(true)}>
                        <Trash size={16} /> Wipe Semua Data
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      </main>

      {/* CRUD MODAL FORM FOR CANDIDATE */}
      {showCandidateModal && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '580px', textAlign: 'left' }}>
            <button type="button" className="modal-close" onClick={() => setShowCandidateModal(false)}>
              <X size={20} />
            </button>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '24px' }}>
              {editingCandidate ? `Edit Kandidat Urut 0${editingCandidate.candidate_number}` : 'Tambah Kandidat Baru'}
            </h3>

            <form onSubmit={handleCandidateFormSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
                <div className="form-group">
                  <label htmlFor="formNumber">No. Urut</label>
                  <input 
                    id="formNumber"
                    type="number" 
                    className="input-control" 
                    placeholder="1"
                    value={candidateForm.candidate_number}
                    onChange={(e) => setCandidateForm({...candidateForm, candidate_number: e.target.value})}
                    disabled={formSubmitting}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="formName">Nama Pasangan Calon</label>
                  <input 
                    id="formName"
                    type="text" 
                    className="input-control" 
                    placeholder="Contoh: Andi & Budi"
                    value={candidateForm.name}
                    onChange={(e) => setCandidateForm({...candidateForm, name: e.target.value})}
                    disabled={formSubmitting}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="formVision">Visi</label>
                <textarea 
                  id="formVision"
                  className="input-control" 
                  rows={3} 
                  placeholder="Tuliskan visi kandidat..."
                  style={{ resize: 'vertical' }}
                  value={candidateForm.vision}
                  onChange={(e) => setCandidateForm({...candidateForm, vision: e.target.value})}
                  disabled={formSubmitting}
                ></textarea>
              </div>

              <div className="form-group">
                <label htmlFor="formMission">Misi</label>
                <textarea 
                  id="formMission"
                  className="input-control" 
                  rows={4} 
                  placeholder="Tuliskan misi kandidat..."
                  style={{ resize: 'vertical' }}
                  value={candidateForm.mission}
                  onChange={(e) => setCandidateForm({...candidateForm, mission: e.target.value})}
                  disabled={formSubmitting}
                ></textarea>
              </div>

              <div className="form-group">
                <label htmlFor="formPhoto">Foto Kandidat</label>
                <input 
                  id="formPhoto"
                  type="file" 
                  accept="image/*"
                  className="input-control"
                  style={{ display: 'none' }}
                  onChange={handlePhotoChange}
                  disabled={formSubmitting}
                />
                
                <div className="photo-upload-preview">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="preview-image" />
                  ) : (
                    <div className="preview-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                      <Image size={32} />
                    </div>
                  )}
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => document.getElementById('formPhoto')?.click()}
                    disabled={formSubmitting}
                  >
                    Pilih File Foto
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyItems: 'flex-end', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCandidateModal(false)} disabled={formSubmitting}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
                  <Save size={16} /> {formSubmitting ? 'Menyimpan...' : 'Simpan Calon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
