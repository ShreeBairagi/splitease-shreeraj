import { initials } from '../utils/format.js';
import './avatar.css';

// A person's picture (user.avatarUrl), or their initials when they have none.
// `size` is in pixels; the Figma sizes are 32 (header), 36 (lists) and 44 (profile).
export default function Avatar({ user, size = 32, className = '' }) {
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) };
  if (user?.avatarUrl) {
    return <img className={`avatar ${className}`} style={style} src={user.avatarUrl} alt="" />;
  }
  return (
    <span className={`avatar avatar--initials ${className}`} style={style} aria-hidden="true">
      {initials(user?.name)}
    </span>
  );
}
