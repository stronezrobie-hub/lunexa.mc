import { useState } from "react";

type Section = "home" | "instances" | "mods" | "settings";
const navigation: { id: Section; label: string }[] = [
  { id: "home", label: "Overview" },
  { id: "instances", label: "Instances" },
  { id: "mods", label: "Mods & packs" },
  { id: "settings", label: "Settings" }
];

export default function App() {
  const [section, setSection] = useState<Section>("home");
  return (
    <main className="shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark">L</span><span>LUNEXA</span></a>
        <span className="eyebrow sidebar-eyebrow">LAUNCHER</span>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <button key={item.id} className={section === item.id ? "nav-item active" : "nav-item"} onClick={() => setSection(item.id)} type="button">
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer"><span className="status-dot" />Local environment</div>
      </aside>
      <section className="workspace">
        <header className="topbar"><span className="topbar-label">MINECRAFT: JAVA EDITION</span><span className="version-pill">EARLY DEVELOPMENT</span></header>
        {section === "home" ? (
          <div className="content">
            <p className="eyebrow">YOUR GAME SPACE</p>
            <h1>Welcome to <span>Lunexa.</span></h1>
            <p className="lead">One place for your Minecraft Java installations, profiles, and mods.</p>
            <section className="hero-panel">
              <div><span className="eyebrow">FIRST MILESTONE</span><h2>The foundation is here.</h2><p>The desktop shell is being assembled. Game installation and launching will arrive in later development milestones.</p></div>
              <div className="orb" aria-hidden="true" />
            </section>
            <div className="info-grid">
              <article className="info-card"><span className="eyebrow">DESIGNED FOR</span><strong>Windows + Linux</strong><p>Native desktop application powered by Tauri.</p></article>
              <article className="info-card"><span className="eyebrow">DATA MODEL</span><strong>Local-first</strong><p>Profiles and launcher settings stay on your computer.</p></article>
              <article className="info-card"><span className="eyebrow">STATUS</span><strong>Foundation</strong><p>Not yet capable of installing or launching the game.</p></article>
            </div>
          </div>
        ) : (
          <div className="content"><p className="eyebrow">LUNEXA / {section.toUpperCase()}</p><h1>{navigation.find((item) => item.id === section)?.label}</h1><p className="lead">This section is planned and will be implemented in a later milestone.</p><div className="empty-panel">This feature is not available in the current development build.</div></div>
        )}
      </section>
    </main>
  );
}
