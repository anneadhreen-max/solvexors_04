import { useState, useEffect, useRef } from "react";

// ── CONSTANTS ──────────────────────────────────────────────────────────────
const DOMAINS = ['Strategy & Consulting','Finance & Banking','Hospital Management','Healthcare Admin','Product Management','Marketing & Brand','Operations & SCM','Data & Analytics','HR & OB','Entrepreneurship','General Management','International Business'];
const SECTORS = ['Management Consulting','Investment Banking','Private Equity / VC','Hospitals & Healthcare','Pharma & Life Sciences','Tech / SaaS','E-commerce','FMCG / Retail','Manufacturing','Media / Entertainment','Financial Services'];
const LOCS = ['Mumbai','Bangalore','Delhi / NCR','Hyderabad','Chennai','Pune','Ahmedabad','Kolkata','Remote / Hybrid'];
const DURS = ['2 months','3 months','6 months','Flexible'];
const STIPENDS = ['₹30K–50K / month','₹50K–75K / month','₹75K–1L / month','₹1L+ / month'];
const SKILLS = ['Excel','PowerPoint','SQL','Python','Tableau','R','SAP','Salesforce','Financial Modeling','Market Research','Six Sigma','Lean','CRM','Bloomberg','SPSS','Power BI','Google Analytics','Project Management'];
const SIZES = ['Startup (< 50)','Small (50–500)','Mid-size (500–5000)','Large (5000+)','MNC'];
const ROLE_COLORS = { student:'#1d4ed8', company:'#1e3a8a', institute:'#0369a1', admin:'#7c3aed' };
const SCREEN_STAGES = ['new','reviewing','shortlisted','interview','offered','rejected'];
const SCREEN_COLORS = { new:'#64748b', reviewing:'#d97706', shortlisted:'#2563eb', interview:'#7c3aed', offered:'#059669', rejected:'#dc2626' };

const DEMO_ADMIN = { id:'admin_1', name:'Solvexors Admin', email:'admin@solvexors.com', password:'admin123', role:'admin', avatar:'SA' };

// ── STORAGE ────────────────────────────────────────────────────────────────
const DB = {
  async get(k) { try { const r = await window.storage.get(k); return r ? JSON.parse(r.value) : null; } catch { return null; } },
  async set(k, v) { try { await window.storage.set(k, JSON.stringify(v)); } catch(e){} },
};

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
function initials(name='') { return name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase(); }
function toggle(arr, item) { return arr.includes(item) ? arr.filter(x=>x!==item) : [...arr, item]; }

function matchScore(sp, cp) {
  if (!sp || !cp) return 0;
  let s = 0;
  const d1 = sp.domains||[], d2 = [cp.domain];
  if (d1.some(d=>d2.includes(d))) s += 30;
  const sec1 = sp.sector||'', sec2 = cp.sector||'';
  if (sec1 && sec2 && sec1===sec2) s += 20;
  if (sp.location && (sp.location===cp.location || cp.location?.includes('Remote'))) s += 15;
  const sk1 = sp.skills||[], sk2 = cp.requiredSkills||[];
  if (sk2.length) s += Math.round(sk2.filter(x=>sk1.includes(x)).length/sk2.length*20);
  if (sp.size && cp.size && sp.size===cp.size) s += 10;
  if (sp.duration && cp.duration && sp.duration===cp.duration) s += 5;
  return Math.min(s, 100);
}

// ── THEME ──────────────────────────────────────────────────────────────────
const T = {
  rb:'#1d4ed8', rbDk:'#1e3a8a', rbMd:'#3b82f6', rbLt:'#bfdbfe', rbXs:'#eff6ff',
  white:'#ffffff', ink:'#0f172a', soft:'#334155', muted:'#64748b',
  border:'#e2e8f0', bg:'#f8fafc', bg2:'#f1f5f9',
  success:'#059669', successLt:'#ecfdf5', warning:'#d97706', warningLt:'#fffbeb',
  danger:'#dc2626', dangerLt:'#fef2f2', purple:'#7c3aed', purpleLt:'#f5f3ff',
  sky:'#0369a1', skyLt:'#e0f2fe',
};

const Sty = {
  card: { background:T.white, border:`1px solid ${T.border}`, borderRadius:14, padding:20 },
  input: (focus)=>({ width:'100%', fontFamily:'inherit', fontSize:14, padding:'10px 13px', border:`1.5px solid ${focus?T.rb:T.border}`, borderRadius:8, outline:'none', color:T.ink, background:T.white, boxShadow:focus?`0 0 0 3px rgba(29,78,216,0.12)`:'none', transition:'all 0.15s' }),
  btn:(v='primary')=>({ display:'inline-flex', alignItems:'center', justifyContent:'center', gap:6, fontFamily:'inherit', fontSize:14, fontWeight:600, padding:'9px 18px', borderRadius:8, cursor:'pointer', border:`1.5px solid ${T.border}`, transition:'all 0.18s',
    ...(v==='primary'?{background:T.rb,color:'#fff',borderColor:T.rb}:v==='dk'?{background:T.rbDk,color:'#fff',borderColor:T.rbDk}:v==='ghost'?{background:'transparent',color:T.muted,borderColor:'transparent'}:v==='danger'?{background:T.dangerLt,color:T.danger,borderColor:'#fca5a5'}:{background:T.white,color:T.soft,borderColor:T.border})
  }),
  label:{ fontSize:12, fontWeight:600, color:T.soft, letterSpacing:'0.02em', display:'block', marginBottom:5 },
  chip:(on,c=T.rb)=>({ padding:'5px 12px', borderRadius:99, fontSize:12, fontWeight:500, cursor:'pointer', border:`1.5px solid ${on?c:T.border}`, background:on?`${c}14`:'transparent', color:on?c:T.muted, transition:'all 0.15s', fontFamily:'inherit' }),
  tag:(c)=>({ display:'inline-flex', alignItems:'center', fontSize:11, fontWeight:600, padding:'3px 9px', borderRadius:6, background:`${c}14`, color:c }),
};

// ── SMALL COMPONENTS ──────────────────────────────────────────────────────
function Inp({ label, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
      {label && <label style={Sty.label}>{label}</label>}
      {props.as==='select' ? (
        <select {...props} as={undefined} style={Sty.input(focused)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}>
          {props.children}
        </select>
      ) : props.as==='textarea' ? (
        <textarea {...props} as={undefined} style={{...Sty.input(focused),resize:'vertical',minHeight:72}} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} />
      ) : (
        <input {...props} style={Sty.input(focused)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} />
      )}
    </div>
  );
}

function Btn({ v='primary', children, style={}, ...props }) {
  return <button style={{...Sty.btn(v),...style}} {...props}>{children}</button>;
}

function Avatar({ name, size=36, bg=T.rbXs, color=T.rb }) {
  return <div style={{ width:size, height:size, borderRadius:'50%', background:bg, color, fontSize:size*0.36, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{initials(name)}</div>;
}

function Badge({ text, color=T.rb }) {
  return <span style={Sty.tag(color)}>{text}</span>;
}

function ScoreBadge({ score }) {
  const c = score>=75?T.success:score>=50?T.warning:T.muted;
  return <span style={{ display:'inline-flex', alignItems:'center', gap:4, fontSize:12, fontWeight:700, color:c, background:`${c}12`, border:`1px solid ${c}30`, borderRadius:99, padding:'3px 10px' }}>◉ {score}%</span>;
}

function StatusBadge({ status }) {
  const c = SCREEN_COLORS[status]||T.muted;
  const L = { new:'New', reviewing:'Reviewing', shortlisted:'Shortlisted', interview:'Interview', offered:'Offered', rejected:'Rejected' };
  return <span style={{...Sty.tag(c), fontSize:11}}>{L[status]||status}</span>;
}

function SectionHead({ title, sub, action }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:18, flexWrap:'wrap', gap:10 }}>
      <div><div style={{ fontSize:20, fontWeight:700, color:T.ink, letterSpacing:'-0.02em', fontFamily:"'DM Serif Display', serif" }}>{title}</div>
        {sub && <div style={{ fontSize:13, color:T.muted, marginTop:3 }}>{sub}</div>}</div>
      {action}
    </div>
  );
}

function StatCard({ n, label, color=T.rb }) {
  return (
    <div style={{ background:T.white, border:`1px solid ${T.border}`, borderRadius:12, padding:'14px 16px', textAlign:'center' }}>
      <div style={{ fontSize:28, fontWeight:800, color, letterSpacing:'-0.03em' }}>{n}</div>
      <div style={{ fontSize:12, color:T.muted, marginTop:2, fontWeight:500 }}>{label}</div>
    </div>
  );
}

function Toast({ msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3200); return ()=>clearTimeout(t); }, []);
  const bg = type==='success'?T.success:type==='error'?T.danger:T.rbDk;
  return (
    <div style={{ position:'fixed', bottom:24, right:24, background:bg, color:'#fff', padding:'12px 18px', borderRadius:10, fontSize:14, fontWeight:500, zIndex:1000, boxShadow:'0 4px 24px rgba(0,0,0,0.18)', display:'flex', gap:8, alignItems:'center', maxWidth:320 }}>
      <span>{type==='success'?'✓':type==='error'?'✕':'ℹ'}</span>{msg}
    </div>
  );
}

