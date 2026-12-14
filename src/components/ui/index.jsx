export const Card = ({ className = '', children }) => <section className={`card ${className}`}>{children}</section>;

export const Button = ({ variant = 'primary', className = '', ...props }) => (
  <button className={`btn btn-${variant} ${className}`} {...props} />
);

export const Field = ({ label, error, children }) => (
  <label className={`field ${error ? 'has-error' : ''}`}>
    <span>{label}</span>
    {children}
    {error && <small className="error">{error}</small>}
  </label>
);

export const PageHeader = ({ title, subtitle, action }) => (
  <header className="page-header">
    <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {action}
  </header>
);

export const EmptyState = ({ title, text, action }) => (
  <div className="empty"><h3>{title}</h3><p>{text}</p>{action}</div>
);

export function Avatar({ src, name = '', size = 40 }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';

  return src ? (
    <img
      src={src}
      alt={name || 'Avatar'}
      className="avatar"
      style={{ width: size, height: size }}
    />
  ) : (
    <span className="avatar avatar-fallback" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}>
      {initials}
    </span>
  );
}
