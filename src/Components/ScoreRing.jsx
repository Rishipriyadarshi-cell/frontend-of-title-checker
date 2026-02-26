import React from "react";
/* ================= SCORE RING ================= */
const ScoreRing = ({ value, status }) => {
  const r = 54;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;
  const color = status === 'Approved' ? '#00e5a0' : status === 'Rejected' ? '#ff3b5c' : '#4a6fa5';

  return (
    <svg width="140" height="140" viewBox="0 0 140 140" style={{ filter: `drop-shadow(0 0 18px ${color}55)` }}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#1a2540" strokeWidth="10" />
      <circle
        cx="70" cy="70" r={r} fill="none"
        stroke={color} strokeWidth="10"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 70 70)"
        style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)' }}
      />
      <text x="70" y="64" textAnchor="middle" fill={color} fontSize="22" fontWeight="700" fontFamily="'Courier New', monospace">{value}%</text>
      <text x="70" y="82" textAnchor="middle" fill="#8899bb" fontSize="10" fontFamily="'Courier New', monospace" letterSpacing="2">PROBABILITY</text>
    </svg>
  );
};
export default ScoreRing;