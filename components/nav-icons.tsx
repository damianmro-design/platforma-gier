// Ikony górnej belki w stylu zaGRAj: zaokrąglone kształty z gradientem fiolet → błękit.
type P = { size?: number; className?: string };

function Base({ size = 18, className = "", id, children }: P & { id: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      data-artwork="true"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ width: size, height: size, display: "inline-block", flex: "0 0 auto", verticalAlign: "-0.2em" }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c084fc" />
          <stop offset=".55" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      {children}
    </svg>
  );
}

export function ChatIcon(p: P) {
  return (
    <Base {...p} id="zi-chat">
      <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2h9A3.5 3.5 0 0 1 20 5.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.6 3.6c-.6.5-1.4 0-1.4-.7V15A3.5 3.5 0 0 1 4 11.5z" fill="url(#zi-chat)" />
      <circle cx="8.5" cy="8.6" r="1.3" fill="#0b0a1c" /><circle cx="12" cy="8.6" r="1.3" fill="#0b0a1c" /><circle cx="15.5" cy="8.6" r="1.3" fill="#0b0a1c" />
    </Base>
  );
}

export function BellIcon(p: P) {
  return (
    <Base {...p} id="zi-bell">
      <path d="M12 2.5a6 6 0 0 1 6 6v3.6l1.6 2.7c.4.7-.1 1.7-.9 1.7H5.3c-.8 0-1.3-1-.9-1.7L6 12.1V8.5a6 6 0 0 1 6-6z" fill="url(#zi-bell)" />
      <path d="M9.3 18.3a2.8 2.8 0 0 0 5.4 0" stroke="#fde68a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M8.6 7.4a3.6 3.6 0 0 1 2.4-2.3" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </Base>
  );
}

export function TrophyIcon(p: P) {
  return (
    <Base {...p} id="zi-cup">
      <defs>
        <linearGradient id="zi-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
      </defs>
      <path d="M7 3h10v5.5a5 5 0 0 1-10 0z" fill="url(#zi-gold)" />
      <path d="M7 5H4.5c0 3 1.2 4.6 3.2 5M17 5h2.5c0 3-1.2 4.6-3.2 5" stroke="#f59e0b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <rect x="10.6" y="13" width="2.8" height="3.4" fill="#f59e0b" />
      <rect x="7" y="16.4" width="10" height="4" rx="1.4" fill="url(#zi-cup)" />
      <path d="M12 4.8l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z" fill="#fff" />
    </Base>
  );
}

export function UserIcon(p: P) {
  return (
    <Base {...p} id="zi-user">
      <circle cx="12" cy="8" r="4.6" fill="url(#zi-user)" />
      <path d="M3.5 20.5c.6-4.3 4-6.8 8.5-6.8s7.9 2.5 8.5 6.8c.1.6-.4 1-1 1h-15c-.6 0-1.1-.4-1-1z" fill="url(#zi-user)" />
      <path d="M10 6.6a2.4 2.4 0 0 1 2-1.3" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </Base>
  );
}

export function MenuIcon({ open, ...p }: P & { open?: boolean }) {
  return (
    <Base {...p} id="zi-menu">
      {open ? (
        <path d="M6 6l12 12M18 6L6 18" stroke="url(#zi-menu)" strokeWidth="2.6" strokeLinecap="round" />
      ) : (
        <path d="M4.5 7h15M4.5 12h11M4.5 17h15" stroke="url(#zi-menu)" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </Base>
  );
}
