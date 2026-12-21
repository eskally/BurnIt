export function FlameIcon({ size = 20, color = '#fff' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12.6 2.5c.7 3.4 4.6 5 4.6 9.9a5.2 5.2 0 0 1-10.4 0c0-2.4 1.1-3.9 2.3-5 0 1.9.8 3.1 1.9 3.5-.4-3.4.4-6.1 1.6-8.4z" fill={color} />
    </svg>
  );
}

export default function Logo() {
  return (
    <div className="brand">
      <div className="brand-mark"><FlameIcon /></div>
      <div className="brand-name">BURN<span>IT</span></div>
    </div>
  );
}