function Tabs({ tabs, active, onChange, accent=T.rb }) {
  return (
    <div style={{ display:'flex', gap:2, overflowX:'auto', scrollbarWidth:'none', borderBottom:`1px solid ${T.border}`, marginBottom:22 }}>
      {tabs.map(t => (
        <button key={t.id} onClick={()=>onChange(t.id)} style={{ padding:'10px 14px', border:'none', background:'none', cursor:'pointer', fontSize:13, fontWeight:600, fontFamily:'inherit', whiteSpace:'nowrap', color:active===t.id?accent:T.muted, borderBottom:`2px solid ${active===t.id?accent:'transparent'}`, transition:'all 0.18s' }}>
          {t.icon && <span style={{ marginRight:6 }}>{t.icon}</span>}{t.label}
          {t.badge ? <span style={{ marginLeft:6, background:accent, color:'#fff', fontSize:10, fontWeight:700, borderRadius:99, padding:'1px 6px' }}>{t.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}

// ── TOPBAR ─────────────────────────────────────────────────────────────────
function Topbar({ user, tabs, activeTab, onTab, onLogout }) {
  const accent = ROLE_COLORS[user.role]||T.rb;
  const roleLabel = { student:'Student', company:'Company', institute:'Institute', admin:'Admin' }[user.role];
  return (
    <div style={{ background:T.white, borderBottom:`1px solid ${T.border}`, position:'sticky', top:0, zIndex:100 }}>
      <div style={{ maxWidth:1080, margin:'0 auto', padding:'0 20px', display:'flex', alignItems:'center', gap:12, height:56 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, marginRight:8, flexShrink:0 }}>
          <div style={{ width:32, height:32, background:T.rbDk, borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <span style={{ color:'#fff', fontSize:16, fontWeight:800 }}>S</span>
          </div>
          <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:19, color:T.ink }}>Solvexors</span>
        </div>
        <div style={{ display:'flex', gap:1, flex:1, overflowX:'auto', scrollbarWidth:'none' }}>
          {tabs.map(t => (
            <button key={t.id} onClick={()=>onTab(t.id)} style={{ padding:'8px 13px', border:'none', background:activeTab===t.id?T.rbXs:'none', borderRadius:8, cursor:'pointer', fontSize:13, fontWeight:500, fontFamily:'inherit', whiteSpace:'nowrap', color:activeTab===t.id?accent:T.muted, transition:'all 0.15s' }}>
              {t.icon} {t.label}
              {t.badge ? <span style={{ marginLeft:5, background:accent, color:'#fff', fontSize:10, borderRadius:99, padding:'1px 6px' }}>{t.badge}</span> : null}
            </button>
          ))}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
          <div style={{ fontSize:11, fontWeight:600, background:`${accent}14`, color:accent, border:`1px solid ${accent}30`, borderRadius:99, padding:'3px 9px' }}>{roleLabel}</div>
          <Avatar name={user.name} size={30} />
          <Btn v='ghost' onClick={onLogout} style={{ padding:'6px 10px', fontSize:12 }}>Sign out</Btn>
        </div>
      </div>
    </div>
  );
}

// ── LANDING ────────────────────────────────────────────────────────────────
function Landing({ onSelect }) {
  const portals = [
    { role:'student', icon:'🎓', title:'Student', sub:'MBA Candidate', desc:'Build your profile, scan & optimise your resume for ATS, and discover matched internships.', features:['ATS Resume Analyser','Match score rankings','Application tracker','Interview prep tools'], color:T.rb },
    { role:'company', icon:'🏢', title:'Company', sub:'Recruiter Portal', desc:'Post internship roles, browse pre-screened MBA talent, and manage your candidate pipeline.', features:['Smart candidate matching','Screening pipeline','Role management','Analytics dashboard'], color:T.rbDk },
    { role:'institute', icon:'🏛️', title:'Institute', sub:'Business School', desc:'Monitor your batch placements, track company partnerships, and view cohort analytics.', features:['Batch placement tracker','Company partner list','Cohort analytics','Student roster'], color:T.sky },
    { role:'admin', icon:'⚙️', title:'Admin', sub:'Solvexors Team', desc:'Platform-wide oversight — users, matches, companies, institutes, and revenue metrics.', features:['Platform analytics','User management','Approval workflows','Revenue dashboard'], color:T.purple },
  ];
  return (
    <div style={{ minHeight:'100vh', background:`linear-gradient(135deg, ${T.rbDk} 0%, #1e40af 50%, #1d4ed8 100%)`, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'40px 20px', gap:48 }}>
      <div style={{ textAlign:'center', color:'#fff' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, marginBottom:20 }}>
          <div style={{ width:44, height:44, background:'rgba(255,255,255,0.15)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, fontWeight:800, color:'#fff', border:'1.5px solid rgba(255,255,255,0.2)' }}>S</div>
          <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:28, color:'#fff', letterSpacing:'-0.01em' }}>Solvexors</span>
        </div>
        <div style={{ fontSize:11, letterSpacing:'0.3em', fontWeight:700, color:'rgba(255,255,255,0.6)', marginBottom:14 }}>MBA INTERNSHIP TALENT PLATFORM</div>
        <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:42, lineHeight:1.1, marginBottom:12, color:'#fff' }}>
          Where <em style={{ fontStyle:'italic', color:T.rbLt }}>exceptional</em> MBA<br />talent meets opportunity
        </h1>
        <p style={{ color:'rgba(255,255,255,0.7)', fontSize:16, maxWidth:480, margin:'0 auto' }}>
          One platform. Four portals. Students, companies, institutes, and our team — all connected.
        </p>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(230px,1fr))', gap:16, width:'100%', maxWidth:1000 }}>
        {portals.map(({ role, icon, title, sub, desc, features, color }) => (
          <div key={role} onClick={()=>onSelect(role)}
            style={{ background:T.white, borderRadius:16, padding:24, cursor:'pointer', transition:'all 0.25s', border:`2px solid transparent` }}
            onMouseEnter={e=>{ e.currentTarget.style.transform='translateY(-4px)'; e.currentTarget.style.boxShadow=`0 12px 40px rgba(0,0,0,0.15)`; e.currentTarget.style.borderColor=color; }}
            onMouseLeave={e=>{ e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='none'; e.currentTarget.style.borderColor='transparent'; }}>
            <div style={{ fontSize:32, marginBottom:10 }}>{icon}</div>
            <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:20, color:T.ink, marginBottom:2 }}>{title}</div>
            <div style={{ fontSize:11, fontWeight:700, color, letterSpacing:'0.07em', marginBottom:12 }}>{sub}</div>
            <div style={{ fontSize:13, color:T.muted, lineHeight:1.6, marginBottom:16 }}>{desc}</div>
            <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
              {features.map(f=>(
                <div key={f} style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:T.soft }}>
                  <span style={{ color, fontSize:14 }}>✦</span>{f}
                </div>
              ))}
            </div>
            <div style={{ marginTop:18, display:'flex', alignItems:'center', gap:6, fontSize:13, fontWeight:700, color }}>
              Enter portal <span>→</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display:'flex', gap:28, color:'rgba(255,255,255,0.55)', fontSize:12 }}>
        {['AI-powered matching','ATS resume scanner','4-portal system','Real-time pipeline'].map(f=><span key={f}>✓ {f}</span>)}
      </div>
    </div>
  );
}

// ── AUTH ───────────────────────────────────────────────────────────────────
function Auth({ role, onBack, onLogin, students, companies, institutes, setStudents, setCompanies, setInstitutes }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name:'', org:'', email:'', password:'', code:'' });
  const [error, setError] = useState('');
  const color = ROLE_COLORS[role]||T.rb;
  const roleLabel = { student:'Student', company:'Company', institute:'Institute', admin:'Solvexors Admin' }[role];
  const icon = { student:'🎓', company:'🏢', institute:'🏛️', admin:'⚙️' }[role];

  const f = (k,v) => setForm(p=>({...p,[k]:v}));

  async function submit() {
    setError('');
    if (!form.email || !form.password) { setError('Please fill all required fields.'); return; }
    if (role==='admin') {
      if (form.email===DEMO_ADMIN.email && form.password===DEMO_ADMIN.password) { onLogin(DEMO_ADMIN); return; }
      setError('Invalid admin credentials.'); return;
    }
    const pool = role==='student'?students:role==='company'?companies:institutes;
    const setPool = role==='student'?setStudents:role==='company'?setCompanies:setInstitutes;
    const key = `sol_${role}s`;
    if (mode==='register') {
      const nameField = role==='student'?form.name:form.org;
      if (!nameField) { setError('Please enter your name.'); return; }
      if (pool.find(u=>u.email===form.email)) { setError('This email is already registered.'); return; }
      const user = { id:uid(), name:nameField, email:form.email, password:form.password, role, approved:role==='student'?true:false, profile:null, joinedAt:new Date().toISOString() };
      const updated = [...pool, user];
      setPool(updated);
      await DB.set(key, updated);
      onLogin(user);
    } else {
      const user = pool.find(u=>u.email===form.email && u.password===form.password);
      if (!user) { setError('Invalid credentials.'); return; }
      onLogin(user);
    }
  }

  return (
    <div style={{ minHeight:'100vh', background:`linear-gradient(135deg, ${T.rbDk} 0%, ${T.rb} 100%)`, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ width:'100%', maxWidth:420 }}>
        <button onClick={onBack} style={{ ...Sty.btn('ghost'), color:'rgba(255,255,255,0.7)', marginBottom:20, fontSize:13 }}>← Back to home</button>
        <div style={{ ...Sty.card, padding:32, boxShadow:'0 8px 40px rgba(0,0,0,0.18)' }}>
          <div style={{ fontSize:32, marginBottom:8 }}>{icon}</div>
          <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, marginBottom:4, color:T.ink }}>{mode==='login'?'Welcome back':'Create account'}</h2>
          <p style={{ fontSize:13, color:T.muted, marginBottom:24 }}>{roleLabel} Portal</p>
          {role!=='admin' && (
            <div style={{ display:'flex', gap:4, marginBottom:24, background:T.bg, borderRadius:10, padding:4 }}>
              {['login','register'].map(m=>(
                <button key={m} onClick={()=>setMode(m)} style={{ flex:1, padding:'8px', borderRadius:7, border:'none', cursor:'pointer', fontSize:13, fontWeight:600, fontFamily:'inherit', transition:'all 0.2s', background:mode===m?color:'transparent', color:mode===m?'#fff':T.muted }}>
                  {m==='login'?'Sign In':'Register'}
                </button>
              ))}
            </div>
          )}
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {mode==='register' && role==='student' && <Inp label="Full Name *" placeholder="Your full name" value={form.name} onChange={e=>f('name',e.target.value)} />}
            {mode==='register' && role!=='student' && <Inp label={role==='company'?'Company Name *':'Institute Name *'} placeholder={role==='company'?'e.g. Apollo Hospitals':'e.g. IIM Bangalore'} value={form.org} onChange={e=>f('org',e.target.value)} />}
            <Inp label="Email *" type="email" placeholder="your@email.com" value={form.email} onChange={e=>f('email',e.target.value)} />
            <Inp label="Password *" type="password" placeholder="••••••••" value={form.password} onChange={e=>f('password',e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()} />
          </div>
          {error && <div style={{ marginTop:14, padding:'10px 13px', background:T.dangerLt, color:T.danger, borderRadius:8, fontSize:13, border:`1px solid #fca5a5` }}>{error}</div>}
          <Btn onClick={submit} style={{ width:'100%', marginTop:20, padding:'11px', background:color, borderColor:color, justifyContent:'center' }}>
            {mode==='login'?'Sign In →':'Create Account →'}
          </Btn>
          {role==='admin' && <p style={{ fontSize:12, color:T.muted, marginTop:12, textAlign:'center' }}>Demo: admin@solvexors.com / admin123</p>}
        </div>
      </div>
    </div>
  );
}

