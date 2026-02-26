/* CONSTANTS  */
const EXISTING_TITLES = [
  'Morning Herald',
  'Sunrise Chronicle',
  'Daily India Samachar',
  'Namaskar Bharat',
  'Hindu Express',
  'Indian Express',
  'Pratidin Sandhya',
  'City Crime Watch',
  'Weekly Dawn Dispatch',
];

const DISALLOWED_WORDS = ['police', 'crime', 'corruption', 'cbi', 'cid', 'army'];
const DISALLOWED_PREFIXES = ['The', 'India', 'Samachar', 'News'];
const PERIODICITY_WORDS = ['daily', 'weekly', 'monthly', 'yearly'];

/* HELPERS */
const normalize = (v) =>
  v.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

const tokenize = (v) => normalize(v).split(' ').filter(Boolean);

const jaccard = (a, b) => {
  const A = new Set(tokenize(a));
  const B = new Set(tokenize(b));
  const inter = [...A].filter((w) => B.has(w)).length;
  const union = new Set([...A, ...B]).size || 1;
  return (inter / union) * 100;
};

const soundexCode = (word) => {
  if (!word) return '';
  const map = { b:1,f:1,p:1,v:1, c:2,g:2,j:2,k:2,q:2,s:2,x:2,z:2, d:3,t:3, l:4, m:5,n:5, r:6 };
  const s = word.toLowerCase();
  let code = s[0].toUpperCase();
  let prev = map[s[0]] || 0;
  for (let i = 1; i < s.length && code.length < 4; i++) {
    const cur = map[s[i]];
    if (cur && cur !== prev) { code += cur; prev = cur; }
    else if (!cur) prev = 0;
  }
  return code.padEnd(4, '0');
};

const phoneticSim = (a, b) => {
  const ta = tokenize(a), tb = tokenize(b);
  let matches = 0;
  ta.forEach(wa => tb.forEach(wb => { if (soundexCode(wa) === soundexCode(wb)) matches++; }));
  return (matches / Math.max(ta.length, tb.length, 1)) * 100;
};

const buildVerification = (title) => {
  const cleaned = normalize(title);
  if (!cleaned) return { probability: 0, status: 'Idle', topMatches: [], checks: [], feedback: [] };

  const violations = [];
  const checks = [];

  // Disallowed words
  const titleTokens = tokenize(cleaned);
  const foundDisallowed = DISALLOWED_WORDS.filter(w => titleTokens.includes(w));
  checks.push({
    label: 'Disallowed Words',
    passed: foundDisallowed.length === 0,
    detail: foundDisallowed.length ? `Contains: ${foundDisallowed.join(', ')}` : 'None found',
  });
  if (foundDisallowed.length) violations.push(`Contains disallowed word(s): ${foundDisallowed.join(', ')}`);

  // Periodicity
  const foundPeriodicity = PERIODICITY_WORDS.filter(w => titleTokens.includes(w));
  checks.push({
    label: 'Periodicity Modification',
    passed: foundPeriodicity.length === 0,
    detail: foundPeriodicity.length ? `Detected: ${foundPeriodicity.join(', ')}` : 'None detected',
  });
  if (foundPeriodicity.length) violations.push(`Periodicity word used: ${foundPeriodicity.join(', ')}`);

  // Prefix/Suffix
  const foundPrefix = DISALLOWED_PREFIXES.filter(p => tokenize(cleaned).includes(normalize(p)));
  checks.push({
    label: 'Prefix / Suffix Check',
    passed: foundPrefix.length === 0,
    detail: foundPrefix.length ? `Found: ${foundPrefix.join(', ')}` : 'Clean',
  });
  if (foundPrefix.length) violations.push(`Disallowed prefix/suffix: ${foundPrefix.join(', ')}`);

  // Combination check
  const isCombination = EXISTING_TITLES.some(t1 =>
    EXISTING_TITLES.some(t2 => t1 !== t2 && normalize(cleaned) === normalize(t1 + ' ' + t2))
  );
  checks.push({
    label: 'Title Combination',
    passed: !isCombination,
    detail: isCombination ? 'Formed by combining existing titles' : 'Not a combination',
  });
  if (isCombination) violations.push('Title is a combination of existing registered titles');

  // Similarity scores
  const ranked = EXISTING_TITLES.map(t => {
    const jScore = Math.round(jaccard(cleaned, t));
    const pScore = Math.round(phoneticSim(cleaned, t));
    const score = Math.round((jScore * 0.6 + pScore * 0.4));
    return { title: t, score, jScore, pScore };
  }).sort((a, b) => b.score - a.score).slice(0, 5);

  const best = ranked[0]?.score || 0;

  checks.push({
    label: 'Semantic Similarity',
    passed: best <= 70,
    detail: `Highest match: ${best}% with "${ranked[0]?.title}"`,
  });
  if (best > 70) violations.push(`Too similar to existing title: "${ranked[0]?.title}" (${best}%)`);

  const probability = Math.max(0, 100 - best - violations.length * 5);
  const status = violations.length > 0 || best > 70 ? 'Rejected' : 'Approved';

  return { probability: Math.round(probability), status, topMatches: ranked, checks, violations };
};
export { buildVerification };