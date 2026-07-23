import Link from 'next/link';

export default function TopBar({ backHref, backLabel, roleName, onSignOut }) {
  return (
    <div className="topbar">
      {backHref ? (
        <Link href={backHref} className="topbar-back">← {backLabel || 'Back'}</Link>
      ) : <span />}
      <div className="topbar-right">
        {roleName && <span className="role-badge">{roleName}</span>}
        {onSignOut && (
          <button onClick={onSignOut} className="btn btn-secondary btn-sm">Sign out</button>
        )}
      </div>
    </div>
  );
}