import PreviewAs from './PreviewAs.jsx';

// Figma card "Demo workspace" plus the "Preview as" switcher (deviation: not in Figma).
export default function DemoWorkspaceCard() {
  return (
    <section className="profile-card profile-card--workspace">
      <img src="assets/demo-flask.svg" alt="" width="22" height="22" />
      <div className="profile-workspace__text">
        <strong>Demo workspace</strong>
        <span>Explore freely. Trip changes reset on refresh.</span>
      </div>
      <PreviewAs />
    </section>
  );
}
