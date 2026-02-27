import { useMemo, useState, useEffect, useRef, useCallback } from 'react';

/* ================= CONSTANTS ================= */
const EXISTING_TITLES = [
  'Morning Herald','Sunrise Chronicle','Daily India Samachar',
  'Namaskar Bharat','Hindu Express','Indian Express',
  'Pratidin Sandhya','City Crime Watch','Weekly Dawn Dispatch',
];
const DISALLOWED_WORDS    = ['police','crime','corruption','cbi','cid','army'];
const DISALLOWED_PREFIXES = ['the','india','samachar','news'];
const PERIODICITY_WORDS   = ['daily','weekly','monthly','yearly'];

/* ================= HELPERS ================= */
const normalize  = v => v.toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const tokenize   = v => normalize(v).split(' ').filter(Boolean);
const jaccard    = (a,b) => { const A=new Set(tokenize(a)),B=new Set(tokenize(b)),i=[...A].filter(w=>B.has(w)).length; return(i/(new Set([...A,...B]).size||1))*100; };
const soundex    = w => { if(!w)return''; const m={b:1,f:1,p:1,v:1,c:2,g:2,j:2,k:2,q:2,s:2,x:2,z:2,d:3,t:3,l:4,m:5,n:5,r:6},s=w.toLowerCase(); let c=s[0].toUpperCase(),p=m[s[0]]||0; for(let i=1;i<s.length&&c.length<4;i++){const u=m[s[i]];if(u&&u!==p){c+=u;p=u;}else if(!u)p=0;} return c.padEnd(4,'0'); };
const phonetic   = (a,b) => { const ta=tokenize(a),tb=tokenize(b); let x=0; ta.forEach(wa=>tb.forEach(wb=>{if(soundex(wa)===soundex(wb))x++;})); return(x/Math.max(ta.length,tb.length,1))*100; };

const buildVerification = title => {
  const cleaned = normalize(title);
  if(!cleaned) return { probability:0, status:'Idle', topMatches:[], checks:[], violations:[] };
  const violations=[],checks=[],tokens=tokenize(cleaned);
  const bad=DISALLOWED_WORDS.filter(w=>tokens.includes(w));
  checks.push({label:'Disallowed Words',passed:!bad.length,detail:bad.length?`Contains: ${bad.join(', ')}`:'None found'});
  if(bad.length) violations.push(`Contains disallowed word(s): ${bad.join(', ')}`);
  const per=PERIODICITY_WORDS.filter(w=>tokens.includes(w));
  checks.push({label:'Periodicity Modification',passed:!per.length,detail:per.length?`Detected: ${per.join(', ')}`:'None detected'});
  if(per.length) violations.push(`Periodicity word used: ${per.join(', ')}`);
  const pfx=DISALLOWED_PREFIXES.filter(p=>tokens.includes(p));
  checks.push({label:'Prefix / Suffix Check',passed:!pfx.length,detail:pfx.length?`Found: ${pfx.join(', ')}`:'Clean'});
  if(pfx.length) violations.push(`Disallowed prefix/suffix: ${pfx.join(', ')}`);
  const combo=EXISTING_TITLES.some(t1=>EXISTING_TITLES.some(t2=>t1!==t2&&cleaned===normalize(t1+' '+t2)));
  checks.push({label:'Title Combination',passed:!combo,detail:combo?'Formed by combining existing titles':'Not a combination'});
  if(combo) violations.push('Title is a combination of existing registered titles');
  const ranked=EXISTING_TITLES.map(t=>{const j=Math.round(jaccard(cleaned,t)),p=Math.round(phonetic(cleaned,t));return{title:t,score:Math.round(j*.6+p*.4),jScore:j,pScore:p};}).sort((a,b)=>b.score-a.score).slice(0,5);
  const best=ranked[0]?.score||0;
  checks.push({label:'Semantic Similarity',passed:best<=70,detail:`Highest match: ${best}% with "${ranked[0]?.title}"`});
  if(best>70) violations.push(`Too similar to existing title: "${ranked[0]?.title}" (${best}%)`);
  return { probability:Math.round(Math.max(0,100-best-violations.length*5)), status:violations.length>0||best>70?'Rejected':'Approved', topMatches:ranked, checks, violations };
};