// ── ATS RESUME ANALYSER ────────────────────────────────────────────────────
function ATSAnalyser({ user, onSave }) {
  const [resumeText, setResumeText] = useState(user.ats?.resumeText||'');
  const [domain, setDomain] = useState(user.profile?.domains?.[0]||DOMAINS[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(user.ats?.result||null);
  const [tab, setTab] = useState('input');

  async function analyse() {
    if (!resumeText.trim()) return;
    setLoading(true);
    try {
      const prompt = `You are an expert ATS (Applicant Tracking System) resume analyst for MBA internship placements in India.

Analyse this resume for the domain: "${domain}"

RESUME TEXT:
${resumeText}

Respond with a JSON object only (no markdown, no backticks) with this exact structure:
{
  "atsScore": <number 0-100>,
  "scoreBreakdown": {
    "formatting": <0-25>,
    "keywords": <0-25>,
    "impact": <0-25>,
    "structure": <0-25>
  },
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "criticalIssues": ["<issue 1>", "<issue 2>"],
  "missingKeywords": ["<keyword 1>", "<keyword 2>", "<keyword 3>", "<keyword 4>", "<keyword 5>"],
  "improvementSuggestions": [
    {"section": "<section name>", "issue": "<what is wrong>", "fix": "<how to fix it>"}
  ],
  "optimisedSummary": "<A 3-sentence ATS-optimised professional summary for this person targeting ${domain} roles>",
  "optimisedBullets": ["<rewritten strong bullet 1>", "<rewritten strong bullet 2>", "<rewritten strong bullet 3>"],
  "atsRating": "<Excellent|Good|Needs Work|Poor>"
}`;
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ model:'claude-sonnet-4-20250514', max_tokens:1500, messages:[{role:'user',content:prompt}] })
      });
      const data = await resp.json();
      const text = data.content?.[0]?.text||'{}';
      let clean = text.replace(/```json|```/g,'').trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
      setTab('result');
      await onSave({ resumeText, domain, result:parsed, analysedAt:new Date().toISOString() });
    } catch(e) { console.error(e); }
    setLoading(false);
  }

  const scoreColor = (s) => s>=75?T.success:s>=50?T.warning:T.danger;

  return (
    <div>
      <SectionHead title="ATS Resume Analyser" sub="Paste your resume, pick your target domain, and get an AI-powered ATS compatibility report." />
      <Tabs tabs={[{id:'input',icon:'📄',label:'Resume Input'},{id:'result',icon:'📊',label:'ATS Report',badge:result?'1':''}]} active={tab} onChange={setTab} />
      {tab==='input' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ ...Sty.card }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:16 }}>
              <Inp label="Target Domain" as="select" value={domain} onChange={e=>setDomain(e.target.value)}>
                {DOMAINS.map(d=><option key={d}>{d}</option>)}
              </Inp>
              <div style={{ display:'flex', alignItems:'flex-end' }}>
                <Btn onClick={analyse} style={{ width:'100%', background:T.rb, borderColor:T.rb, color:'#fff', justifyContent:'center', padding:'10px' }} disabled={loading||!resumeText.trim()}>
                  {loading ? '⏳ Analysing...' : '✦ Run ATS Analysis'}
                </Btn>
              </div>
            </div>
            <Inp label="Paste your resume text here *" as="textarea" placeholder="Paste your full resume content — work experience, education, skills, achievements, certifications..." value={resumeText} onChange={e=>setResumeText(e.target.value)} style={{ minHeight:320, fontFamily:'monospace', fontSize:13 }} />
            <div style={{ display:'flex', gap:8, alignItems:'center', marginTop:10, padding:12, background:T.rbXs, borderRadius:8, border:`1px solid ${T.rbLt}` }}>
              <span style={{ fontSize:16 }}>💡</span>
              <span style={{ fontSize:12, color:T.rbDk }}>Tip: Paste the complete text of your resume including all sections. The more complete, the more accurate the analysis.</span>
            </div>
          </div>
        </div>
      )}
      {tab==='result' && result && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {/* Score card */}
          <div style={{ ...Sty.card, background:`linear-gradient(135deg, ${T.rbDk}, ${T.rb})`, color:'#fff', padding:28 }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:16 }}>
              <div>
                <div style={{ fontSize:12, fontWeight:700, letterSpacing:'0.1em', color:'rgba(255,255,255,0.7)', marginBottom:6 }}>ATS COMPATIBILITY SCORE</div>
                <div style={{ display:'flex', alignItems:'baseline', gap:8 }}>
                  <span style={{ fontSize:64, fontWeight:800, letterSpacing:'-0.04em' }}>{result.atsScore}</span>
                  <span style={{ fontSize:20, opacity:0.7 }}>/ 100</span>
                </div>
                <div style={{ marginTop:6, fontSize:15, fontWeight:600, opacity:0.9 }}>{result.atsRating} · {domain}</div>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {Object.entries(result.scoreBreakdown||{}).map(([k,v])=>(
                  <div key={k} style={{ display:'flex', gap:12, alignItems:'center' }}>
                    <span style={{ fontSize:12, opacity:0.8, width:80, textTransform:'capitalize' }}>{k}</span>
                    <div style={{ width:100, height:6, background:'rgba(255,255,255,0.2)', borderRadius:3 }}>
                      <div style={{ width:`${(v/25)*100}%`, height:'100%', background:'rgba(255,255,255,0.9)', borderRadius:3 }} />
                    </div>
                    <span style={{ fontSize:12, opacity:0.9, fontWeight:700 }}>{v}/25</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <div style={Sty.card}>
              <div style={{ fontSize:13, fontWeight:700, color:T.success, marginBottom:12 }}>✦ Strengths</div>
              {(result.strengths||[]).map((s,i)=><div key={i} style={{ display:'flex', gap:8, marginBottom:8, fontSize:13 }}><span style={{ color:T.success }}>✓</span><span style={{ color:T.soft }}>{s}</span></div>)}
            </div>
            <div style={Sty.card}>
              <div style={{ fontSize:13, fontWeight:700, color:T.danger, marginBottom:12 }}>⚠ Critical Issues</div>
              {(result.criticalIssues||[]).map((s,i)=><div key={i} style={{ display:'flex', gap:8, marginBottom:8, fontSize:13 }}><span style={{ color:T.danger }}>!</span><span style={{ color:T.soft }}>{s}</span></div>)}
            </div>
          </div>
          <div style={Sty.card}>
            <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:12 }}>Missing ATS Keywords</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
              {(result.missingKeywords||[]).map(kw=><span key={kw} style={{ fontSize:12, padding:'5px 11px', borderRadius:99, background:T.warningLt, color:T.warning, border:`1px solid ${T.warning}30`, fontWeight:600 }}>+ {kw}</span>)}
            </div>
          </div>
          <div style={Sty.card}>
            <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:14 }}>Improvement Suggestions</div>
            {(result.improvementSuggestions||[]).map((s,i)=>(
              <div key={i} style={{ marginBottom:14, padding:14, background:T.bg, borderRadius:10, border:`1px solid ${T.border}` }}>
                <div style={{ fontSize:12, fontWeight:700, color:T.rb, marginBottom:4 }}>📌 {s.section}</div>
                <div style={{ fontSize:13, color:T.danger, marginBottom:6 }}>Issue: {s.issue}</div>
                <div style={{ fontSize:13, color:T.success }}>Fix: {s.fix}</div>
              </div>
            ))}
          </div>
          <div style={Sty.card}>
            <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:12 }}>✦ AI-Optimised Professional Summary</div>
            <div style={{ padding:16, background:T.rbXs, borderRadius:10, fontSize:14, color:T.ink, lineHeight:1.7, borderLeft:`3px solid ${T.rb}` }}>
              {result.optimisedSummary}
            </div>
          </div>
          <div style={Sty.card}>
            <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:12 }}>✦ Rewritten High-Impact Bullets</div>
            {(result.optimisedBullets||[]).map((b,i)=>(
              <div key={i} style={{ display:'flex', gap:10, marginBottom:10, padding:12, background:T.bg, borderRadius:8, fontSize:13, color:T.soft }}>
                <span style={{ color:T.rb, fontWeight:700 }}>→</span>{b}
              </div>
            ))}
          </div>
          <Btn onClick={()=>setTab('input')} style={{ alignSelf:'flex-start' }}>← Reanalyse</Btn>
        </div>
      )}
      {tab==='result' && !result && (
        <div style={{ ...Sty.card, textAlign:'center', padding:60 }}>
          <div style={{ fontSize:40, marginBottom:12 }}>📊</div>
          <div style={{ color:T.muted }}>No analysis yet — go to Resume Input and run the analyser.</div>
          <Btn onClick={()=>setTab('input')} style={{ marginTop:16 }}>Go to Input →</Btn>
        </div>
      )}
    </div>
  );
}

