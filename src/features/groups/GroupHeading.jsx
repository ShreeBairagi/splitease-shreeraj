import { useEffect, useRef, useState } from 'react';
import DetailsIcon from './DetailsIcon.jsx';

// Title row of Group Details: back button (desktop only, mobile uses the app header),
// group name, Edit group and a "more" menu that holds Delete group.
export default function GroupHeading({ group, onBack, onEdit, onDelete }) {
  return (
    <div className="gd-heading">
      <button className="gd-heading__back" aria-label="Go back" onClick={onBack}>
        <span className="icon icon--back" />
      </button>
      <div className="gd-heading__title">
        <span className="gd-heading__eyebrow">GROUP DETAILS</span>
        <h1>{group.name}</h1>
        <span className="gd-heading__count">{group.members.length} members</span>
      </div>
      <button className="gd-pill" onClick={onEdit}>
        <DetailsIcon name="edit" />
        Edit group
      </button>
      <GroupMenu onDelete={onDelete} />
    </div>
  );
}

function GroupMenu({ onDelete }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Close when clicking elsewhere or pressing Escape.
  useEffect(() => {
    if (!open) return undefined;
    const close = event => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'mousedown' && menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div className="gd-menu" ref={menuRef}>
      <button
        className="gd-round"
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        <DetailsIcon name="more" size={20} />
      </button>
      {open && (
        <div className="gd-menu__list" role="menu">
          <button
            className="gd-menu__item gd-menu__item--danger"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            Delete group
          </button>
        </div>
      )}
    </div>
  );
}