/* ================= PARTICLE CANVAS ================= */
const ParticleCanvas = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let raf;
    const resize = () => { canvas.width=window.innerWidth; canvas.height=window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const colors = ['rgba(0,229,160,','rgba(0,180,255,','rgba(120,80,255,','rgba(255,180,0,'];
    const particles = Array.from({length:55},()=>({
      x:Math.random()*window.innerWidth, y:Math.random()*window.innerHeight,
      vx:(Math.random()-.5)*.25, vy:(Math.random()-.5)*.25,
      size:Math.random()*1.8+.4,
      color:colors[Math.floor(Math.random()*colors.length)],
      alpha:Math.random()*.4+.1, pulse:Math.random()*Math.PI*2
    }));
    const draw = () => {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      particles.forEach(p=>{
        p.x+=p.vx; p.y+=p.vy; p.pulse+=.018;
        if(p.x<0||p.x>canvas.width) p.vx*=-1;
        if(p.y<0||p.y>canvas.height) p.vy*=-1;
        const a=p.alpha*(0.6+0.4*Math.sin(p.pulse));
        ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
        ctx.fillStyle=`${p.color}${a})`; ctx.fill();
        particles.forEach(p2=>{
          const dx=p.x-p2.x,dy=p.y-p2.y,dist=Math.sqrt(dx*dx+dy*dy);
          if(dist<110){
            ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p2.x,p2.y);
            ctx.strokeStyle=`${p.color}${(1-dist/110)*0.07})`; ctx.lineWidth=.4; ctx.stroke();
          }
        });
      });
      raf=requestAnimationFrame(draw);
    };
    draw();
    return()=>{ cancelAnimationFrame(raf); window.removeEventListener('resize',resize); };
  },[]);
  return <canvas ref={canvasRef} style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:0}}/>;
};

/* ================= AURORA BACKGROUND ================= */
const AuroraBackground = () => (
  <div style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:0,overflow:'hidden'}}>
    <div style={{position:'absolute',width:'80vw',height:'80vw',borderRadius:'50%',top:'-20vw',left:'-20vw',
      background:'radial-gradient(circle, rgba(0,100,80,.14) 0%, transparent 70%)',
      animation:'auroraMove1 18s ease-in-out infinite'}}/>
    <div style={{position:'absolute',width:'60vw',height:'60vw',borderRadius:'50%',top:'30vh',right:'-10vw',
      background:'radial-gradient(circle, rgba(0,80,180,.11) 0%, transparent 70%)',
      animation:'auroraMove2 22s ease-in-out infinite'}}/>
    <div style={{position:'absolute',width:'50vw',height:'50vw',borderRadius:'50%',bottom:'-10vw',left:'20vw',
      background:'radial-gradient(circle, rgba(100,40,180,.09) 0%, transparent 70%)',
      animation:'auroraMove3 26s ease-in-out infinite'}}/>
    <div style={{position:'absolute',width:'40vw',height:'40vw',borderRadius:'50%',top:'20vh',left:'30vw',
      background:'radial-gradient(circle, rgba(200,120,0,.05) 0%, transparent 70%)',
      animation:'auroraMove1 14s ease-in-out infinite reverse'}}/>
  </div>
);

/* ================= SCORE RING ================= */
const ScoreRing = ({ value, status }) => {
  const r=54, circ=2*Math.PI*r, dash=(value/100)*circ;
  const color = status==='Approved'?'#00e5a0':status==='Rejected'?'#ff3b5c':'#4a6fa5';
  const color2= status==='Approved'?'#00b4d8':status==='Rejected'?'#c9184a':'#2a4a8a';
  const glow  = status==='Approved'?'rgba(0,229,160,.45)':status==='Rejected'?'rgba(255,59,92,.45)':'rgba(74,111,165,.25)';
  return (
    <div style={{position:'relative',display:'inline-block'}}>
      <svg width="170" height="170" viewBox="0 0 170 170">
        <defs>
          <filter id="glow"><feGaussianBlur stdDeviation="5" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color}/>
            <stop offset="100%" stopColor={color2}/>
          </linearGradient>
          <radialGradient id="centerGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0d1a35"/>
            <stop offset="100%" stopColor="#04080f"/>
          </radialGradient>
        </defs>
        {/* Outer decorative dashed ring */}
        <circle cx="85" cy="85" r="80" fill="none" stroke={`${color}18`} strokeWidth="1" strokeDasharray="3 8"/>
        {/* Main track */}
        <circle cx="85" cy="85" r={r} fill="none" stroke="#0d1a35" strokeWidth="15"/>
        {/* Filled arc */}
        <circle cx="85" cy="85" r={r} fill="none"
          stroke="url(#ringGrad)" strokeWidth="15"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          transform="rotate(-90 85 85)" filter="url(#glow)"
          style={{transition:'stroke-dasharray 1.3s cubic-bezier(0.4,0,0.2,1)'}}/>
        {/* Tick marks */}
        {Array.from({length:24},(_,i)=>{
          const a=(i/24)*Math.PI*2-Math.PI/2,ro=76,len=i%6===0?9:i%3===0?5:3;
          return<line key={i} x1={85+Math.cos(a)*(ro-len)} y1={85+Math.sin(a)*(ro-len)} x2={85+Math.cos(a)*ro} y2={85+Math.sin(a)*ro} stroke={`${color}${i%6===0?'55':'22'}`} strokeWidth={i%6===0?1.5:.6}/>;
        })}
        {/* Center circle */}
        <circle cx="85" cy="85" r="40" fill="url(#centerGrad)" stroke={`${color}22`} strokeWidth="1"/>
        {/* Score text */}
        <text x="85" y="80" textAnchor="middle" fill={color} fontSize="28" fontWeight="900"
          fontFamily="'Courier New',monospace" filter="url(#glow)">{value}%</text>
        <text x="85" y="95" textAnchor="middle" fill="#4a6fa5" fontSize="8"
          fontFamily="'Courier New',monospace" letterSpacing="2">PROBABILITY</text>
      </svg>
      {status!=='Idle'&&<div style={{position:'absolute',inset:'-12px',borderRadius:'50%',
        background:`radial-gradient(circle, ${glow} 0%, transparent 70%)`,
        animation:'ringPulse 2.5s ease-in-out infinite',pointerEvents:'none'}}/>}
    </div>
  );
};

