import { useState, useEffect } from 'react';
import api from '../services/api';
import { CheckCircle2, X, LogOut, Check, ArrowRight, BookOpen, Vote } from 'lucide-react';

interface Candidate {
  id: number;
  candidate_number: number;
  name: string;
  vision: string;
  mission: string;
  photo: string | null;
}

interface VoterData {
  token: string;
  class: string;
}

interface VotingSystemProps {
  voter: VoterData;
  onLogout: () => void;
}

export default function VotingSystem({ voter, onLogout }: VotingSystemProps) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modals state
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  
  // Voting outcome states
  const [voteSubmitting, setVoteSubmitting] = useState(false);
  const [votedSuccessfully, setVotedSuccessfully] = useState(false);
  const [countdown, setCountdown] = useState(5);

  // Fetch candidates
  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        const response = await api.get('/candidates');
        setCandidates(response.data);
      } catch (err: any) {
        setError('Gagal memuat daftar calon. Silakan hubungi panitia.');
      } finally {
        setLoading(false);
      }
    };
    fetchCandidates();
  }, []);

  // Handle countdown redirect
  useEffect(() => {
    let timer: any;
    if (votedSuccessfully) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            onLogout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [votedSuccessfully, onLogout]);

  const handleVoteSubmit = async () => {
    if (!selectedCandidate) return;

    setVoteSubmitting(true);
    try {
      const response = await api.post('/voter/vote', {
        token: voter.token,
        candidate_id: selectedCandidate.id,
      });

      if (response.data.success) {
        setVotedSuccessfully(true);
        setShowConfirmModal(false);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Terjadi kesalahan sistem saat merekam suara Anda.');
      setShowConfirmModal(false);
    } finally {
      setVoteSubmitting(false);
    }
  };

  const openDetails = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setShowDetailModal(true);
  };

  const openConfirmation = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setShowConfirmModal(true);
  };

  if (loading) {
    return (
      <div className="voter-layout">
        <div className="navbar">
          <div className="navbar-brand">
            <span>E-Voting OSIS</span>
          </div>
        </div>
        <div className="spinner-container">
          <div className="spinner"></div>
          <p style={{ color: 'var(--text-secondary)' }}>Memuat bilik suara...</p>
        </div>
      </div>
    );
  }

  if (votedSuccessfully) {
    return (
      <div className="voter-layout" style={{ justifyContent: 'center' }}>
        <div className="thank-you-container">
          <div className="glass-card" style={{ maxWidth: '540px', padding: '48px', margin: '0 auto' }}>
            <div className="success-icon-wrap">
              <CheckCircle2 size={40} />
            </div>
            <h2 className="brand-title" style={{ color: 'var(--accent-teal)', fontSize: '2rem', marginBottom: '16px' }}>Terima Kasih!</h2>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '16px' }}>Suara Anda Berhasil Direkam</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6' }}>
              Partisipasi Anda sangat berarti untuk memajukan sekolah. Pilihan Anda telah dicatat secara anonim dan aman ke dalam sistem database.
            </p>
            
            <div className="redirect-text">
              Halaman akan dialihkan secara otomatis ke layar login dalam <strong>{countdown} detik</strong>...
            </div>
            
            <button 
              type="button"
              className="btn btn-secondary" 
              style={{ marginTop: '24px', width: '100%' }}
              onClick={onLogout}
            >
              Kembali ke Login Sekarang <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="voter-layout">
      {/* Voter Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <Vote size={24} style={{ color: 'var(--accent-purple)' }} />
          <span>E-Voting <span>OSIS</span></span>
        </div>
        <div className="voter-info">
          <div className="badge badge-class">Kelas {voter.class}</div>
          <button type="button" className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={onLogout}>
            <LogOut size={16} /> Keluar
          </button>
        </div>
      </nav>

      {/* Main Ballot Area */}
      <main className="main-content">
        <header className="section-header">
          <h2 className="section-title">Surat Suara Digital</h2>
          <p className="section-subtitle">
            Pelajari visi dan misi masing-masing pasangan calon, kemudian gunakan hak pilih Anda dengan menekan tombol <strong>Pilih Kandidat</strong>.
          </p>
        </header>

        {error ? (
          <div className="alert alert-error" style={{ maxWidth: '600px', margin: '0 auto' }}>
            <X size={20} />
            <span>{error}</span>
          </div>
        ) : (
          <div className="candidates-grid">
            {candidates.map((candidate) => (
              <div key={candidate.id} className="candidate-card">
                <div className="candidate-number-tag">{candidate.candidate_number}</div>
                <div className="candidate-img-wrapper">
                  {candidate.photo ? (
                    <img src={candidate.photo} alt={candidate.name} className="candidate-img" />
                  ) : (
                    <div style={{ fontSize: '4rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                      0{candidate.candidate_number}
                    </div>
                  )}
                </div>
                <div className="candidate-info">
                  <h3 className="candidate-name">{candidate.name}</h3>
                  <p className="candidate-vision-preview">
                    <strong>Visi:</strong> {candidate.vision}
                  </p>
                  <div className="candidate-actions">
                    <button 
                      type="button"
                      className="btn btn-secondary" 
                      onClick={() => openDetails(candidate)}
                      title="Lihat Detail Visi & Misi"
                    >
                      <BookOpen size={16} /> Visi & Misi
                    </button>
                    <button 
                      type="button"
                      className="btn btn-primary" 
                      onClick={() => openConfirmation(candidate)}
                    >
                      <Check size={16} /> Pilih
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal 1: Details Vision & Mission */}
      {showDetailModal && selectedCandidate && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="glass-card modal-content" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowDetailModal(false)}>
              <X size={20} />
            </button>
            <div className="modal-body">
              <div className="modal-header-info">
                {selectedCandidate.photo ? (
                  <img src={selectedCandidate.photo} alt={selectedCandidate.name} className="modal-avatar" />
                ) : (
                  <div className="modal-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '2rem', color: 'var(--text-muted)' }}>
                    0{selectedCandidate.candidate_number}
                  </div>
                )}
                <div className="modal-title-wrap">
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-purple)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Kandidat Nomor Urut 0{selectedCandidate.candidate_number}
                  </div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{selectedCandidate.name}</h3>
                </div>
              </div>

              <div className="modal-vision-mission">
                <div className="content-box">
                  <h4>Visi</h4>
                  <p>{selectedCandidate.vision}</p>
                </div>
                <div className="content-box">
                  <h4>Misi</h4>
                  <p>{selectedCandidate.mission}</p>
                </div>
              </div>

              <div style={{ marginTop: '28px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>
                  Tutup
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={() => {
                    setShowDetailModal(false);
                    openConfirmation(selectedCandidate);
                  }}
                >
                  <Check size={16} /> Pilih Paslon Ini
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Confirmation Dialog */}
      {showConfirmModal && selectedCandidate && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '440px' }}>
            <div className="confirm-box">
              <h3 className="confirm-title">Konfirmasi Pilihan</h3>
              <p className="confirm-msg">
                Apakah Anda yakin ingin memberikan suara Anda kepada pasangan calon ini? Tindakan ini tidak dapat diubah setelah dikirimkan.
              </p>
              
              {selectedCandidate.photo ? (
                <img src={selectedCandidate.photo} alt={selectedCandidate.name} className="confirm-avatar" />
              ) : (
                <div className="confirm-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '2.5rem', color: 'var(--text-muted)' }}>
                  {selectedCandidate.candidate_number}
                </div>
              )}
              
              <div className="confirm-candidate-name">{selectedCandidate.name}</div>
              <div className="confirm-candidate-number">Nomor Urut 0{selectedCandidate.candidate_number}</div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button 
                  type="button"
                  className="btn btn-secondary" 
                  style={{ flex: 1 }}
                  onClick={() => setShowConfirmModal(false)}
                  disabled={voteSubmitting}
                >
                  Batal
                </button>
                <button 
                  type="button"
                  className="btn btn-primary" 
                  style={{ flex: 1 }}
                  onClick={handleVoteSubmit}
                  disabled={voteSubmitting}
                >
                  {voteSubmitting ? 'Mengirim...' : 'Ya, Konfirmasi'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