// ── STUDENT PORTAL ─────────────────────────────────────────────────────────
function StudentPortal({ user, setUser, companies, screenings, setScreenings, students, setStudents }) {
  const [tab, setTab] = useState('dashboard');
  const tabs = [
    {id:'dashboard',icon:'🏠',label:'Dashboard'},
    {id:'ats',icon:'📄',label:'Resume ATS'},
    {id:'matches',icon:'🎯',label:'My Matches'},
    {id:'applications',icon:'📋',label:'Applications'},
    {id:'profile',icon:'👤',label:'Profile'},
  ];

  const sp = user.profile||{};
  const myScreenings = screenings.filter(s=>s.studentId===user.id);
  const matches = companies.filter(c=>c.profile&&c.approved!==false).map(c=>({...c,score:matchScore(sp,c.profile)})).sort((a,b)=>b.score-a.score);

  async function saveAts(ats) {
    const updated = {...user, ats};
    setUser(updated);
    const newStudents = students.map(s=>s.id===user.id?updated:s);
    setStudents(newStudents);
    await DB.set('sol_students', newStudents);
  }

  async function saveProfile(profile) {
    const updated = {...user, profile};
    setUser(updated);
    const newStudents = students.map(s=>s.id===user.id?updated:s);
    setStudents(newStudents);
    await DB.set('sol_students', newStudents);
  }

  const statusCounts = {};
  SCREEN_STAGES.forEach(s=>{statusCounts[s]=myScreenings.filter(sc=>sc.status===s).length;});

  return (
    <div style={{ minHeight:'100vh', background:T.bg }}>
      <div style={{ maxWidth:1000, margin:'0 auto', padding:'24px 20px' }}>
        <Tabs tabs={tabs.map(t=>({...t,badge:t.id==='applications'?myScreenings.length||undefined:undefined}))} active={tab} onChange={setTab} />
        {tab==='dashboard' && (
          <div>
            <div style={{ marginBottom:22, padding:22, background:`linear-gradient(135deg, ${T.rbDk}, ${T.rb})`, borderRadius:14, color:'#fff' }}>
              <div style={{ fontSize:11, letterSpacing:'0.1em', fontWeight:700, color:'rgba(255,255,255,0.7)' }}>WELCOME BACK</div>
              <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, marginTop:4 }}>{user.name}</div>
              <div style={{ fontSize:13, opacity:0.8, marginTop:2 }}>{sp.institute||'Complete your profile to see matches'} {sp.program?`· ${sp.program}`:''}</div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:22 }}>
              <StatCard n={matches.length} label="Companies matched" />
              <StatCard n={matches.filter(m=>m.score>=70).length} label="Strong matches (70%+)" color={T.success} />
              <StatCard n={myScreenings.length} label="Applications" color={T.warning} />
              <StatCard n={myScreenings.filter(s=>s.status==='offered').length} label="Offers received" color={T.purple} />
            </div>
            {user.ats?.result && (
              <div style={{ ...Sty.card, marginBottom:16, display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:700, color:T.ink }}>Resume ATS Score</div>
                  <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>Last analysed: {new Date(user.ats.analysedAt).toLocaleDateString()}</div>
                </div>
                <div style={{ fontSize:36, fontWeight:800, color:T.rb }}>{user.ats.result.atsScore}<span style={{ fontSize:14, color:T.muted }}>/100</span></div>
                <Btn onClick={()=>setTab('ats')}>View Report →</Btn>
              </div>
            )}
            <div style={{ fontSize:14, fontWeight:700, color:T.ink, marginBottom:12 }}>Recent Matches</div>
            {matches.slice(0,3).map(co=>(
              <div key={co.id} style={{ ...Sty.card, display:'flex', justifyContent:'space-between', alignItems:'center', gap:14, flexWrap:'wrap', marginBottom:10 }}>
                <div><div style={{ fontWeight:600, color:T.ink }}>{co.name}</div><div style={{ fontSize:12, color:T.muted }}>{co.profile?.roleTitle||'Internship'} · {co.profile?.location}</div></div>
                <ScoreBadge score={co.score} />
              </div>
            ))}
            {!sp.university && <div style={{ ...Sty.card, background:T.rbXs, border:`1px solid ${T.rbLt}`, marginTop:8 }}>
              <span style={{ fontSize:13, color:T.rbDk }}>👋 Complete your profile to unlock personalised matches. <button onClick={()=>setTab('profile')} style={{ color:T.rb, fontWeight:700, background:'none', border:'none', cursor:'pointer', fontSize:13 }}>Go to Profile →</button></span>
            </div>}
          </div>
        )}
        {tab==='ats' && <ATSAnalyser user={user} onSave={saveAts} />}
        {tab==='matches' && <StudentMatches matches={matches} screenings={myScreenings} screenings_all={screenings} setScreenings={setScreenings} userId={user.id} />}
        {tab==='applications' && <StudentApplications screenings={myScreenings} companies={companies} />}
        {tab==='profile' && <StudentProfileForm user={user} onSave={saveProfile} />}
      </div>
    </div>
  );
}

