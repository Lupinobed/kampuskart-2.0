export default function KKLogo({ size = 48, showBadge = true }) {
  const s = size;
  return (
    <svg width={s} height={s} viewBox="0 0 680 680" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <linearGradient id="shadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Background circle */}
      <circle cx="340" cy="340" r="300" fill="url(#bgGrad)" />
      <circle cx="340" cy="340" r="280" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />

      {/* Cart handle */}
      <path d="M 200 230 Q 200 200 230 200 L 480 200" fill="none" stroke="white" strokeWidth="28" strokeLinecap="round" />

      {/* Cart body */}
      <rect x="200" y="260" width="290" height="170" rx="18" fill="white" />
      <rect x="200" y="395" width="290" height="35" rx="18" fill="rgba(0,0,0,0.06)" />

      {/* Dividers */}
      <line x1="297" y1="270" x2="297" y2="420" stroke="#F97316" strokeWidth="2" opacity="0.18" />
      <line x1="393" y1="270" x2="393" y2="420" stroke="#F97316" strokeWidth="2" opacity="0.18" />

      {/* Item 1 */}
      <rect x="222" y="285" width="58" height="50" rx="8" fill="#FED7AA" />
      <rect x="234" y="295" width="34" height="6" rx="3" fill="#F97316" opacity="0.7" />
      <rect x="234" y="308" width="22" height="6" rx="3" fill="#F97316" opacity="0.4" />

      {/* Item 2 */}
      <rect x="316" y="280" width="58" height="58" rx="8" fill="#FDE68A" />
      <rect x="328" y="292" width="34" height="6" rx="3" fill="#D97706" opacity="0.7" />
      <rect x="328" y="305" width="22" height="6" rx="3" fill="#D97706" opacity="0.4" />
      <rect x="328" y="318" width="28" height="6" rx="3" fill="#D97706" opacity="0.3" />

      {/* Item 3 */}
      <rect x="412" y="288" width="54" height="48" rx="8" fill="#BBFAD5" />
      <rect x="423" y="299" width="32" height="6" rx="3" fill="#16A34A" opacity="0.7" />
      <rect x="423" y="312" width="20" height="6" rx="3" fill="#16A34A" opacity="0.4" />

      {/* Bottom bar */}
      <rect x="195" y="418" width="300" height="22" rx="11" fill="url(#shadowGrad)" />

      {/* Left wheel */}
      <circle cx="258" cy="472" r="34" fill="white" />
      <circle cx="258" cy="472" r="24" fill="#F97316" />
      <circle cx="258" cy="472" r="10" fill="white" />
      <circle cx="258" cy="472" r="5" fill="#EA580C" />
      <line x1="258" y1="448" x2="258" y2="460" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <line x1="258" y1="484" x2="258" y2="496" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <line x1="234" y1="472" x2="246" y2="472" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <line x1="270" y1="472" x2="282" y2="472" stroke="white" strokeWidth="3" strokeLinecap="round" />

      {/* Right wheel */}
      <circle cx="432" cy="472" r="34" fill="white" />
      <circle cx="432" cy="472" r="24" fill="#F97316" />
      <circle cx="432" cy="472" r="10" fill="white" />
      <circle cx="432" cy="472" r="5" fill="#EA580C" />
      <line x1="432" y1="448" x2="432" y2="460" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <line x1="432" y1="484" x2="432" y2="496" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <line x1="408" y1="472" x2="420" y2="472" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <line x1="444" y1="472" x2="456" y2="472" stroke="white" strokeWidth="3" strokeLinecap="round" />

      {/* Sparkles */}
      <circle cx="165" cy="480" r="6" fill="white" opacity="0.5" />
      <circle cx="520" cy="490" r="5" fill="white" opacity="0.4" />
      <circle cx="490" cy="160" r="4" fill="white" opacity="0.5" />
      <circle cx="175" cy="200" r="5" fill="white" opacity="0.4" />

      {/* K badge */}
      {showBadge && (
        <>
          <circle cx="480" cy="280" r="38" fill="#1A1A2E" />
          <circle cx="480" cy="280" r="34" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
          <text x="480" y="291" textAnchor="middle" fontFamily="'Outfit', sans-serif" fontWeight="900" fontSize="30" fill="white">K</text>
        </>
      )}
    </svg>
  );
}
