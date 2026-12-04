/** Home-page illustration: an Omani coastal industrial estate at sunrise – Hajar ridges,
 *  a solar field, process columns and tanks, a port crane and the sea. Original artwork. */
export default function HeroScene() {
  const wave = (y: number, o: number) => {
    let d = `M-20 ${y}`;
    for (let x = -20; x < 600; x += 40) d += ` q10 -5 20 0 t20 0`;
    return <path d={d} fill="none" stroke="#6fc0ea" strokeWidth="2" strokeLinecap="round" opacity={o} />;
  };
  return (
    <svg className="hero-scene" viewBox="0 0 560 340" role="img" aria-label="Illustration: process plant, solar field and port on the Omani coast at sunrise" preserveAspectRatio="xMidYMax meet">
      <defs>
        <radialGradient id="hs-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f6b24a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f6b24a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hs-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc76a" />
          <stop offset="1" stopColor="#ec9a2a" />
        </linearGradient>
        <linearGradient id="hs-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f4a72" />
          <stop offset="1" stopColor="#0a2c47" />
        </linearGradient>
        <linearGradient id="hs-col" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d6e6f2" />
        </linearGradient>
      </defs>
      <circle cx="372" cy="150" r="150" fill="url(#hs-glow)" />
      <circle cx="372" cy="150" r="72" fill="url(#hs-sun)" />
      {/* Hajar ridges */}
      <path d="M0 210 L48 178 L86 196 L132 150 L176 186 L214 168 L262 204 L310 172 L356 198 L402 160 L452 192 L500 170 L560 196 V270 H0Z" fill="#1c4b70" opacity="0.9" />
      <path d="M0 236 L60 214 L110 228 L170 204 L236 230 L300 212 L370 232 L440 214 L500 228 L560 216 V270 H0Z" fill="#153d5d" />
      {/* solar field */}
      <g fill="#2b7fb5" stroke="#8fd0f2" strokeWidth="1">
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2].map((c) => <path key={`${r}${c}`} d={`M${18 + c * 44 + r * 6} ${262 - r * 9} l36 0 l-6 -7 l-36 0Z`} />),
        )}
      </g>
      {/* pipe rack */}
      <path d="M196 238 H420 M196 246 H420" stroke="#9fc3dc" strokeWidth="2.2" />
      {/* process columns */}
      <g fill="url(#hs-col)">
        <path d="M226 270V196a11 11 0 0 1 22 0v74Z" />
        <path d="M262 270V160a13 13 0 0 1 26 0v110Z" />
        <path d="M302 270V118a12 12 0 0 1 24 0v152Z" />
        <rect x="340" y="214" width="58" height="56" rx="6" />
        <ellipse cx="369" cy="214" rx="29" ry="7" fill="#eef5fa" />
      </g>
      <path d="M248 214h14M288 186h14M326 230h14" stroke="#ffffff" strokeWidth="3" />
      <g stroke="#0f3f63" strokeWidth="1.4" opacity="0.5">
        <path d="M262 190h26M262 214h26M262 238h26M302 150h24M302 180h24M302 210h24M302 240h24M226 222h22M226 246h22" />
      </g>
      {/* flare stack */}
      <path d="M205 270V150" stroke="#d6e6f2" strokeWidth="4" />
      <path d="M205 146c-5-8 2-12 0-20 6 6 7 13 0 20Z" fill="#ffb648" />
      {/* port crane */}
      <g stroke="#f2a93b" strokeWidth="4" strokeLinejoin="round" fill="none">
        <path d="M468 272V150M492 272V150M468 150H492M462 150L540 150M480 150V128L462 150M480 128L540 150" />
        <path d="M468 190L492 220M492 190L468 220" strokeWidth="2.5" />
      </g>
      <path d="M520 150v44" stroke="#f2a93b" strokeWidth="1.5" />
      <rect x="512" y="194" width="16" height="10" fill="#e8f1f8" />
      {/* ground and sea */}
      <rect x="0" y="268" width="560" height="10" fill="#0e3452" />
      <rect x="0" y="278" width="560" height="62" fill="url(#hs-sea)" />
      {wave(294, 0.9)}
      {wave(312, 0.55)}
      {wave(330, 0.3)}
    </svg>
  );
}
