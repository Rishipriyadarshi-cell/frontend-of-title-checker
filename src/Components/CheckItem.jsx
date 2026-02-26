import { useState, useEffect } from "react";
/*  CHECK ITEM  */
const CheckItem = ({ check, index }) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisible(true), 200 + index * 100); return () => clearTimeout(t); }, [index]);

  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '10px 14px',
      background: check.passed ? '#0a1f0f' : '#1f0a10',
      border: `1px solid ${check.passed ? '#00e5a022' : '#ff3b5c22'}`,
      borderRadius: '8px', marginBottom: '8px',
      opacity: visible ? 1 : 0, transform: visible ? 'translateX(0)' : 'translateX(-12px)',
      transition: 'all 0.4s ease'
    }}>
      <span style={{ fontSize: '14px', marginTop: '1px' }}>{check.passed ? '✓' : '✗'}</span>
      <div>
        <div style={{ fontFamily: "'Courier New', monospace", fontSize: '12px', color: check.passed ? '#00e5a0' : '#ff3b5c', fontWeight: '700', letterSpacing: '1px' }}>
          {check.label.toUpperCase()}
        </div>
        <div style={{ fontFamily: 'Georgia, serif', fontSize: '12px', color: '#8899bb', marginTop: '2px' }}>{check.detail}</div>
      </div>
    </div>
  );
};
export default CheckItem;