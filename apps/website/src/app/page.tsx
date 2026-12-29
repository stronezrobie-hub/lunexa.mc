const features = [
  { number: "01", title: "Your instances", text: "Keep separate game versions, settings, and worlds organized in one clean workspace." },
  { number: "02", title: "Mods without mess", text: "A planned home for mod loaders, mods, resource packs, and shaders." },
  { number: "03", title: "Local by design", text: "Your launcher profiles and configuration stay on your own computer." }
];

export default function Home() {
  return (
    <main>
      <nav className="nav wrap">
        <a className="wordmark" href="#"><span className="mark">L</span>LUNEXA<span className="dot">.</span></a>
        <div className="nav-links"><a href="#features">Features</a><a href="#platforms">Platforms</a><a href="https://github.com/stronezrobie-hub/lunexa.mc">GitHub ↗</a></div>
        <a className="nav-cta" href="https://github.com/stronezrobie-hub/lunexa.mc/releases">Get the launcher <span>↗</span></a>
      </nav>

      <section className="hero wrap">
        <div className="hero-copy">
          <div className="kicker"><span className="pulse" /> OPEN SOURCE · IN DEVELOPMENT</div>
          <h1>Minecraft.<br /><em>Your way.</em></h1>
          <p className="hero-text">A launcher built around your game, your setup, and your machine. No clutter. Just a better home for Minecraft Java.</p>
          <div className="hero-actions"><a className="button primary" href="https://github.com/stronezrobie-hub/lunexa.mc">Explore on GitHub <span>↗</span></a><a className="text-link" href="#features">Discover Lunexa <span>↓</span></a></div>
          <div className="hero-meta"><span>WINDOWS + LINUX</span><i /> <span>MINECRAFT JAVA EDITION</span><i /> <span>FREE & OPEN SOURCE</span></div>
        </div>
        <div className="visual" aria-label="Abstract Lunexa launcher preview">
          <div className="visual-glow" />
          <div className="mock-window">
            <div className="mock-top"><div className="mock-brand"><b>L</b> LUNEXA</div><div className="window-dots"><i /><i /><i /></div></div>
            <div className="mock-body"><div className="mock-side"><span className="selected">Overview</span><span>Instances</span><span>Mods & packs</span><span>Settings</span></div><div className="mock-main"><small>YOUR GAME SPACE</small><h3>Welcome to<br /><strong>Lunexa.</strong></h3><div className="mock-card"><div><small>READY WHEN YOU ARE</small><b>Your next world<br />starts here.</b></div><div className="cube">✦</div></div><div className="mock-stats"><span>LOCAL-FIRST</span><span>JAVA EDITION</span></div></div></div>
          </div>
          <div className="floating-tag">BUILT FOR YOUR SETUP <span>✳</span></div>
        </div>
      </section>

      <section className="ticker"><div className="wrap ticker-inner"><span>PLAY YOUR WAY</span><b>✳</b><span>MAKE IT YOURS</span><b>✳</b><span>KEEP IT LOCAL</span><b>✳</b><span>OPEN SOURCE</span></div></section>

      <section className="features wrap" id="features">
        <div className="section-head"><div><div className="kicker">THE LUNEXA APPROACH</div><h2>Less friction.<br /><em>More Minecraft.</em></h2></div><p>A focused launcher experience, designed from scratch for players who want control over their setup.</p></div>
        <div className="feature-grid">{features.map((feature) => <article className="feature" key={feature.number}><span>{feature.number}</span><h3>{feature.title}</h3><p>{feature.text}</p><b>↗</b></article>)}</div>
      </section>

      <section className="platforms" id="platforms"><div className="wrap platform-inner"><div><div className="kicker">ONE PROJECT. TWO PLATFORMS.</div><h2>Your world.<br /><em>Your machine.</em></h2><p>Lunexa is being developed as a native desktop app for Windows and Linux. The goal: keep your data on your PC and make installed game versions available offline.</p></div><div className="platform-list"><div><span>01</span><b>Windows 10 / 11</b><small>Planned · x64</small></div><div><span>02</span><b>Linux</b><small>Planned · x64</small></div><div><span>03</span><b>Java Edition</b><small>Core focus</small></div></div></div></section>

      <footer className="footer wrap"><a className="wordmark" href="#"><span className="mark">L</span>LUNEXA<span className="dot">.</span></a><span>Independent project. Built in the open.</span><a href="https://github.com/stronezrobie-hub/lunexa.mc">SOURCE CODE ↗</a></footer>
    </main>
  );
}
