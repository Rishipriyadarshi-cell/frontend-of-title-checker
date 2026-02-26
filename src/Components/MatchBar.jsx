import { useState, useEffect } from "react";
/* ================= MATCH BAR ================= */
const MatchBar = ({ title, score, index }) => {
  const [width, setWidth] = useState(0);
  useEffect(() => { const t = setTimeout(() => setWidth(score), 100 + index * 80); return () => clearTimeout(t); }, [score, index]);
  const color = score > 70 ? '#ff3b5c' : score > 40 ? '#f5a623' : '#00e5a0';

  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontFamily: "'Courier New', monospace", fontSize: '12px', color: '#c8d8f0', letterSpacing: '0.5px' }}>{title}</span>
        <span style={{ fontFamily: "'Courier New', monospace", fontSize: '12px', color, fontWeight: '700' }}>{score}%</span>
      </div>
      <div style={{ height: '4px', background: '#1a2540', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${width}%`, background: `linear-gradient(90deg, ${color}88, ${color})`,
          borderRadius: '2px', transition: 'width 0.6s cubic-bezier(0.4,0,0.2,1)',
          boxShadow: `0 0 6px ${color}88`
        }} />
      </div>
    </div>
  );
};
export default MatchBar;