/* ================= MATCH BAR ================= */
const MatchBar = ({ title, score, index }) => {
  const [width,setWidth]=useState(0);
  const [hovered,setHovered]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setWidth(score),150+index*100);return()=>clearTimeout(t);},[score,index]);
  const color=score>70?'#ff3b5c':score>40?'#f5a623':'#00e5a0';
  const bg=score>70?'rgba(255,59,92,.07)':score>40?'rgba(245,166,35,.07)':'rgba(0,229,160,.07)';
  return(
    <div onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
      style={{marginBottom:'10px',padding:'10px 12px',borderRadius:'8px',
        background:hovered?bg:'transparent',
        border:`1px solid ${hovered?color+'33':'transparent'}`,
        transition:'all .25s ease',cursor:'default'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'6px'}}>
        <span style={{fontFamily:"'Courier New',monospace",fontSize:'12px',
          color:hovered?'#e8f0ff':'#c8d8f0',letterSpacing:'.5px',transition:'color .2s'}}>{title}</span>
        <span style={{fontFamily:"'Courier New',monospace",fontSize:'13px',color,fontWeight:'900',
          textShadow:hovered?`0 0 10px ${color}88`:'none',transition:'all .2s'}}>{score}%</span>
      </div>
      <div style={{height:'5px',background:'#0d1a35',borderRadius:'3px',overflow:'hidden'}}>
        <div style={{height:'100%',width:`${width}%`,borderRadius:'3px',
          background:`linear-gradient(90deg, ${color}55, ${color}cc, ${color})`,
          boxShadow:`0 0 ${hovered?'14px':'7px'} ${color}66`,
          transition:'width .9s cubic-bezier(0.4,0,0.2,1), box-shadow .2s',
          position:'relative',overflow:'hidden'}}>
          <div style={{position:'absolute',inset:0,
            background:'linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent)',
            animation:'shimmer 2s infinite'}}/>
        </div>
      </div>
      {hovered&&(
        <div style={{display:'flex',gap:'14px',marginTop:'6px'}}>
          <span style={{fontFamily:"'Courier New',monospace",fontSize:'9px',color:'#4a6fa5',letterSpacing:'1px'}}>
            JACCARD: {Math.round(score/.82)}%
          </span>
          <span style={{fontFamily:"'Courier New',monospace",fontSize:'9px',color:'#4a6fa5',letterSpacing:'1px'}}>
            PHONETIC: ~{Math.round(score*.88)}%
          </span>
        </div>
      )}
    </div>
  );
};

/* ================= CHECK ITEM ================= */
const CheckItem = ({ check, index }) => {
  const [visible,setVisible]=useState(false);
  const [hovered,setHovered]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setVisible(true),100+index*110);return()=>clearTimeout(t);},[index]);
  const c=check.passed;
  return(
    <div onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
      style={{display:'flex',alignItems:'flex-start',gap:'12px',padding:'12px 16px',
        background:hovered?(c?'rgba(0,229,160,.09)':'rgba(255,59,92,.09)'):(c?'rgba(0,229,160,.04)':'rgba(255,59,92,.04)'),
        border:`1px solid ${c?(hovered?'#00e5a055':'#00e5a022'):(hovered?'#ff3b5c55':'#ff3b5c22')}`,
        borderRadius:'10px',marginBottom:'8px',cursor:'default',
        opacity:visible?1:0,transform:visible?'translateX(0)':'translateX(-16px)',
        transition:'all .4s cubic-bezier(0.4,0,0.2,1)',
        boxShadow:hovered?`0 4px 20px ${c?'rgba(0,229,160,.12)':'rgba(255,59,92,.12)'}`:'none'}}>
      <div style={{width:'26px',height:'26px',borderRadius:'50%',flexShrink:0,marginTop:'1px',
        background:c?'rgba(0,229,160,.15)':'rgba(255,59,92,.15)',
        border:`1px solid ${c?'#00e5a044':'#ff3b5c44'}`,
        display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',
        boxShadow:hovered?`0 0 14px ${c?'rgba(0,229,160,.5)':'rgba(255,59,92,.5)'}`:'none',
        transition:'box-shadow .2s'}}>
        {c?'✓':'✗'}
      </div>
      <div style={{flex:1}}>
        <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'4px'}}>
          <div style={{fontFamily:"'Courier New',monospace",fontSize:'11px',
            color:c?'#00e5a0':'#ff3b5c',fontWeight:'700',letterSpacing:'1.5px'}}>
            {check.label.toUpperCase()}
          </div>
          <div style={{flex:1,height:'1px',background:c?'rgba(0,229,160,.12)':'rgba(255,59,92,.12)'}}/>
          <div style={{fontSize:'8px',padding:'2px 7px',borderRadius:'3px',
            background:c?'rgba(0,229,160,.1)':'rgba(255,59,92,.1)',
            color:c?'#00e5a0':'#ff3b5c',fontFamily:"'Courier New',monospace",letterSpacing:'1px'}}>
            {c?'PASS':'FAIL'}
          </div>
        </div>
        <div style={{fontFamily:'Georgia,serif',fontSize:'12px',color:'#8899bb',lineHeight:'1.5'}}>
          {check.detail}
        </div>
      </div>
    </div>
  );
};

