// Trees and snowy ground behind the house, from Main.dc.html (unchanged).
export default function Ground({ spill }: { spill: number }) {
  return (
    <svg viewBox="0 0 600 860" width="600" height="860" style={{ position: 'absolute', left: 0, top: 0, color: '#2E2724' }} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
        <g><polygon points="22,560 -10,650 54,650" fill="#B9C9B4" /><polygon points="22,610 -20,712 64,712" fill="#B9C9B4" /><rect x="16" y="712" width="12" height="22" fill="#765B50" /><path d="M8 598 Q22 590 36 598" fill="none" stroke="#FFFDF8" strokeWidth="5" /></g>
        <g><polygon points="578,560 546,650 610,650" fill="#B9C9B4" /><polygon points="578,610 536,712 620,712" fill="#B9C9B4" /><rect x="572" y="712" width="12" height="22" fill="#765B50" /><path d="M564 598 Q578 590 592 598" fill="none" stroke="#FFFDF8" strokeWidth="5" /></g>
        <path d="M-20 736 C150 722 450 722 620 736 V880 H-20 Z" fill="#FFFDF8" />
        <path d="M-20 790 C180 776 420 800 620 782 V880 H-20 Z" fill="#EAEDE5" stroke="none" />
        <ellipse cx="300" cy="744" rx="92" ry="12" fill="#D9BE91" stroke="none" style={{ opacity: spill, transition: 'opacity 1s' }} />
      </g>
    </svg>
  );
}
