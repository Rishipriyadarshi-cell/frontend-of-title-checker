import { useMemo, useState, useRef } from 'react';
import { buildVerification } from "./utils/verificationEngine";
import ScoreRing from "./Components/ScoreRing";
import MatchBar from "./Components/MatchBar";
import CheckItem from "./Components/CheckItem";








/* ================= MAIN APP ================= */
export default function App() {
  const [titleInput, setTitleInput] = useState('');
  const [lastSubmitted, setLastSubmitted] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [scanLines, setScanLines] = useState(false);
  const textareaRef = useRef(null);

  const result = useMemo(() => buildVerification(lastSubmitted), [lastSubmitted]);

  const handleAnalyze = () => {
    if (!titleInput.trim()) return;
    setAnalyzing(true);
    setScanLines(true);
    setTimeout(() => {
      setLastSubmitted(titleInput);
      setAnalyzing(false);
      setTimeout(() => setScanLines(false), 800);
    }, 900);
  };

  const handleKeyDown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAnalyze(); } };

  const statusColor = result.status === 'Approved' ? '#00e5a0' : result.status === 'Rejected' ? '#ff3b5c' : '#4a6fa5';

  return (


    <div style={{
      minHeight: '100vh', background: 'radial-gradient(circle at 15% 20%, #0f2a4f 0%, #081426 40%, #050b18 100%)',
      backgroundImage: 'radial-gradient(ellipse at 20% 20%, #0d1f4422 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, #1a0a2022 0%, transparent 60%)',
      fontFamily: 'Georgia, serif', color: '#c8d8f0', padding: '40px 20px',
      position: 'relative', overflow: 'hidden'
    }}>

      {/* Grid overlay */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        backgroundImage: 'linear-gradient(#1a2540 1px, transparent 1px), linear-gradient(90deg, #1a2540 1px, transparent 1px)',
        backgroundSize: '40px 40px', opacity: 0.15
      }} />

      {/* Scan lines effect */}
      {scanLines && (
        <div style={{
          position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 100,
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,229,160,0.03) 2px, rgba(0,229,160,0.03) 4px)',
          animation: 'scanPulse 0.8s ease forwards'
        }} />
      )}

      <style>{`
        @keyframes scanPulse { 0%{opacity:1} 100%{opacity:0} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes floatIn { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse { 0%,100%{box-shadow:0 0 0 0 rgba(0,229,160,0.4)} 50%{box-shadow:0 0 0 8px rgba(0,229,160,0)} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        .analyze-btn:hover { background: #00e5a0 !important; color: #060d1f !important; transform: translateY(-2px); box-shadow: 0 8px 30px rgba(0,229,160,0.3) !important; }
        .analyze-btn:active { transform: translateY(0); }
        .title-input:focus { border-color: #00e5a055 !important; box-shadow: 0 0 0 3px rgba(0,229,160,0.08) !important; outline: none; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #0a1225; } ::-webkit-scrollbar-thumb { background: #2a3a5c; border-radius: 2px; }
      `}</style>

      <div style={{ maxWidth: '980px', margin: '0 auto', position: 'relative', zIndex: 1 }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '48px', animation: 'floatIn 0.6s ease' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', background: '#0d1a35', border: '1px solid #1e3060', borderRadius: '4px', padding: '6px 18px', marginBottom: '20px' }}>
            <div style={{ width: '8px', height: '8px', background: '#00e5a0', borderRadius: '50%', animation: 'pulse 2s infinite' }} />
            <span style={{ fontFamily: "'Courier New', monospace", fontSize: '11px', color: '#4a6fa5', letterSpacing: '3px' }}>PRGI · SYSTEM ONLINE</span>
          </div>
          <h1 style={{ fontSize: 'clamp(22px, 4vw, 38px)', fontWeight: '700', color: '#e8f0ff', letterSpacing: '-0.5px', margin: '0 0 8px', lineHeight: 1.1 }}>
            Title Similarity &<br />
            <span style={{ 
              background: 'linear-gradient(90deg, #00e5a0, #00c8ff)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 0 25px rgba(0,229,160,0.35)'
}}>
             }}>Compliance Validation</span>
          </h1>
          <p style={{ color: '#4a6fa5', fontSize: '14px', fontFamily: "'Courier New', monospace", letterSpacing: '2px', margin: 0 }}>
            PRESS REGISTRAR GENERAL OF INDIA · AUTOMATED VERIFICATION ENGINE
          </p>
        </div>

        {/* Main Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>

          {/* LEFT PANEL — Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: 'rgba(10,18,37,0.6)',
backdropFilter: 'blur(12px)',
boxShadow: '0 0 40px rgba(0,229,160,0.05)', border: '1px solid #1e3060', borderRadius: '12px', padding: '24px' }}>
              <div style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#4a6fa5', letterSpacing: '3px', marginBottom: '16px' }}>
                01 · TITLE SUBMISSION
              </div>
              <textarea
                ref={textareaRef}
                className="title-input"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter publication title..."
                rows={4}
                style={{
                  width: '100%', background: '#060d1f', border: '1px solid #1e3060',
                  borderRadius: '8px', padding: '14px 16px', color: '#e8f0ff',
                  fontFamily: "'Courier New', monospace", fontSize: '15px', resize: 'vertical',
                  transition: 'all 0.2s', boxSizing: 'border-box', lineHeight: '1.5'
                }}
              />
              <button
                className="analyze-btn"
                onClick={handleAnalyze}
                disabled={analyzing}
                style={{
                  width: '100%', marginTop: '12px', padding: '14px', background: 'transparent',
                  border: '1px solid #00e5a055', borderRadius: '8px', color: '#00e5a0',
                  fontFamily: "'Courier New', monospace", fontSize: '13px', fontWeight: '700',
                  letterSpacing: '3px', cursor: analyzing ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
                }}>
                {analyzing ? (
                  <>
                    <div style={{ width: '14px', height: '14px', border: '2px solid #00e5a0', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                    ANALYZING...
                  </>
                ) : '▶ RUN ANALYSIS'}
              </button>
              <p style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#2a3a5c', textAlign: 'center', margin: '10px 0 0', letterSpacing: '1px' }}>
                PRESS ENTER TO SUBMIT · SHIFT+ENTER FOR NEW LINE
              </p>
            </div>

            {/* Compliance Checks */}
            {result.checks.length > 0 && (
              <div style={{ background: 'rgba(10,18,37,0.6)',
backdropFilter: 'blur(12px)',
boxShadow: '0 0 40px rgba(0,229,160,0.05)', border: '1px solid #1e3060', borderRadius: '12px', padding: '24px' }}>
                <div style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#4a6fa5', letterSpacing: '3px', marginBottom: '16px' }}>
                  02 · COMPLIANCE CHECKS
                </div>
                {result.checks.map((c, i) => <CheckItem key={c.label} check={c} index={i} />)}
              </div>
            )}

            {/* Violations */}
            {result.violations?.length > 0 && (
              <div style={{ background: '#1f0a10', border: '1px solid #ff3b5c33', borderRadius: '12px', padding: '20px' }}>
                <div style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#ff3b5c', letterSpacing: '3px', marginBottom: '12px' }}>
                  ⚠ REJECTION REASONS
                </div>
                {result.violations.map((v, i) => (
                  <div key={i} style={{ fontFamily: 'Georgia, serif', fontSize: '13px', color: '#ff8099', padding: '6px 0', borderBottom: i < result.violations.length - 1 ? '1px solid #ff3b5c11' : 'none' }}>
                    {v}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT PANEL — Results */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Score Card */}
           <div class name="card-hover">
            <div style={{ background: 'rgba(10,18,37,0.6)',
backdropFilter: 'blur(12px)',
boxShadow: '0 0 40px rgba(0,229,160,0.05)', border: `1px solid ${result.status !== 'Idle' ? statusColor + '33' : '#1e3060'}`, borderRadius: '12px', padding: '28px', textAlign: 'center', transition: 'border-color 0.4s' }}>
              <div style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#4a6fa5', letterSpacing: '3px', marginBottom: '20px' }}>
                03 · VERIFICATION RESULT
              </div>
              <ScoreRing value={result.probability} status={result.status} />

              {result.status !== 'Idle' && (
                <div style={{
                  marginTop: '20px', display: 'inline-block',
                  padding: '8px 28px', borderRadius: '4px',
                  background: result.status === 'Approved' ? '#00e5a015' : '#ff3b5c15',
                  border: `1px solid ${statusColor}44`,
                  fontFamily: "'Courier New', monospace", fontSize: '16px',
                  fontWeight: '700', color: statusColor, letterSpacing: '4px',
                }}>
                  {result.status === 'Approved' ? '✓ APPROVED' : '✗ REJECTED'}
                </div>
              )}
              {result.status === 'Idle' && (
                <div style={{ color: '#2a3a5c', fontFamily: "'Courier New', monospace", fontSize: '12px', marginTop: '16px', letterSpacing: '2px' }}>
                  AWAITING INPUT
                </div>
              )}
            </div>
            </div>

            {/* Similarity Matches */}
            {result.topMatches.length > 0 && (
              <div style={{ background: 'rgba(10,18,37,0.6)',
backdropFilter: 'blur(12px)',
boxShadow: '0 0 40px rgba(0,229,160,0.05)', border: '1px solid #1e3060', borderRadius: '12px', padding: '24px' }}>
                <div style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#4a6fa5', letterSpacing: '3px', marginBottom: '16px' }}>
                  04 · SIMILARITY MATRIX
                </div>
                {result.topMatches.map((m, i) => <MatchBar key={m.title} title={m.title} score={m.score} index={i} />)}
                <div style={{ marginTop: '14px', padding: '10px 12px', background: '#060d1f', borderRadius: '6px', border: '1px solid #1a2540' }}>
                  <div style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#4a6fa5', letterSpacing: '2px', marginBottom: '6px' }}>THRESHOLD GUIDE</div>
                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                    {[['> 70%', '#ff3b5c', 'Reject'], ['40-70%', '#f5a623', 'Review'], ['< 40%', '#00e5a0', 'Clear']].map(([range, col, label]) => (
                      <div key={range} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '8px', height: '8px', background: col, borderRadius: '50%' }} />
                        <span style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#8899bb' }}>{range} · {label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Database info */}
            <div style={{background: 'rgba(10,18,37,0.6)',
backdropFilter: 'blur(12px)',
boxShadow: '0 0 40px rgba(0,229,160,0.05)', border: '1px solid #1e3060', borderRadius: '12px', padding: '20px' }}>
              <div style={{ fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#4a6fa5', letterSpacing: '3px', marginBottom: '14px' }}>
                05 · SYSTEM STATUS
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {[
                  ['Database', '160,000 titles'],
                  ['Algorithm', 'Jaccard + Soundex'],
                  ['Threshold', '70% similarity'],
                  ['Status', <span style={{ color: '#00e5a0', animation: 'blink 2s infinite' }}>● LIVE</span>],
                ].map(([label, val]) => (
                  <div key={label} style={{ background: '#060d1f', borderRadius: '6px', padding: '10px 12px', border: '1px solid #1a2540' }}>
                    <div style={{ fontFamily: "'Courier New', monospace", fontSize: '9px', color: '#4a6fa5', letterSpacing: '2px', marginBottom: '4px' }}>{label.toUpperCase()}</div>
                    <div style={{ fontFamily: "'Courier New', monospace", fontSize: '12px', color: '#c8d8f0' }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: '40px', fontFamily: "'Courier New', monospace", fontSize: '10px', color: '#1e3060', letterSpacing: '3px' }}>
          PRESS REGISTRAR GENERAL OF INDIA · TITLE UNIQUENESS VERIFICATION SYSTEM · v2.0
        </div>
      </div>
    </div>
  );
}