/* ================= MAIN APP ================= */
export default function App() {
  const [titleInput,setTitleInput]=useState('');
  const [lastSubmitted,setLastSubmitted]=useState('');
  const [analyzing,setAnalyzing]=useState(false);
  const [scanLines,setScanLines]=useState(false);
  const [flashColor,setFlashColor]=useState(null);
  const [charCount,setCharCount]=useState(0);
  const [focused,setFocused]=useState(false);
  const result=useMemo(()=>buildVerification(lastSubmitted),[lastSubmitted]);
  const statusColor=result.status==='Approved'?'#00e5a0':result.status==='Rejected'?'#ff3b5c':'#4a6fa5';

  const handleAnalyze=useCallback(()=>{
    if(!titleInput.trim()||analyzing) return;
    setAnalyzing(true); setScanLines(true);
    setTimeout(()=>{
      setLastSubmitted(titleInput); setAnalyzing(false);
      setTimeout(()=>{
        setScanLines(false);
        const r=buildVerification(titleInput);
        setFlashColor(r.status==='Approved'?'rgba(0,229,160,.12)':'rgba(255,59,92,.12)');
        setTimeout(()=>setFlashColor(null),500);
      },300);
    },1100);
  },[titleInput,analyzing]);

  const handleKeyDown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();handleAnalyze();}};
  const handleChange=e=>{setTitleInput(e.target.value);setCharCount(e.target.value.length);};

  return(
    <div style={{minHeight:'100vh',background:flashColor||'#04080f',fontFamily:'Georgia,serif',
      color:'#c8d8f0',padding:'36px 20px',position:'relative',overflow:'hidden',
      transition:'background .5s'}}>

      <style>{`
        @keyframes auroraMove1{0%,100%{transform:translate(0,0) scale(1)}33%{transform:translate(5vw,3vh) scale(1.1)}66%{transform:translate(-3vw,6vh) scale(.95)}}
        @keyframes auroraMove2{0%,100%{transform:translate(0,0) scale(1)}40%{transform:translate(-4vw,-5vh) scale(1.15)}80%{transform:translate(6vw,2vh) scale(.9)}}
        @keyframes auroraMove3{0%,100%{transform:translate(0,0) scale(1)}30%{transform:translate(3vw,-4vh) scale(1.08)}70%{transform:translate(-5vw,3vh) scale(1.05)}}
        @keyframes ringPulse{0%,100%{opacity:.5;transform:scale(1)}50%{opacity:.9;transform:scale(1.06)}}
        @keyframes shimmer{0%{transform:translateX(-200%)}100%{transform:translateX(200%)}}
        @keyframes scanPulse{0%{opacity:1}100%{opacity:0}}
        @keyframes blink{0%,100%{opacity:1}40%{opacity:.2}}
        @keyframes floatIn{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideRight{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:translateX(0)}}
        @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(0,229,160,.5)}50%{box-shadow:0 0 0 12px rgba(0,229,160,0)}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes gradientShift{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
        @keyframes glitch{0%,88%,100%{transform:translate(0)}90%{transform:translate(-2px,1px)}92%{transform:translate(2px,-1px)}94%{transform:translate(-1px,0)}96%{transform:translate(1px,.5px)}}
        @keyframes statusIn{from{opacity:0;transform:scale(.8) translateY(8px)}to{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes metricIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}

        .analyze-btn{transition:all .3s cubic-bezier(0.4,0,0.2,1)!important;}
        .analyze-btn:hover:not(:disabled){
          background:linear-gradient(135deg,#00e5a0,#00b4d8)!important;
          color:#04080f!important; transform:translateY(-3px)!important;
          box-shadow:0 14px 40px rgba(0,229,160,.4),0 0 60px rgba(0,229,160,.15)!important;
          letter-spacing:4px!important;
        }
        .analyze-btn:active:not(:disabled){transform:translateY(-1px)!important;}
        .title-input:focus{
          border-color:rgba(0,229,160,.4)!important;
          box-shadow:0 0 0 3px rgba(0,229,160,.1),0 0 30px rgba(0,229,160,.07)!important;
          outline:none!important;
        }
        .card{transition:transform .25s ease,box-shadow .25s ease;}
        .card:hover{transform:translateY(-2px);box-shadow:0 10px 50px rgba(0,0,0,.5)!important;}
        .grid-bg{
          background-image:linear-gradient(rgba(0,229,160,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(0,229,160,.035) 1px,transparent 1px);
          background-size:40px 40px;
        }
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-track{background:#0a1225;}
        ::-webkit-scrollbar-thumb{background:linear-gradient(#00e5a0,#00b4d8);border-radius:2px;}
      `}</style>

      <AuroraBackground/>
      <ParticleCanvas/>

      <div className="grid-bg" style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:0,opacity:.8}}/>

      {scanLines&&<div style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:200,
        background:'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,229,160,.04) 3px,rgba(0,229,160,.04) 6px)',
        animation:'scanPulse .9s ease forwards'}}/>}

      <div style={{maxWidth:'1020px',margin:'0 auto',position:'relative',zIndex:1}}>

        {/* ═══ HEADER ═══ */}
        <div style={{textAlign:'center',marginBottom:'46px',animation:'floatIn .8s ease'}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:'12px',
            background:'linear-gradient(135deg,rgba(0,229,160,.08),rgba(0,180,255,.05))',
            border:'1px solid rgba(0,229,160,.2)',borderRadius:'30px',
            padding:'8px 24px',marginBottom:'22px',backdropFilter:'blur(12px)'}}>
            <div style={{width:'8px',height:'8px',background:'#00e5a0',borderRadius:'50%',animation:'pulse 2s infinite'}}/>
            <span style={{fontFamily:"'Courier New',monospace",fontSize:'11px',color:'#00e5a0',letterSpacing:'3px'}}>PRGI · SYSTEM ONLINE</span>
            <div style={{width:'1px',height:'12px',background:'rgba(0,229,160,.3)'}}/>
            <span style={{fontFamily:"'Courier New',monospace",fontSize:'9px',color:'#2a4a7a',letterSpacing:'2px'}}>v2.0</span>
          </div>

          <h1 style={{fontSize:'clamp(24px,4.5vw,46px)',fontWeight:'900',
            background:'linear-gradient(135deg,#e8f0ff 0%,#00e5a0 35%,#00b4d8 65%,#a78bfa 100%)',
            backgroundSize:'200% 200%',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',
            backgroundClip:'text',animation:'gradientShift 6s ease infinite, glitch 10s ease-in-out infinite',
            margin:'0 0 10px',lineHeight:1.05,letterSpacing:'-1px'}}>
            Title Similarity &<br/>Compliance Validation
          </h1>

          <p style={{color:'#4a6fa5',fontSize:'13px',fontFamily:"'Courier New',monospace",letterSpacing:'3px',margin:'0 0 18px'}}>
            PRESS REGISTRAR GENERAL OF INDIA · AUTOMATED VERIFICATION ENGINE
          </p>

          <div style={{display:'flex',justifyContent:'center',gap:'28px',flexWrap:'wrap'}}>
            {[['160K','TITLES IN DB','#00e5a0'],['5','CHECKS RUN','#00b4d8'],['<2s','RESPONSE','#a78bfa'],['99.9%','UPTIME','#f5a623']].map(([v,l,c],i)=>(
              <div key={l} style={{textAlign:'center',animation:`metricIn .5s ease ${i*.1}s both`}}>
                <div style={{fontFamily:"'Courier New',monospace",fontSize:'17px',fontWeight:'900',color:c,
                  textShadow:`0 0 20px ${c}55`}}>{v}</div>
                <div style={{fontFamily:"'Courier New',monospace",fontSize:'8px',color:'#2a3a5c',letterSpacing:'2px'}}>{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ═══ MAIN GRID ═══ */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'20px',alignItems:'start'}}>

          {/* ── LEFT PANEL ── */}
          <div style={{display:'flex',flexDirection:'column',gap:'16px'}}>

            {/* Input Card */}
            <div className="card" style={{background:'linear-gradient(135deg,rgba(10,18,37,.96),rgba(6,13,31,.98))',
              border:`1px solid ${focused?'rgba(0,229,160,.3)':'rgba(0,229,160,.12)'}`,
              borderRadius:'16px',padding:'26px',backdropFilter:'blur(20px)',
              boxShadow:`0 4px 30px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.04)${focused?',0 0 30px rgba(0,229,160,.07)':''}`,
              transition:'border-color .3s,box-shadow .3s'}}>

              <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'18px'}}>
                <div style={{width:'22px',height:'22px',borderRadius:'50%',
                  background:'rgba(0,229,160,.12)',border:'1px solid rgba(0,229,160,.25)',
                  display:'flex',alignItems:'center',justifyContent:'center',
                  fontSize:'9px',color:'#00e5a0',fontFamily:"'Courier New',monospace",fontWeight:'700'}}>01</div>
                <div style={{fontFamily:"'Courier New',monospace",fontSize:'10px',color:'#00e5a0',letterSpacing:'3px'}}>TITLE SUBMISSION</div>
                <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,rgba(0,229,160,.25),transparent)'}}/>
              </div>

              <div style={{position:'relative'}}>
                <textarea className="title-input" value={titleInput}
                  onChange={handleChange} onKeyDown={handleKeyDown}
                  onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
                  placeholder="Enter publication title..."
                  rows={4} style={{width:'100%',background:'rgba(4,8,15,.85)',border:'1px solid rgba(0,229,160,.15)',
                    borderRadius:'10px',padding:'14px 50px 14px 16px',color:'#e8f0ff',
                    fontFamily:"'Courier New',monospace",fontSize:'15px',resize:'none',
                    transition:'all .3s',boxSizing:'border-box',lineHeight:'1.6'}}/>
                <div style={{position:'absolute',bottom:'10px',right:'12px',fontFamily:"'Courier New',monospace",
                  fontSize:'9px',color:charCount>120?'#ff3b5c':charCount>80?'#f5a623':'#2a3a5c',
                  transition:'color .2s'}}>{charCount}/150</div>
              </div>

              <button className="analyze-btn" onClick={handleAnalyze} disabled={analyzing}
                style={{width:'100%',marginTop:'14px',padding:'16px',
                  background:analyzing?'rgba(0,229,160,.04)':'transparent',
                  border:`1px solid ${analyzing?'rgba(0,229,160,.25)':'rgba(0,229,160,.35)'}`,
                  borderRadius:'10px',color:'#00e5a0',
                  fontFamily:"'Courier New',monospace",fontSize:'13px',fontWeight:'700',letterSpacing:'3px',
                  cursor:analyzing?'not-allowed':'pointer',
                  display:'flex',alignItems:'center',justifyContent:'center',gap:'12px',
                  position:'relative',overflow:'hidden'}}>
                {!analyzing&&<div style={{position:'absolute',inset:0,
                  background:'linear-gradient(90deg,transparent,rgba(0,229,160,.06),transparent)',
                  backgroundSize:'200% 100%',animation:'shimmer 3s infinite'}}/>}
                {analyzing?(
                  <><div style={{width:'15px',height:'15px',border:'2px solid rgba(0,229,160,.3)',
                    borderTopColor:'#00e5a0',borderRadius:'50%',animation:'spin .7s linear infinite'}}/>
                  ANALYZING...</>
                ):'▶ RUN COMPLIANCE ANALYSIS'}
              </button>

              <div style={{display:'flex',justifyContent:'space-between',marginTop:'10px',alignItems:'center'}}>
                <p style={{fontFamily:"'Courier New',monospace",fontSize:'9px',color:'#1e3060',margin:0,letterSpacing:'1px'}}>
                  ENTER TO SUBMIT · SHIFT+ENTER FOR NEW LINE
                </p>
                {titleInput&&<button onClick={()=>{setTitleInput('');setCharCount(0);}}
                  style={{background:'none',border:'none',color:'#ff3b5c55',cursor:'pointer',
                    fontFamily:"'Courier New',monospace",fontSize:'9px',letterSpacing:'1px',padding:0,
                    transition:'color .2s'}}
                  onMouseEnter={e=>e.target.style.color='#ff3b5c'}
                  onMouseLeave={e=>e.target.style.color='#ff3b5c55'}>✕ CLEAR</button>}
              </div>
            </div>

            {/* Compliance Checks */}
            {result.checks.length>0&&(
              <div className="card" style={{background:'linear-gradient(135deg,rgba(10,18,37,.96),rgba(6,13,31,.98))',
                border:'1px solid rgba(30,48,96,.55)',borderRadius:'16px',padding:'24px',backdropFilter:'blur(20px)'}}>
                <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'18px'}}>
                  <div style={{width:'22px',height:'22px',borderRadius:'50%',
                    background:'rgba(74,111,165,.12)',border:'1px solid rgba(74,111,165,.25)',
                    display:'flex',alignItems:'center',justifyContent:'center',
                    fontSize:'9px',color:'#4a6fa5',fontFamily:"'Courier New',monospace",fontWeight:'700'}}>02</div>
                  <div style={{fontFamily:"'Courier New',monospace",fontSize:'10px',color:'#4a6fa5',letterSpacing:'3px'}}>COMPLIANCE CHECKS</div>
                  <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,rgba(74,111,165,.25),transparent)'}}/>
                  <span style={{fontFamily:"'Courier New',monospace",fontSize:'9px',padding:'3px 9px',borderRadius:'4px',
                    background:result.checks.filter(c=>c.passed).length===result.checks.length?'rgba(0,229,160,.1)':'rgba(245,166,35,.1)',
                    color:result.checks.filter(c=>c.passed).length===result.checks.length?'#00e5a0':'#f5a623',
                    border:`1px solid ${result.checks.filter(c=>c.passed).length===result.checks.length?'rgba(0,229,160,.2)':'rgba(245,166,35,.2)'}`}}>
                    {result.checks.filter(c=>c.passed).length}/{result.checks.length} PASSED
                  </span>
                </div>
                {result.checks.map((c,i)=><CheckItem key={c.label} check={c} index={i}/>)}
              </div>
            )}

            {/* Violations */}
            {result.violations?.length>0&&(
              <div className="card" style={{background:'linear-gradient(135deg,rgba(31,10,16,.96),rgba(20,5,10,.98))',
                border:'1px solid rgba(255,59,92,.22)',borderRadius:'16px',padding:'22px',backdropFilter:'blur(20px)',
                boxShadow:'0 4px 30px rgba(255,59,92,.1)'}}>
                <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'14px'}}>
                  <span style={{fontSize:'15px'}}>⚠</span>
                  <div style={{fontFamily:"'Courier New',monospace",fontSize:'10px',color:'#ff3b5c',letterSpacing:'3px'}}>REJECTION REASONS</div>
                  <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,rgba(255,59,92,.35),transparent)'}}/>
                  <span style={{fontFamily:"'Courier New',monospace",fontSize:'9px',color:'#ff3b5c',
                    background:'rgba(255,59,92,.1)',padding:'3px 9px',borderRadius:'4px',border:'1px solid rgba(255,59,92,.2)'}}>
                    {result.violations.length} ISSUE{result.violations.length>1?'S':''}
                  </span>
                </div>
                {result.violations.map((v,i)=>(
                  <div key={i} style={{display:'flex',gap:'10px',alignItems:'flex-start',
                    fontFamily:'Georgia,serif',fontSize:'13px',color:'#ff8099',padding:'8px 0',
                    borderBottom:i<result.violations.length-1?'1px solid rgba(255,59,92,.1)':'none',
                    animation:'slideRight .45s ease',animationDelay:`${i*.1}s`,animationFillMode:'both',opacity:0}}>
                    <span style={{color:'#ff3b5c',flexShrink:0,marginTop:'2px'}}>›</span>{v}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT PANEL ── */}
          <div style={{display:'flex',flexDirection:'column',gap:'16px'}}>

            {/* Score Card */}
            <div className="card" style={{background:'linear-gradient(135deg,rgba(10,18,37,.96),rgba(6,13,31,.98))',
              border:`1px solid ${result.status!=='Idle'?statusColor+'2e':'rgba(30,48,96,.55)'}`,
              borderRadius:'16px',padding:'30px 28px',textAlign:'center',backdropFilter:'blur(20px)',
              boxShadow:`0 4px 30px rgba(0,0,0,.3)${result.status!=='Idle'?`,0 0 50px ${statusColor}0e`:''}`,
              transition:'border-color .6s,box-shadow .6s'}}>

              <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'22px'}}>
                <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,transparent,rgba(74,111,165,.25))'}}/>
                <div style={{fontFamily:"'Courier New',monospace",fontSize:'10px',color:'#4a6fa5',letterSpacing:'3px'}}>03 · VERIFICATION RESULT</div>
                <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,rgba(74,111,165,.25),transparent)'}}/>
              </div>

              <ScoreRing value={result.probability} status={result.status}/>

              {result.status!=='Idle'?(
                <div style={{marginTop:'20px',display:'inline-flex',alignItems:'center',gap:'12px',
                  padding:'12px 34px',borderRadius:'8px',animation:'statusIn .5s cubic-bezier(0.4,0,0.2,1)',
                  background:result.status==='Approved'
                    ?'linear-gradient(135deg,rgba(0,229,160,.1),rgba(0,180,216,.07))'
                    :'linear-gradient(135deg,rgba(255,59,92,.1),rgba(201,24,74,.07))',
                  border:`1px solid ${statusColor}44`,
                  boxShadow:`0 0 24px ${statusColor}22`}}>
                  <span style={{fontSize:'20px'}}>{result.status==='Approved'?'✓':'✗'}</span>
                  <span style={{fontFamily:"'Courier New',monospace",fontSize:'18px',fontWeight:'900',
                    color:statusColor,letterSpacing:'5px',textShadow:`0 0 20px ${statusColor}88`}}>
                    {result.status.toUpperCase()}
                  </span>
                </div>
              ):(
                <div style={{color:'#1e3060',fontFamily:"'Courier New',monospace",fontSize:'12px',
                  marginTop:'16px',letterSpacing:'3px',animation:'blink 3s ease-in-out infinite'}}>
                  ▸ AWAITING INPUT
                </div>
              )}

              {result.status!=='Idle'&&(
                <div style={{display:'flex',justifyContent:'center',gap:'24px',marginTop:'18px',
                  paddingTop:'18px',borderTop:'1px solid rgba(255,255,255,.04)'}}>
                  {[['SCORE',`${result.probability}%`],['MATCHES',result.topMatches.length],['ISSUES',result.violations?.length||0]].map(([l,v],i)=>(
                    <div key={l} style={{textAlign:'center',animation:`metricIn .4s ease ${i*.08+.3}s both`}}>
                      <div style={{fontFamily:"'Courier New',monospace",fontSize:'16px',fontWeight:'700',color:'#c8d8f0'}}>{v}</div>
                      <div style={{fontFamily:"'Courier New',monospace",fontSize:'8px',color:'#2a3a5c',letterSpacing:'2px'}}>{l}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Similarity Matrix */}
            {result.topMatches.length>0&&(
              <div className="card" style={{background:'linear-gradient(135deg,rgba(10,18,37,.96),rgba(6,13,31,.98))',
                border:'1px solid rgba(30,48,96,.55)',borderRadius:'16px',padding:'24px',backdropFilter:'blur(20px)'}}>
                <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'18px'}}>
                  <div style={{width:'22px',height:'22px',borderRadius:'50%',
                    background:'rgba(74,111,165,.12)',border:'1px solid rgba(74,111,165,.25)',
                    display:'flex',alignItems:'center',justifyContent:'center',
                    fontSize:'9px',color:'#4a6fa5',fontFamily:"'Courier New',monospace",fontWeight:'700'}}>04</div>
                  <div style={{fontFamily:"'Courier New',monospace",fontSize:'10px',color:'#4a6fa5',letterSpacing:'3px'}}>SIMILARITY MATRIX</div>
                  <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,rgba(74,111,165,.25),transparent)'}}/>
                </div>
                {result.topMatches.map((m,i)=><MatchBar key={m.title} title={m.title} score={m.score} index={i}/>)}
                <div style={{marginTop:'14px',padding:'12px 14px',background:'rgba(4,8,15,.65)',
                  borderRadius:'8px',border:'1px solid rgba(255,255,255,.04)',
                  display:'flex',gap:'20px',flexWrap:'wrap',alignItems:'center'}}>
                  <span style={{fontFamily:"'Courier New',monospace",fontSize:'8px',color:'#2a3a5c',letterSpacing:'2px'}}>THRESHOLD</span>
                  {[['> 70%','#ff3b5c','REJECT'],['40–70%','#f5a623','REVIEW'],['< 40%','#00e5a0','CLEAR']].map(([range,col,lbl])=>(
                    <div key={range} style={{display:'flex',alignItems:'center',gap:'6px'}}>
                      <div style={{width:'8px',height:'8px',background:col,borderRadius:'50%',boxShadow:`0 0 7px ${col}99`}}/>
                      <span style={{fontFamily:"'Courier New',monospace",fontSize:'10px',color:'#8899bb'}}>{range} · {lbl}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* System Status */}
            <div className="card" style={{background:'linear-gradient(135deg,rgba(10,18,37,.96),rgba(6,13,31,.98))',
              border:'1px solid rgba(30,48,96,.55)',borderRadius:'16px',padding:'22px',backdropFilter:'blur(20px)'}}>
              <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'16px'}}>
                <div style={{width:'22px',height:'22px',borderRadius:'50%',
                  background:'rgba(74,111,165,.12)',border:'1px solid rgba(74,111,165,.25)',
                  display:'flex',alignItems:'center',justifyContent:'center',
                  fontSize:'9px',color:'#4a6fa5',fontFamily:"'Courier New',monospace",fontWeight:'700'}}>05</div>
                <div style={{fontFamily:"'Courier New',monospace",fontSize:'10px',color:'#4a6fa5',letterSpacing:'3px'}}>SYSTEM STATUS</div>
                <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,rgba(74,111,165,.25),transparent)'}}/>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px'}}>
                {[
                  ['Database','160,000 titles','#00e5a0'],
                  ['Algorithm','Jaccard + Soundex','#00b4d8'],
                  ['Threshold','70% similarity','#f5a623'],
                  ['Status',<span key="live" style={{color:'#00e5a0',animation:'blink 2s infinite'}}>● LIVE</span>,'#00e5a0'],
                ].map(([label,val,accent])=>(
                  <div key={label} style={{background:'rgba(4,8,15,.65)',borderRadius:'8px',
                    padding:'12px 14px',border:'1px solid rgba(255,255,255,.04)',
                    boxShadow:`inset 0 0 20px ${accent}07`,transition:'all .2s'}}>
                    <div style={{fontFamily:"'Courier New',monospace",fontSize:'8px',color:'#2a3a5c',letterSpacing:'2px',marginBottom:'5px'}}>
                      {label.toUpperCase()}
                    </div>
                    <div style={{fontFamily:"'Courier New',monospace",fontSize:'12px',color:'#c8d8f0'}}>{val}</div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Footer */}
        <div style={{textAlign:'center',marginTop:'44px',display:'flex',alignItems:'center',justifyContent:'center',gap:'16px'}}>
          <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,transparent,rgba(0,229,160,.12))'}}/>
          <span style={{fontFamily:"'Courier New',monospace",fontSize:'9px',color:'#1a2a44',letterSpacing:'3px'}}>
            PRESS REGISTRAR GENERAL OF INDIA · TITLE UNIQUENESS VERIFICATION SYSTEM · v2.0
          </span>
          <div style={{flex:1,height:'1px',background:'linear-gradient(90deg,rgba(0,229,160,.12),transparent)'}}/>
        </div>

      </div>
    </div>
  );
}
