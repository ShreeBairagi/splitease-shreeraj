// A small icon from public/assets drawn with a mask, so it takes the text colour of its parent.
export default function DetailsIcon({ name, size = 16 }) {
  return (
    <span
      className="icon"
      aria-hidden="true"
      style={{ '--icon': `url(/assets/${name}.svg)`, width: size, height: size }}
    />
  );
}