function StudentMatches({ matches, screenings, screenings_all, setScreenings, userId }) {
  const getStatus = cid => screenings.find(s=>s.companyId===cid)?.status||null;
  return (
    <div>
      <SectionHead title="My Matches" sub={`${matches.length} companies matched · ranked by compatibility score`} />
      {matches.length===0 ? <div style={{...Sty.card,textAlign:'center',padding:60}}><div style={{fontSize:40}}>🔍</div><div style={{color:T.muted,marginTop:8}}>No companies yet. Complete your profile for matches.</div></div> : (
        matches.map(co => {
          const cp = co.profile; const status = getStatus(co.id);
          return (
            <div key={co.id} style={{ ...Sty.card, marginBottom:12 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap', marginBottom:6 }}>
                    <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:T.ink }}>{co.name}</span>
                    <ScoreBadge score={co.score} />
                    {status && <StatusBadge status={status} />}
                  </div>
                  <div style={{ fontSize:13, color:T.rb, fontWeight:600, marginBottom:8 }}>{cp.roleTitle||'Internship'} · {cp.domain}</div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:14, fontSize:12, color:T.muted, marginBottom:8 }}>
                    <span>🏭 {cp.sector}</span><span>📍 {cp.location}</span><span>🏢 {cp.size}</span>
                    {cp.duration&&<span>⏱ {cp.duration}</span>}{cp.stipend&&<span>💰 {cp.stipend}</span>}
                  </div>
                  {cp.description && <div style={{ fontSize:13, color:T.muted, fontStyle:'italic', borderLeft:`3px solid ${T.rbLt}`, paddingLeft:10, marginBottom:8 }}>"{cp.description}"</div>}
                  {cp.requiredSkills?.length>0 && <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>{cp.requiredSkills.map(sk=><span key={sk} style={{fontSize:11,padding:'3px 8px',borderRadius:6,background:T.rbXs,color:T.rb,border:`1px solid ${T.rbLt}`}}>{sk}</span>)}</div>}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

function StudentApplications({ screenings, companies }) {
  if (!screenings.length) return (
    <div style={{ ...Sty.card, textAlign:'center', padding:60 }}>
      <div style={{ fontSize:40 }}>📋</div>
      <div style={{ color:T.muted, marginTop:8 }}>No applications yet. Check your matches to apply.</div>
    </div>
  );
  return (
    <div>
      <SectionHead title="My Applications" sub={`${screenings.length} active applications`} />
      {screenings.map(sc=>{
        const co = companies.find(c=>c.id===sc.companyId);
        return co ? (
          <div key={sc.id||sc.companyId} style={{ ...Sty.card, marginBottom:12, display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:14 }}>
            <div>
              <div style={{ fontWeight:600, color:T.ink }}>{co.name}</div>
              <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>{co.profile?.roleTitle} · Applied {new Date(sc.ts).toLocaleDateString()}</div>
            </div>
            <StatusBadge status={sc.status} />
          </div>
        ):null;
      })}
    </div>
  );
}

function StudentProfileForm({ user, onSave }) {
  const [d, setD] = useState({ university:'', program:'', batch:'', cgpa:'', workExpYears:'', background:'', phone:'', linkedin:'', domains:[], sector:'', location:'', duration:'', stipend:'', skills:[], size:'', ...(user.profile||{}) });
  const u = (k,v) => setD(p=>({...p,[k]:v}));
  const [saved, setSaved] = useState(false);
  async function save() { await onSave(d); setSaved(true); setTimeout(()=>setSaved(false),2000); }
  return (
    <div>
      <SectionHead title="My Profile" sub="Complete your profile to get better matches." action={<Btn onClick={save} style={{background:T.rb,borderColor:T.rb,color:'#fff'}}>{saved?'✓ Saved!':'Save Profile'}</Btn>} />
      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div style={Sty.card}>
          <div style={{ fontSize:12, fontWeight:700, color:T.rb, letterSpacing:'0.08em', marginBottom:14 }}>ACADEMIC BACKGROUND</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <Inp label="University / Business School" placeholder="e.g. IIM Bangalore" value={d.university} onChange={e=>u('university',e.target.value)} />
            <Inp label="MBA Program" placeholder="e.g. MBA, PGDM, PGP" value={d.program} onChange={e=>u('program',e.target.value)} />
            <Inp label="Batch Year" placeholder="e.g. 2024-26" value={d.batch} onChange={e=>u('batch',e.target.value)} />
            <Inp label="CGPA / Score" placeholder="e.g. 8.5 / 10" value={d.cgpa} onChange={e=>u('cgpa',e.target.value)} />
            <Inp label="Pre-MBA Work Experience (years)" placeholder="e.g. 3" value={d.workExpYears} onChange={e=>u('workExpYears',e.target.value)} />
            <Inp label="Pre-MBA Background / Sector" placeholder="e.g. Engineering, Finance, Healthcare" value={d.background} onChange={e=>u('background',e.target.value)} />
          </div>
        </div>
        <div style={Sty.card}>
          <div style={{ fontSize:12, fontWeight:700, color:T.rb, letterSpacing:'0.08em', marginBottom:14 }}>CAREER PREFERENCES</div>
          <div style={{ marginBottom:14 }}>
            <div style={Sty.label}>Target Domains (select all that apply)</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:7, marginTop:6 }}>{DOMAINS.map(dom=><button key={dom} onClick={()=>u('domains',toggle(d.domains,dom))} style={Sty.chip(d.domains.includes(dom))}>{dom}</button>)}</div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <Inp label="Preferred Sector" as="select" value={d.sector} onChange={e=>u('sector',e.target.value)}><option value=''>All sectors</option>{SECTORS.map(s=><option key={s}>{s}</option>)}</Inp>
            <Inp label="Preferred Location" as="select" value={d.location} onChange={e=>u('location',e.target.value)}><option value=''>Any location</option>{LOCS.map(l=><option key={l}>{l}</option>)}</Inp>
            <Inp label="Duration Preference" as="select" value={d.duration} onChange={e=>u('duration',e.target.value)}><option value=''>Any</option>{DURS.map(x=><option key={x}>{x}</option>)}</Inp>
            <Inp label="Stipend Expectation" as="select" value={d.stipend} onChange={e=>u('stipend',e.target.value)}><option value=''>No preference</option>{STIPENDS.map(x=><option key={x}>{x}</option>)}</Inp>
          </div>
        </div>
        <div style={Sty.card}>
          <div style={{ fontSize:12, fontWeight:700, color:T.rb, letterSpacing:'0.08em', marginBottom:14 }}>SKILLS & CONTACT</div>
          <div style={{ marginBottom:14 }}>
            <div style={Sty.label}>Skills (select all that apply)</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:7, marginTop:6 }}>{SKILLS.map(sk=><button key={sk} onClick={()=>u('skills',toggle(d.skills,sk))} style={Sty.chip(d.skills.includes(sk))}>{sk}</button>)}</div>
          </div>
          <div style={{ marginBottom:14 }}>
            <div style={Sty.label}>Preferred Company Size</div>
            <div style={{ display:'flex', gap:7, flexWrap:'wrap', marginTop:6 }}>{SIZES.map(sz=><button key={sz} onClick={()=>u('size',sz)} style={Sty.chip(d.size===sz)}>{sz}</button>)}</div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <Inp label="Phone" placeholder="+91 9999999999" value={d.phone} onChange={e=>u('phone',e.target.value)} />
            <Inp label="LinkedIn URL" placeholder="linkedin.com/in/yourprofile" value={d.linkedin} onChange={e=>u('linkedin',e.target.value)} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── COMPANY PORTAL ─────────────────────────────────────────────────────────
function CompanyPortal({ user, setUser, students, companies, setCompanies, screenings, setScreenings }) {
  const [tab, setTab] = useState('dashboard');
  const tabs = [
    {id:'dashboard',icon:'📊',label:'Dashboard'},
    {id:'post',icon:'📝',label:'Post Roles'},
    {id:'talent',icon:'👥',label:'Talent Pool'},
    {id:'pipeline',icon:'🔄',label:'Pipeline'},
    {id:'profile',icon:'🏢',label:'Company Profile'},
  ];
  const cp = user.profile||{};
  const myScreenings = screenings.filter(s=>s.companyId===user.id);
  const rankedStudents = students.filter(s=>s.profile).map(s=>({...s,score:matchScore(s.profile,cp)})).sort((a,b)=>b.score-a.score);

  async function saveProfile(profile) {
    const updated = {...user, profile};
    setUser(updated);
    const nc = companies.map(c=>c.id===user.id?updated:c);
    setCompanies(nc); await DB.set('sol_companies', nc);
  }

  async function updateScreen(studentId, status) {
    const existing = screenings.find(s=>s.studentId===studentId&&s.companyId===user.id);
    let updated;
    if (existing) { updated = screenings.map(s=>s.studentId===studentId&&s.companyId===user.id?{...s,status,ts:Date.now()}:s); }
    else { updated = [...screenings, {id:uid(), studentId, companyId:user.id, status, ts:Date.now()}]; }
    setScreenings(updated); await DB.set('sol_screenings', updated);
  }

  const getStatus = sid => myScreenings.find(s=>s.studentId===sid)?.status||'new';
  const counts = {};
  SCREEN_STAGES.forEach(st=>{ counts[st]=myScreenings.filter(s=>s.status===st).length; });

  return (
    <div style={{ minHeight:'100vh', background:T.bg }}>
      <div style={{ maxWidth:1000, margin:'0 auto', padding:'24px 20px' }}>
        <Tabs tabs={tabs.map(t=>({...t,badge:t.id==='pipeline'?myScreenings.length||undefined:undefined}))} active={tab} onChange={setTab} />
        {tab==='dashboard' && (
          <div>
            <div style={{ padding:22, background:`linear-gradient(135deg, ${T.rbDk}, ${T.rb})`, borderRadius:14, color:'#fff', marginBottom:22 }}>
              <div style={{ fontSize:11, letterSpacing:'0.1em', fontWeight:700, color:'rgba(255,255,255,0.7)' }}>COMPANY PORTAL</div>
              <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, marginTop:4 }}>{user.name}</div>
              <div style={{ fontSize:13, opacity:0.8, marginTop:2 }}>{cp.sector} · {cp.location}</div>
              {user.approved===false && <div style={{ marginTop:12, padding:'8px 13px', background:'rgba(255,255,255,0.15)', borderRadius:8, fontSize:13 }}>⏳ Awaiting admin approval before your roles go live.</div>}
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:22 }}>
              <StatCard n={rankedStudents.length} label="Students available" />
              <StatCard n={rankedStudents.filter(s=>s.score>=70).length} label="Strong matches" color={T.success} />
              <StatCard n={counts.shortlisted||0} label="Shortlisted" color={T.rb} />
              <StatCard n={counts.offered||0} label="Offers made" color={T.purple} />
            </div>
            <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
              {SCREEN_STAGES.slice(0,5).map(st=>(
                <div key={st} style={{ flex:1, minWidth:90, ...Sty.card, textAlign:'center', padding:'14px 10px' }}>
                  <div style={{ fontSize:22, fontWeight:800, color:SCREEN_COLORS[st] }}>{counts[st]||0}</div>
                  <div style={{ fontSize:11, color:T.muted, marginTop:2, textTransform:'capitalize' }}>{st}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {tab==='post' && <CompanyRolePost user={user} onSave={saveProfile} />}
        {tab==='talent' && <CompanyTalentPool students={rankedStudents} getStatus={getStatus} updateScreen={updateScreen} cp={cp} />}
        {tab==='pipeline' && <CompanyPipeline screenings={myScreenings} students={students} getStatus={getStatus} updateScreen={updateScreen} />}
        {tab==='profile' && <CompanyProfileForm user={user} onSave={saveProfile} />}
      </div>
    </div>
  );
}

function CompanyRolePost({ user, onSave }) {
  const cp = user.profile||{};
  const [d, setD] = useState({ roleTitle:cp.roleTitle||'', domain:cp.domain||DOMAINS[0], location:cp.location||LOCS[0], sector:cp.sector||SECTORS[0], size:cp.size||SIZES[0], stipend:cp.stipend||STIPENDS[0], duration:cp.duration||DURS[0], requiredSkills:cp.requiredSkills||[], description:cp.description||'', openings:cp.openings||'1', conversion:cp.conversion||false });
  const u = (k,v) => setD(p=>({...p,[k]:v}));
  const [saved, setSaved] = useState(false);
  async function save() { await onSave({...cp,...d}); setSaved(true); setTimeout(()=>setSaved(false),2000); }
  return (
    <div>
      <SectionHead title="Post Internship Role" sub="Define the role you're hiring for." action={<Btn onClick={save} style={{background:T.rbDk,borderColor:T.rbDk,color:'#fff'}}>{saved?'✓ Posted!':'Post Role'}</Btn>} />
      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div style={Sty.card}>
          <div style={{ fontSize:12, fontWeight:700, color:T.rbDk, letterSpacing:'0.08em', marginBottom:14 }}>ROLE DETAILS</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <Inp label="Role Title *" placeholder="e.g. Strategy Intern" value={d.roleTitle} onChange={e=>u('roleTitle',e.target.value)} />
            <Inp label="Domain *" as="select" value={d.domain} onChange={e=>u('domain',e.target.value)}>{DOMAINS.map(x=><option key={x}>{x}</option>)}</Inp>
            <Inp label="Industry Sector" as="select" value={d.sector} onChange={e=>u('sector',e.target.value)}>{SECTORS.map(x=><option key={x}>{x}</option>)}</Inp>
            <Inp label="Location" as="select" value={d.location} onChange={e=>u('location',e.target.value)}>{LOCS.map(x=><option key={x}>{x}</option>)}</Inp>
            <Inp label="Stipend" as="select" value={d.stipend} onChange={e=>u('stipend',e.target.value)}>{STIPENDS.map(x=><option key={x}>{x}</option>)}</Inp>
            <Inp label="Duration" as="select" value={d.duration} onChange={e=>u('duration',e.target.value)}>{DURS.map(x=><option key={x}>{x}</option>)}</Inp>
            <Inp label="Number of Openings" type="number" min="1" value={d.openings} onChange={e=>u('openings',e.target.value)} />
            <Inp label="Company Size" as="select" value={d.size} onChange={e=>u('size',e.target.value)}>{SIZES.map(x=><option key={x}>{x}</option>)}</Inp>
          </div>
          <div style={{ marginTop:14 }}>
            <div style={Sty.label}>Required Skills</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:7, marginTop:6 }}>{SKILLS.map(sk=><button key={sk} onClick={()=>u('requiredSkills',toggle(d.requiredSkills,sk))} style={Sty.chip(d.requiredSkills.includes(sk),T.rbDk)}>{sk}</button>)}</div>
          </div>
          <div style={{ marginTop:14 }}><Inp label="Role Description / Project Scope" as="textarea" placeholder="Describe responsibilities, deliverables, and what the intern can expect to learn..." value={d.description} onChange={e=>u('description',e.target.value)} /></div>
          <label style={{ display:'flex', alignItems:'center', gap:8, marginTop:12, cursor:'pointer' }}>
            <input type="checkbox" checked={d.conversion} onChange={e=>u('conversion',e.target.checked)} style={{ accentColor:T.rb, width:16, height:16 }} />
            <span style={{ fontSize:13, color:T.soft }}>Full-time conversion possible after internship</span>
          </label>
        </div>
      </div>
    </div>
  );
}

function CompanyTalentPool({ students, getStatus, updateScreen, cp }) {
  const [filter, setFilter] = useState('all');
  const filtered = filter==='all' ? students : students.filter(s=>getStatus(s.id)===filter);
  return (
    <div>
      <SectionHead title="Talent Pool" sub={`${students.length} MBA students · ranked by match score`} />
      <div style={{ display:'flex', gap:7, marginBottom:16, flexWrap:'wrap' }}>
        {['all',...SCREEN_STAGES].map(f=><button key={f} onClick={()=>setFilter(f)} style={Sty.chip(filter===f,SCREEN_COLORS[f]||T.rb)}>{f==='all'?'All':f.charAt(0).toUpperCase()+f.slice(1)}</button>)}
      </div>
      {filtered.length===0 ? <div style={{...Sty.card,textAlign:'center',padding:50}}><div style={{fontSize:36}}>🎓</div><div style={{color:T.muted,marginTop:8}}>No students in this category.</div></div> : (
        filtered.map(st=>{
          const sp=st.profile; const status=getStatus(st.id);
          return (
            <div key={st.id} style={{ ...Sty.card, marginBottom:12, borderLeft:`3px solid ${SCREEN_COLORS[status]||T.border}` }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', gap:10, alignItems:'center', marginBottom:5, flexWrap:'wrap' }}>
                    <Avatar name={st.name} size={34} />
                    <div>
                      <div style={{ fontWeight:700, color:T.ink }}>{st.name}</div>
                      <div style={{ fontSize:12, color:T.muted }}>{sp.program} · {sp.university}</div>
                    </div>
                    <ScoreBadge score={st.score} />
                    <StatusBadge status={status} />
                  </div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:12, fontSize:12, color:T.muted, marginBottom:8, marginLeft:44 }}>
                    {sp.workExpYears&&<span>💼 {sp.workExpYears}y exp</span>}{sp.location&&<span>📍 {sp.location}</span>}{sp.cgpa&&<span>🎓 {sp.cgpa}</span>}{sp.duration&&<span>⏱ {sp.duration}</span>}
                  </div>
                  {sp.domains?.length>0&&<div style={{ display:'flex', gap:6, flexWrap:'wrap', marginLeft:44 }}>{sp.domains.slice(0,3).map(d=><span key={d} style={Sty.tag(T.rb)}>{d}</span>)}</div>}
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:7, minWidth:130 }}>
                  {[['shortlisted','⭐ Shortlist',T.rb],['interview','📅 Interview',T.purple],['offered','✓ Offer',T.success],['rejected','✕ Reject',T.danger]].map(([s,l,c])=>(
                    <button key={s} onClick={()=>updateScreen(st.id,s)} style={{ padding:'7px 12px', borderRadius:7, border:`1px solid ${status===s?c:c+'25'}`, cursor:'pointer', fontSize:12, fontWeight:600, fontFamily:'inherit', background:status===s?`${c}14`:'transparent', color:status===s?c:T.muted, transition:'all 0.15s' }}>{l}</button>
                  ))}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

function CompanyPipeline({ screenings, students, getStatus, updateScreen }) {
  const stages = ['shortlisted','interview','offered','rejected'];
  return (
    <div>
      <SectionHead title="Screening Pipeline" sub="Manage your candidate pipeline stage by stage." />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {stages.map(stage=>{
          const inStage = screenings.filter(s=>s.status===stage);
          const c = SCREEN_COLORS[stage];
          return (
            <div key={stage}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                <span style={{ fontSize:12, fontWeight:700, color:c, textTransform:'capitalize' }}>{stage}</span>
                <span style={{ fontSize:11, fontWeight:700, background:`${c}14`, color:c, borderRadius:99, padding:'2px 8px' }}>{inStage.length}</span>
              </div>
              <div>
                {inStage.map(sc=>{
                  const st=students.find(s=>s.id===sc.studentId);
                  return st ? (
                    <div key={sc.id} style={{ background:T.white, border:`1px solid ${T.border}`, borderRadius:10, padding:12, marginBottom:8, borderTop:`3px solid ${c}` }}>
                      <div style={{ fontWeight:600, color:T.ink, fontSize:13 }}>{st.name}</div>
                      <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>{st.profile?.university||'—'}</div>
                      <div style={{ fontSize:11, color:T.muted, marginTop:4 }}>{new Date(sc.ts).toLocaleDateString()}</div>
                    </div>
                  ):null;
                })}
                {inStage.length===0 && <div style={{ padding:20, textAlign:'center', color:T.muted, fontSize:12, background:T.bg, borderRadius:8, border:`1px dashed ${T.border}` }}>No candidates</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CompanyProfileForm({ user, onSave }) {
  const [d, setD] = useState({ companyName:user.name, sector:'', hq:'', size:'', contactPerson:'', website:'', linkedin:'', overview:'', ...(user.profile||{}) });
  const [saved, setSaved] = useState(false);
  const u = (k,v) => setD(p=>({...p,[k]:v}));
  async function save() { await onSave(d); setSaved(true); setTimeout(()=>setSaved(false),2000); }
  return (
    <div>
      <SectionHead title="Company Profile" action={<Btn onClick={save} style={{background:T.rbDk,borderColor:T.rbDk,color:'#fff'}}>{saved?'✓ Saved!':'Save'}</Btn>} />
      <div style={Sty.card}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
          <Inp label="Industry Sector" as="select" value={d.sector} onChange={e=>u('sector',e.target.value)}><option value=''>Select sector</option>{SECTORS.map(s=><option key={s}>{s}</option>)}</Inp>
          <Inp label="Company Size" as="select" value={d.size} onChange={e=>u('size',e.target.value)}><option value=''>Select size</option>{SIZES.map(s=><option key={s}>{s}</option>)}</Inp>
          <Inp label="Headquarters" placeholder="Chennai, India" value={d.hq} onChange={e=>u('hq',e.target.value)} />
          <Inp label="Contact Person" placeholder="HR / Talent lead" value={d.contactPerson} onChange={e=>u('contactPerson',e.target.value)} />
          <Inp label="Website" placeholder="https://company.com" value={d.website} onChange={e=>u('website',e.target.value)} />
          <Inp label="LinkedIn" placeholder="linkedin.com/company/..." value={d.linkedin} onChange={e=>u('linkedin',e.target.value)} />
        </div>
        <div style={{ marginTop:14 }}><Inp label="Company Overview" as="textarea" placeholder="What does your company do? Culture, internship experience..." value={d.overview} onChange={e=>u('overview',e.target.value)} /></div>
      </div>
    </div>
  );
}

// ── INSTITUTE PORTAL ───────────────────────────────────────────────────────
function InstitutePortal({ user, students, companies, screenings }) {
  const [tab, setTab] = useState('dashboard');
  const tabs = [{id:'dashboard',icon:'📊',label:'Dashboard'},{id:'students',icon:'🎓',label:'My Students'},{id:'companies',icon:'🏢',label:'Company Partners'},{id:'analytics',icon:'📈',label:'Analytics'}];
  const myStudents = students.filter(s=>s.profile?.institute?.toLowerCase()===user.name.toLowerCase()||s.instituteId===user.id);
  const placed = myStudents.filter(s=>screenings.some(sc=>sc.studentId===s.id&&sc.status==='offered'));
  const placementRate = myStudents.length ? Math.round((placed.length/myStudents.length)*100) : 0;
  const activeCompanies = [...new Set(screenings.filter(sc=>myStudents.some(s=>s.id===sc.studentId)).map(sc=>sc.companyId))];

  return (
    <div style={{ minHeight:'100vh', background:T.bg }}>
      <div style={{ maxWidth:1000, margin:'0 auto', padding:'24px 20px' }}>
        <Tabs tabs={tabs} active={tab} onChange={setTab} accent={T.sky} />
        {tab==='dashboard' && (
          <div>
            <div style={{ padding:22, background:`linear-gradient(135deg, ${T.sky}, ${T.rbMd})`, borderRadius:14, color:'#fff', marginBottom:22 }}>
              <div style={{ fontSize:11, letterSpacing:'0.1em', fontWeight:700, opacity:0.7 }}>INSTITUTE PORTAL</div>
              <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, marginTop:4 }}>{user.name}</div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:22 }}>
              <StatCard n={myStudents.length} label="Students registered" color={T.sky} />
              <StatCard n={placed.length} label="Students placed" color={T.success} />
              <StatCard n={`${placementRate}%`} label="Placement rate" color={T.rb} />
              <StatCard n={activeCompanies.length} label="Company partners" color={T.purple} />
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <div style={Sty.card}>
                <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:12 }}>Placement Pipeline</div>
                {SCREEN_STAGES.map(st=>{
                  const cnt = screenings.filter(sc=>myStudents.some(s=>s.id===sc.studentId)&&sc.status===st).length;
                  return cnt>0 ? (
                    <div key={st} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                      <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                        <div style={{ width:8, height:8, borderRadius:'50%', background:SCREEN_COLORS[st] }} />
                        <span style={{ fontSize:13, color:T.soft, textTransform:'capitalize' }}>{st}</span>
                      </div>
                      <span style={{ fontSize:13, fontWeight:700, color:SCREEN_COLORS[st] }}>{cnt}</span>
                    </div>
                  ):null;
                })}
              </div>
              <div style={Sty.card}>
                <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:12 }}>Domain Distribution</div>
                {DOMAINS.slice(0,6).map(dom=>{
                  const cnt = myStudents.filter(s=>s.profile?.domains?.includes(dom)).length;
                  return cnt>0 ? (
                    <div key={dom} style={{ marginBottom:8 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:3 }}>
                        <span style={{ color:T.soft }}>{dom}</span><span style={{ color:T.sky, fontWeight:700 }}>{cnt}</span>
                      </div>
                      <div style={{ height:4, background:T.border, borderRadius:2 }}><div style={{ width:`${(cnt/Math.max(myStudents.length,1))*100}%`, height:'100%', background:T.sky, borderRadius:2 }} /></div>
                    </div>
                  ):null;
                })}
              </div>
            </div>
          </div>
        )}
        {tab==='students' && (
          <div>
            <SectionHead title="My Students" sub={`${myStudents.length} registered students from ${user.name}`} />
            {myStudents.length===0 ? <div style={{...Sty.card,textAlign:'center',padding:50}}><div style={{fontSize:36}}>🎓</div><div style={{color:T.muted,marginTop:8}}>No students from your institute registered yet.</div></div> : (
              <div style={{ overflowX:'auto', borderRadius:12, border:`1px solid ${T.border}` }}>
                <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:600 }}>
                  <thead><tr style={{ background:T.bg }}>{['Student','Program','Domains','ATS Score','Applications','Status'].map(h=><th key={h} style={{ padding:'10px 14px', textAlign:'left', fontSize:11, fontWeight:700, color:T.muted, letterSpacing:'0.06em', textTransform:'uppercase', borderBottom:`1px solid ${T.border}` }}>{h}</th>)}</tr></thead>
                  <tbody>
                    {myStudents.map(st=>{
                      const sc = screenings.filter(s=>s.studentId===st.id);
                      const bestStatus = sc.find(s=>s.status==='offered')||sc.find(s=>s.status==='interview')||sc.find(s=>s.status==='shortlisted');
                      return (
                        <tr key={st.id} style={{ borderBottom:`1px solid ${T.border}` }}>
                          <td style={{ padding:'12px 14px' }}><div style={{ display:'flex', gap:8, alignItems:'center' }}><Avatar name={st.name} size={30} /><div><div style={{ fontWeight:600 }}>{st.name}</div><div style={{ fontSize:11, color:T.muted }}>{st.email}</div></div></div></td>
                          <td style={{ padding:'12px 14px', color:T.soft }}>{st.profile?.program||'—'}</td>
                          <td style={{ padding:'12px 14px' }}>{st.profile?.domains?.slice(0,1).map(d=><span key={d} style={Sty.tag(T.sky)}>{d}</span>)}</td>
                          <td style={{ padding:'12px 14px', fontWeight:700, color:T.rb }}>{st.ats?.result?.atsScore||'—'}</td>
                          <td style={{ padding:'12px 14px', color:T.soft }}>{sc.length}</td>
                          <td style={{ padding:'12px 14px' }}>{bestStatus?<StatusBadge status={bestStatus.status} />:<span style={{ color:T.muted, fontSize:12 }}>Active</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        {tab==='companies' && (
          <div>
            <SectionHead title="Company Partners" sub="Companies actively hiring your students." />
            {activeCompanies.length===0 ? <div style={{...Sty.card,textAlign:'center',padding:50}}><div style={{color:T.muted}}>No active company partnerships yet.</div></div> : (
              activeCompanies.map(cid=>{
                const co=companies.find(c=>c.id===cid);
                const hired=screenings.filter(sc=>sc.companyId===cid&&myStudents.some(s=>s.id===sc.studentId));
                return co ? (
                  <div key={cid} style={{ ...Sty.card, marginBottom:12, display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
                    <div><div style={{ fontWeight:600, color:T.ink }}>{co.name}</div><div style={{ fontSize:12, color:T.muted }}>{co.profile?.sector} · {co.profile?.location}</div></div>
                    <div style={{ display:'flex', gap:10 }}>
                      <span style={Sty.tag(T.rb)}>{hired.length} candidate{hired.length!==1?'s':''}</span>
                      {hired.some(s=>s.status==='offered')&&<span style={Sty.tag(T.success)}>✓ Offer made</span>}
                    </div>
                  </div>
                ):null;
              })
            )}
          </div>
        )}
        {tab==='analytics' && (
          <div>
            <SectionHead title="Placement Analytics" sub="Batch-level insights for your institute." />
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <div style={Sty.card}>
                <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:16 }}>Placement Funnel</div>
                {[{l:'Registered',n:myStudents.length,c:T.muted},{l:'Applied',n:myStudents.filter(s=>screenings.some(sc=>sc.studentId===s.id)).length,c:T.rbMd},{l:'Shortlisted',n:screenings.filter(sc=>myStudents.some(s=>s.id===sc.studentId)&&sc.status==='shortlisted').length,c:T.rb},{l:'Interviewed',n:screenings.filter(sc=>myStudents.some(s=>s.id===sc.studentId)&&sc.status==='interview').length,c:T.purple},{l:'Placed',n:placed.length,c:T.success}].map(({l,n,c})=>(
                  <div key={l} style={{ marginBottom:12 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:4 }}><span style={{ color:T.soft }}>{l}</span><span style={{ fontWeight:700, color:c }}>{n}</span></div>
                    <div style={{ height:6, background:T.border, borderRadius:3 }}><div style={{ width:`${myStudents.length?Math.round((n/myStudents.length)*100):0}%`, height:'100%', background:c, borderRadius:3 }} /></div>
                  </div>
                ))}
              </div>
              <div style={Sty.card}>
                <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:16 }}>Key Metrics</div>
                {[{l:'Placement Rate',v:`${placementRate}%`},{l:'Avg ATS Score',v:myStudents.filter(s=>s.ats?.result).length?Math.round(myStudents.filter(s=>s.ats?.result).reduce((a,s)=>a+s.ats.result.atsScore,0)/myStudents.filter(s=>s.ats?.result).length)+'%':'N/A'},{l:'Most Sought Domain',v:(() => { const dc={}; myStudents.forEach(s=>(s.profile?.domains||[]).forEach(d=>{dc[d]=(dc[d]||0)+1;})); return Object.keys(dc).sort((a,b)=>dc[b]-dc[a])[0]||'N/A'; })()},{l:'Partner Companies',v:activeCompanies.length}].map(({l,v})=>(
                  <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'12px 0', borderBottom:`1px solid ${T.border}` }}>
                    <span style={{ fontSize:13, color:T.muted }}>{l}</span>
                    <span style={{ fontSize:15, fontWeight:700, color:T.rb }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── ADMIN PORTAL ───────────────────────────────────────────────────────────
function AdminPortal({ students, companies, institutes, screenings, setCompanies, setInstitutes, setStudents }) {
  const [tab, setTab] = useState('overview');
  const tabs = [{id:'overview',icon:'🌐',label:'Overview'},{id:'students',icon:'🎓',label:'Students'},{id:'companies',icon:'🏢',label:'Companies'},{id:'institutes',icon:'🏛️',label:'Institutes'},{id:'matches',icon:'🎯',label:'Matches'}];

  const pendingCompanies = companies.filter(c=>c.approved===false);
  const pendingInstitutes = institutes.filter(i=>i.approved===false);
  const totalScreenings = screenings.length;
  const placed = screenings.filter(s=>s.status==='offered').length;

  async function approveCompany(id) {
    const nc = companies.map(c=>c.id===id?{...c,approved:true}:c);
    setCompanies(nc); await DB.set('sol_companies', nc);
  }
  async function approveInstitute(id) {
    const ni = institutes.map(i=>i.id===id?{...i,approved:true}:i);
    setInstitutes(ni); await DB.set('sol_institutes', ni);
  }
  async function removeStudent(id) {
    const ns = students.filter(s=>s.id!==id);
    setStudents(ns); await DB.set('sol_students', ns);
  }

  return (
    <div style={{ minHeight:'100vh', background:T.bg }}>
      <div style={{ maxWidth:1100, margin:'0 auto', padding:'24px 20px' }}>
        <Tabs tabs={tabs.map(t=>({...t,badge:t.id==='companies'?pendingCompanies.length||undefined:t.id==='institutes'?pendingInstitutes.length||undefined:undefined}))} active={tab} onChange={setTab} accent={T.purple} />
        {tab==='overview' && (
          <div>
            <div style={{ padding:22, background:`linear-gradient(135deg, ${T.rbDk}, ${T.purple})`, borderRadius:14, color:'#fff', marginBottom:22 }}>
              <div style={{ fontSize:11, letterSpacing:'0.1em', fontWeight:700, opacity:0.7 }}>SOLVEXORS ADMIN</div>
              <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, marginTop:4 }}>Platform Overview</div>
              <div style={{ fontSize:13, opacity:0.8, marginTop:2 }}>Full visibility across all portals and users.</div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:22 }}>
              <StatCard n={students.length} label="Total students" color={T.rb} />
              <StatCard n={companies.length} label="Companies" color={T.rbDk} />
              <StatCard n={institutes.length} label="Institutes" color={T.sky} />
              <StatCard n={placed} label="Offers made" color={T.success} />
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <div style={Sty.card}>
                <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:12 }}>Approval Queue {(pendingCompanies.length+pendingInstitutes.length>0)?<span style={{ background:T.danger, color:'#fff', borderRadius:99, fontSize:11, padding:'2px 7px', marginLeft:6 }}>{pendingCompanies.length+pendingInstitutes.length}</span>:null}</div>
                {pendingCompanies.map(c=>(
                  <div key={c.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:`1px solid ${T.border}` }}>
                    <div><div style={{ fontSize:13, fontWeight:600 }}>{c.name}</div><div style={{ fontSize:11, color:T.muted }}>Company · {new Date(c.joinedAt).toLocaleDateString()}</div></div>
                    <Btn onClick={()=>approveCompany(c.id)} style={{ background:T.success, borderColor:T.success, color:'#fff', padding:'6px 12px', fontSize:12 }}>Approve</Btn>
                  </div>
                ))}
                {pendingInstitutes.map(i=>(
                  <div key={i.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:`1px solid ${T.border}` }}>
                    <div><div style={{ fontSize:13, fontWeight:600 }}>{i.name}</div><div style={{ fontSize:11, color:T.muted }}>Institute · {new Date(i.joinedAt).toLocaleDateString()}</div></div>
                    <Btn onClick={()=>approveInstitute(i.id)} style={{ background:T.success, borderColor:T.success, color:'#fff', padding:'6px 12px', fontSize:12 }}>Approve</Btn>
                  </div>
                ))}
                {pendingCompanies.length+pendingInstitutes.length===0 && <div style={{ color:T.muted, fontSize:13, padding:'12px 0' }}>✓ All approvals up to date</div>}
              </div>
              <div style={Sty.card}>
                <div style={{ fontSize:13, fontWeight:700, color:T.ink, marginBottom:12 }}>Platform Activity</div>
                {[{l:'Screenings total',v:totalScreenings,c:T.rb},{l:'Offers made',v:placed,c:T.success},{l:'Interviews active',v:screenings.filter(s=>s.status==='interview').length,c:T.purple},{l:'Pending review',v:screenings.filter(s=>s.status==='reviewing').length,c:T.warning},{l:'Avg ATS score',v:students.filter(s=>s.ats?.result).length?Math.round(students.filter(s=>s.ats?.result).reduce((a,s)=>a+s.ats.result.atsScore,0)/students.filter(s=>s.ats?.result).length)+'%':'N/A',c:T.rbMd}].map(({l,v,c})=>(
                  <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:`1px solid ${T.border}` }}>
                    <span style={{ fontSize:13, color:T.muted }}>{l}</span><span style={{ fontSize:15, fontWeight:700, color:c }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {tab==='students' && (
          <div>
            <SectionHead title="All Students" sub={`${students.length} registered across all institutes`} />
            <div style={{ overflowX:'auto', borderRadius:12, border:`1px solid ${T.border}` }}>
              <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:700 }}>
                <thead><tr style={{ background:T.bg }}>{['Student','Institute','Program','ATS Score','Status','Action'].map(h=><th key={h} style={{ padding:'10px 14px', textAlign:'left', fontSize:11, fontWeight:700, color:T.muted, letterSpacing:'0.06em', textTransform:'uppercase', borderBottom:`1px solid ${T.border}` }}>{h}</th>)}</tr></thead>
                <tbody>
                  {students.map(st=>(
                    <tr key={st.id} style={{ borderBottom:`1px solid ${T.border}` }}>
                      <td style={{ padding:'12px 14px' }}><div style={{ display:'flex', gap:8, alignItems:'center' }}><Avatar name={st.name} size={28} /><span style={{ fontWeight:600 }}>{st.name}</span></div></td>
                      <td style={{ padding:'12px 14px', color:T.soft }}>{st.profile?.university||'—'}</td>
                      <td style={{ padding:'12px 14px', color:T.soft }}>{st.profile?.program||'—'}</td>
                      <td style={{ padding:'12px 14px', fontWeight:700, color:st.ats?.result?.atsScore>=70?T.success:T.muted }}>{st.ats?.result?.atsScore||'—'}</td>
                      <td style={{ padding:'12px 14px' }}>{screenings.some(s=>s.studentId===st.id&&s.status==='offered')?<Badge text="Placed" color={T.success} />:<Badge text="Active" color={T.rbMd} />}</td>
                      <td style={{ padding:'12px 14px' }}><button onClick={()=>removeStudent(st.id)} style={{ fontSize:11, color:T.danger, border:`1px solid ${T.danger}30`, borderRadius:6, padding:'4px 9px', cursor:'pointer', background:T.dangerLt, fontFamily:'inherit' }}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {tab==='companies' && (
          <div>
            <SectionHead title="All Companies" sub={`${companies.length} registered · ${pendingCompanies.length} pending approval`} />
            {companies.map(co=>(
              <div key={co.id} style={{ ...Sty.card, marginBottom:12, display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
                <div>
                  <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:4 }}>
                    <span style={{ fontWeight:700, color:T.ink }}>{co.name}</span>
                    {co.approved===false ? <Badge text="Pending" color={T.warning} /> : <Badge text="Active" color={T.success} />}
                  </div>
                  <div style={{ fontSize:12, color:T.muted }}>{co.profile?.sector||'Sector not set'} · {co.email} · Joined {new Date(co.joinedAt).toLocaleDateString()}</div>
                </div>
                {co.approved===false && <Btn onClick={()=>approveCompany(co.id)} style={{ background:T.success, borderColor:T.success, color:'#fff', padding:'7px 14px' }}>✓ Approve</Btn>}
              </div>
            ))}
          </div>
        )}
        {tab==='institutes' && (
          <div>
            <SectionHead title="All Institutes" sub={`${institutes.length} registered · ${pendingInstitutes.length} pending`} />
            {institutes.map(ins=>(
              <div key={ins.id} style={{ ...Sty.card, marginBottom:12, display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
                <div>
                  <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:4 }}>
                    <span style={{ fontWeight:700, color:T.ink }}>{ins.name}</span>
                    {ins.approved===false ? <Badge text="Pending" color={T.warning} /> : <Badge text="Active" color={T.success} />}
                  </div>
                  <div style={{ fontSize:12, color:T.muted }}>{ins.email} · {students.filter(s=>s.profile?.university?.toLowerCase()===ins.name.toLowerCase()).length} students</div>
                </div>
                {ins.approved===false && <Btn onClick={()=>approveInstitute(ins.id)} style={{ background:T.success, borderColor:T.success, color:'#fff', padding:'7px 14px' }}>✓ Approve</Btn>}
              </div>
            ))}
          </div>
        )}
        {tab==='matches' && (
          <div>
            <SectionHead title="Global Match View" sub="All student–company pairings across the platform." />
            {students.filter(s=>s.profile).slice(0,20).map(st=>
              companies.filter(c=>c.profile&&c.approved!==false).map(co=>{
                const score=matchScore(st.profile,co.profile);
                return score>=60 ? (
                  <div key={`${st.id}-${co.id}`} style={{ ...Sty.card, display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10, flexWrap:'wrap', gap:10 }}>
                    <div>
                      <div style={{ fontWeight:600, color:T.ink }}>{st.name} → {co.name}</div>
                      <div style={{ fontSize:12, color:T.muted }}>{co.profile?.roleTitle||'Internship'} · {co.profile?.domain}</div>
                    </div>
                    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                      <ScoreBadge score={score} />
                      {screenings.find(s=>s.studentId===st.id&&s.companyId===co.id) && <StatusBadge status={screenings.find(s=>s.studentId===st.id&&s.companyId===co.id).status} />}
                    </div>
                  </div>
                ):null;
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── ROOT APP ───────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState('landing');
  const [role, setRole] = useState(null);
  const [user, setUser] = useState(null);
  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [institutes, setInstitutes] = useState([]);
  const [screenings, setScreenings] = useState([]);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setStudents(await DB.get('sol_students')||[]);
      setCompanies(await DB.get('sol_companies')||[]);
      setInstitutes(await DB.get('sol_institutes')||[]);
      setScreenings(await DB.get('sol_screenings')||[]);
      setLoading(false);
    })();
  }, []);

  function login(u) { setUser(u); setView('portal'); }
  function logout() { setUser(null); setRole(null); setView('landing'); }

  const topbarTabs = {
    student: [{id:'dashboard',icon:'🏠',label:'Dashboard'},{id:'ats',icon:'📄',label:'Resume ATS'},{id:'matches',icon:'🎯',label:'Matches'},{id:'applications',icon:'📋',label:'Applications'},{id:'profile',icon:'👤',label:'Profile'}],
    company: [{id:'dashboard',icon:'📊',label:'Dashboard'},{id:'post',icon:'📝',label:'Post Roles'},{id:'talent',icon:'👥',label:'Talent Pool'},{id:'pipeline',icon:'🔄',label:'Pipeline'},{id:'profile',icon:'🏢',label:'Profile'}],
    institute: [{id:'dashboard',icon:'📊',label:'Dashboard'},{id:'students',icon:'🎓',label:'Students'},{id:'companies',icon:'🏢',label:'Companies'},{id:'analytics',icon:'📈',label:'Analytics'}],
    admin: [{id:'overview',icon:'🌐',label:'Overview'},{id:'students',icon:'🎓',label:'Students'},{id:'companies',icon:'🏢',label:'Companies'},{id:'institutes',icon:'🏛️',label:'Institutes'},{id:'matches',icon:'🎯',label:'Matches'}],
  };

  const [activeTab, setActiveTab] = useState('dashboard');

  if (loading) return <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:T.bg }}><div style={{ color:T.muted }}>Loading Solvexors…</div></div>;

  return (
    <div>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600&family=DM+Serif+Display:ital@0;1&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        body { font-family:'DM Sans',sans-serif; background:${T.bg}; color:${T.ink}; font-size:15px; line-height:1.6; }
        input,select,button,textarea { font-family:'DM Sans',sans-serif; }
        input::placeholder,textarea::placeholder { color:${T.muted}; }
        select option { background:${T.white}; }
        button:active { transform:scale(0.97); }
        ::-webkit-scrollbar { width:4px; height:4px; }
        ::-webkit-scrollbar-track { background:${T.bg}; }
        ::-webkit-scrollbar-thumb { background:${T.rbLt}; border-radius:2px; }
      `}</style>
      {toast && <Toast {...toast} onClose={()=>setToast(null)} />}
      {view==='landing' && <Landing onSelect={r=>{setRole(r);setView('auth');}} />}
      {view==='auth' && <Auth role={role} onBack={()=>setView('landing')} onLogin={login} students={students} companies={companies} institutes={institutes} setStudents={setStudents} setCompanies={setCompanies} setInstitutes={setInstitutes} />}
      {view==='portal' && user && (
        <>
          <Topbar user={user} tabs={topbarTabs[user.role]||[]} activeTab={activeTab} onTab={setActiveTab} onLogout={logout} />
          {user.role==='student' && <StudentPortal user={user} setUser={setUser} companies={companies} screenings={screenings} setScreenings={setScreenings} students={students} setStudents={setStudents} />}
          {user.role==='company' && <CompanyPortal user={user} setUser={setUser} students={students} companies={companies} setCompanies={setCompanies} screenings={screenings} setScreenings={setScreenings} />}
          {user.role==='institute' && <InstitutePortal user={user} students={students} companies={companies} screenings={screenings} />}
          {user.role==='admin' && <AdminPortal students={students} companies={companies} institutes={institutes} screenings={screenings} setCompanies={setCompanies} setInstitutes={setInstitutes} setStudents={setStudents} />}
        </>
      )}
    </div>
  );
}
