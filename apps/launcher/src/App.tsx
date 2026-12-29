import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

type Section = "play" | "settings";
type JavaStatus = { available: boolean; executable: string; version: string | null; message: string };
type LaunchResult = { installed_version: string; process_id: number; game_directory: string };

const versions = ["1.21.4", "1.20.1", "1.19.4", "1.18.2", "1.16.5"];

export default function App() {
  const [section, setSection] = useState<Section>("play");
  const [username, setUsername] = useState(localStorage.getItem("lunexa-username") || "");
  const [version, setVersion] = useState("1.21.4");
  const [javaPath, setJavaPath] = useState(localStorage.getItem("lunexa-java") || "");
  const [java, setJava] = useState<JavaStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Wpisz nick i wybierz wersję Minecrafta.");
  const [error, setError] = useState("");
  const [lastLaunch, setLastLaunch] = useState<LaunchResult | null>(null);

  const refreshJava = async () => {
    try { setJava(await invoke<JavaStatus>("check_java", { javaPath: javaPath || null })); }
    catch { setJava({ available: false, executable: "", version: null, message: "Uruchom aplikację Lunexa jako program desktopowy." }); }
  };

  useEffect(() => { void refreshJava(); }, []);

  const play = async () => {
    setError("");
    setLastLaunch(null);
    setBusy(true);
    setMessage("Przygotowywanie instalacji Minecraft Java…");
    localStorage.setItem("lunexa-username", username);
    localStorage.setItem("lunexa-java", javaPath);
    try {
      const result = await invoke<LaunchResult>("install_and_launch", {
        username: username.trim(), version, javaPath: javaPath.trim() || null
      });
      setLastLaunch(result);
      setMessage("Minecraft został uruchomiony. Możesz zamknąć Lunexa — gra będzie działać dalej.");
    } catch (e) {
      setError(String(e));
      setMessage("Nie udało się uruchomić gry.");
    } finally { setBusy(false); }
  };

  return (
    <main className="shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark">L</span><span>LUNEXA</span></a>
        <span className="eyebrow sidebar-eyebrow">MINECRAFT JAVA</span>
        <nav aria-label="Main navigation">
          <button className={section === "play" ? "nav-item active" : "nav-item"} onClick={() => setSection("play")}>Graj</button>
          <button className={section === "settings" ? "nav-item active" : "nav-item"} onClick={() => setSection("settings")}>Ustawienia</button>
        </nav>
        <div className="sidebar-footer"><span className="status-dot" />Dane przechowywane lokalnie</div>
      </aside>
      <section className="workspace">
        <header className="topbar"><span className="topbar-label">MINECRAFT: JAVA EDITION</span><span className="version-pill">ALPHA 0.1.0</span></header>
        {section === "play" ? <div className="content">
          <p className="eyebrow">TWÓJ ŚWIAT CZEKA</p>
          <h1>Gotowy do gry<span>.</span></h1>
          <p className="lead">Wybierz nick i wersję. Lunexa pobierze pliki gry do lokalnego katalogu, a następnie uruchomi Minecraft Java Edition.</p>
          <section className="play-panel">
            <div className="panel-heading"><div><span className="eyebrow">NOWA SESJA</span><h2>Uruchom Minecraft</h2></div><div className="game-cube">✦</div></div>
            <label htmlFor="nickname">Nick gracza</label>
            <input id="nickname" value={username} onChange={e => setUsername(e.target.value)} placeholder="np. Steve123" maxLength={16} autoComplete="off" />
            <label htmlFor="version">Wersja gry</label>
            <select id="version" value={version} onChange={e => setVersion(e.target.value)}>
              {versions.map(v => <option key={v} value={v}>Minecraft {v} · Vanilla</option>)}
            </select>
            <div className="java-state">
              <span className={java?.available ? "status-dot" : "status-dot offline"} />
              <div><strong>{java?.available ? "Java wykryta" : "Brak Javy"}</strong><small>{java?.version || java?.message || "Sprawdzanie środowiska…"}</small></div>
              <button className="quiet-button" onClick={() => void refreshJava()}>Sprawdź ponownie</button>
            </div>
            <button className="play-button" onClick={() => void play()} disabled={busy || !username.trim() || !java?.available}>
              {busy ? <><span className="spinner" /> Przygotowywanie gry…</> : "POBIERZ / GRAJ"}
            </button>
            <p className="fine-print">Pierwsze uruchomienie wymaga internetu i Javy 64-bit. Pobieranie może zająć kilka minut.</p>
          </section>
          <div className="notice"><strong>Tryb offline</strong><span>Profil lokalny nie jest kontem Microsoft Premium. Nie umożliwia wejścia na serwery wymagające autoryzacji Microsoft.</span></div>
          {error && <div className="error-box">{error}</div>}
          {lastLaunch && <div className="success-box">Uruchomiono {lastLaunch.installed_version} · PID {lastLaunch.process_id}<br/><small>{lastLaunch.game_directory}</small></div>}
          <p className="status-line">{message}</p>
        </div> : <div className="content">
          <p className="eyebrow">LUNEXA / USTAWIENIA</p><h1>Środowisko<span>.</span></h1>
          <p className="lead">Wskaż Javę, jeśli nie jest dostępna w systemowym PATH.</p>
          <section className="play-panel settings-panel">
            <label htmlFor="java">Ścieżka do Java executable (opcjonalnie)</label>
            <input id="java" value={javaPath} onChange={e => setJavaPath(e.target.value)} placeholder={navigator.userAgent.includes("Windows") ? "C:\Program Files\Java\bin\java.exe" : "/usr/bin/java"} />
            <button className="play-button" onClick={() => { localStorage.setItem("lunexa-java", javaPath); void refreshJava(); }}>ZAPISZ I SPRAWDŹ JAVĘ</button>
            {java && <p className="status-line">{java.message} {java.version || ""}</p>}
          </section>
        </div>}
      </section>
    </main>
  );
}
