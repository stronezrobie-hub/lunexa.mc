import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

type Section = "play" | "versions" | "settings" | "updates";
type JavaStatus = { available: boolean; executable: string; version: string | null; message: string };
type LaunchResult = { installed_version: string; process_id: number; game_directory: string };
type ReleaseInfo = { tag_name: string; html_url: string; name: string; published_at: string; assets: { name: string; browser_download_url: string }[] };

const APP_VERSION = "0.6.2";
type VersionOption = { id: string; label: string; type: string; badge: string };
const VERSIONS: VersionOption[] = [
  { id: "1.21.4", label: "Najnowsza obsługiwana", type: "Vanilla", badge: "POPULARNA" },
  { id: "1.20.1", label: "Stabilna", type: "Vanilla", badge: "" },
  { id: "1.19.4", label: "Klasyczna", type: "Vanilla", badge: "" },
  { id: "1.18.2", label: "Starsza wersja", type: "Vanilla", badge: "" },
  { id: "1.16.5", label: "Legacy", type: "Vanilla", badge: "" },
];

export default function App() {
  const [section, setSection] = useState<Section>("play");
  const [username, setUsername] = useState(localStorage.getItem("lunexa-username") || "");
  const [version, setVersion] = useState(localStorage.getItem("lunexa-version") || "1.21.4");
  const [javaPath, setJavaPath] = useState(localStorage.getItem("lunexa-java") || "");
  const [loader, setLoader] = useState(localStorage.getItem("lunexa-loader") || "vanilla");
  const [versions, setVersions] = useState(VERSIONS);
  const [versionSearch, setVersionSearch] = useState("");
  const [java, setJava] = useState<JavaStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Wybierz wersję i przygotuj się do gry.");
  const [error, setError] = useState("");
  const [lastLaunch, setLastLaunch] = useState<LaunchResult | null>(null);
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [updateState, setUpdateState] = useState<"checking" | "current" | "available" | "error">("checking");
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [availableUpdate, setAvailableUpdate] = useState<Awaited<ReturnType<typeof check>>>(null);
  const [updateProgress, setUpdateProgress] = useState("");
  const [updatePercent, setUpdatePercent] = useState(0);
  const windowsInstaller = release?.assets.find(asset => asset.name.toLowerCase().endsWith("_x64-setup.exe"));

  const selectedVersion = useMemo(() => versions.find(item => item.id === version) || versions[0], [version, versions]);
  const filteredVersions = useMemo(() => {
    const query = versionSearch.trim().toLocaleLowerCase();
    if (!query) return versions;
    return versions.filter(item => `${item.id} ${item.label} ${item.type}`.toLocaleLowerCase().includes(query));
  }, [versions, versionSearch]);

  const refreshJava = async (targetVersion = version) => {
    try { setJava(await invoke<JavaStatus>("check_java", { javaPath: javaPath || null, version: targetVersion })); }
    catch { setJava({ available: false, executable: "", version: null, message: "Uruchom aplikację Lunexa jako program desktopowy." }); }
  };

  const checkUpdates = async () => {
    setUpdateState("checking");
    setUpdateError("");
    setAvailableUpdate(null);
    let latest: ReleaseInfo | null = null;
    try {
      const response = await fetch("https://api.github.com/repos/stronezrobie-hub/lunexa.mc/releases?per_page=10", {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
      });
      if (response.ok) {
        const releases = await response.json() as ReleaseInfo[];
        latest = releases
          .filter(item => item.assets?.some(asset => asset.name.toLowerCase().endsWith(".exe")))
          .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0] || null;
        setRelease(latest);
      }
    } catch {
      // The signed Tauri updater remains the primary source when GitHub's API is unavailable.
    }
    const latestVersion = latest?.tag_name.replace(/^v/i, "").split("-")[0] || "";
    const isNewerRelease = latestVersion && latestVersion.localeCompare(APP_VERSION, undefined, { numeric: true }) > 0;
    try {
      const update = await check();
      setAvailableUpdate(update);
      if (update) {
        setUpdateState("available");
      } else if (isNewerRelease) {
        setUpdateState("available");
        setUpdateError("Wykryto nowsze wydanie. Jeśli automatyczny updater go nie pobiera, użyj instalatora poniżej.");
      } else {
        setUpdateState("current");
      }
    } catch (e) {
      setAvailableUpdate(null);
      if (isNewerRelease) {
        setUpdateState("available");
        setUpdateError("Wykryto nowsze wydanie, ale automatyczny updater zgłosił błąd. Możesz pobrać podpisany instalator Windows poniżej. " + String(e));
      } else {
        setUpdateState("error");
        setUpdateError(String(e));
      }
    }
  };

  useEffect(() => {
    void refreshJava();
    void checkUpdates();
    void invoke<{ id: string; kind: string; release_time: string }[]>("list_minecraft_versions").then(items => {
      if (items.length) setVersions(items.map(item => ({ id: item.id, label: item.kind === "release" ? "Wydanie stabilne" : item.kind === "snapshot" ? "Snapshot" : item.kind, type: "Vanilla", badge: "" })));
    }).catch(() => setMessage("Nie udało się pobrać katalogu wersji. Dostępna jest lista zapasowa."));
  }, []);

  const play = async () => {
    setError("");
    setLastLaunch(null);
    setBusy(true);
    setMessage("Pobieranie i przygotowywanie plików Minecraft…");
    localStorage.setItem("lunexa-username", username);
    localStorage.setItem("lunexa-java", javaPath);
    localStorage.setItem("lunexa-version", version);
    localStorage.setItem("lunexa-loader", loader);
    try {
      const result = await invoke<LaunchResult>("install_and_launch", {
        username: username.trim(), version, javaPath: javaPath.trim() || null, loader
      });
      setLastLaunch(result);
      setMessage("Proces Minecraft został uruchomiony. Możesz zamknąć Lunexę.");
    } catch (e) {
      setError(String(e));
      setMessage("Nie udało się uruchomić gry.");
    } finally { setBusy(false); }
  };

  const openExternal = async (url: string) => {
    try { await invoke("open_external_url", { url }); }
    catch (e) { setUpdateError("Nie można otworzyć przeglądarki: " + String(e)); }
  };

  const installUpdate = async () => {
    if (!availableUpdate) return;
    setUpdateBusy(true);
    setUpdateError("");
    setUpdateProgress("Przygotowywanie aktualizacji…");
    setUpdatePercent(0);
    let downloaded = 0;
    let total = 0;
    try {
      await availableUpdate.downloadAndInstall(event => {
        if (event.event === "Started") {
          total = event.data.contentLength || 0;
          setUpdateProgress("Pobieranie aktualizacji…");
        } else if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          const percent = total > 0 ? Math.min(100, Math.round(downloaded / total * 100)) : 0;
          setUpdatePercent(percent);
          setUpdateProgress(total > 0 ? `Pobieranie aktualizacji… ${percent}%` : "Pobieranie aktualizacji…");
        } else if (event.event === "Finished") {
          setUpdatePercent(100);
          setUpdateProgress("Instalowanie aktualizacji…");
        }
      });
      setUpdateProgress("Ponowne uruchamianie Lunexa…");
      await relaunch();
    } catch (e) {
      setUpdateError(String(e));
      setUpdateBusy(false);
      setUpdateProgress("");
    }
  };

  const navigate = (next: Section) => setSection(next);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={e => { e.preventDefault(); navigate("play"); }}>
          <span className="brand-symbol" aria-label="Lunexa"><svg viewBox="0 0 64 64" role="img" aria-hidden="true"><defs><linearGradient id="lunaMetal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#8d8d8d"/></linearGradient></defs><path d="M39.6 5.8a26.2 26.2 0 1 0 18.6 43.1A23.4 23.4 0 0 1 39.6 5.8Z" fill="url(#lunaMetal)"/><path d="M42 13.5 46.7 25l11.5 4.7-11.5 4.7L42 45.9l-4.7-11.5-11.5-4.7L37.3 25 42 13.5Z" fill="#fff"/><circle cx="13.5" cy="15" r="3" fill="#fff"/><circle cx="19" cy="48" r="1.8" fill="#bcbcbc"/></svg></span>
          <span className="brand-name">LUNEXA<span>LAUNCHER</span></span><span className="brand-version">DESKTOP</span>
        </a>
        <div className="nav-caption">MENU GŁÓWNE</div>
        <nav className="navigation">
          <button className={section === "play" ? "nav-link selected" : "nav-link"} onClick={() => navigate("play")}><span className="nav-icon">⌂</span>Przegląd</button>
          <button className="nav-link" onClick={() => document.getElementById("recent-instances")?.scrollIntoView({ behavior: "smooth" })}><span className="nav-icon">▦</span>Moje instancje</button>
          <button className="nav-link" onClick={() => navigate("versions")}><span className="nav-icon">◉</span>Przeglądaj mody</button>
          <button className={section === "versions" ? "nav-link selected" : "nav-link"} onClick={() => navigate("versions")}><span className="nav-icon">▥</span>Wersje gry</button>
          <button className={section === "settings" ? "nav-link selected" : "nav-link"} onClick={() => navigate("settings")}><span className="nav-icon">⚙</span>Ustawienia</button>
          <button className={section === "updates" ? "nav-link selected" : "nav-link"} onClick={() => navigate("updates")}><span className="nav-icon">↻</span>Aktualizacje <span className="nav-indicator" /></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-card"><div className="avatar">{(username.trim()[0] || "L").toUpperCase()}</div><div className="profile-copy"><strong>{username.trim() || "Gracz Lunexa"}</strong><span>Profil lokalny</span></div><span className="online-dot" /></div>
          <div className="sidebar-foot"><span className="online-dot" /> Wszystko gotowe do gry</div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar"><div className="breadcrumb">LUNEXA <span>/</span> {section === "play" ? "START" : section === "versions" ? "WERSJE GRY" : section === "settings" ? "USTAWIENIA" : "AKTUALIZACJE"}</div><div className="topbar-right"><span className="status-chip"><i /> CPU: —</span><span className="status-chip"><i /> RAM: —</span><span className="status-chip"><i /> PING: —</span><span className="build-label">BUILD {APP_VERSION}</span><button className="icon-button" title="Sprawdź aktualizacje" onClick={() => { navigate("updates"); void checkUpdates(); }}>↻</button></div></header>

        {section === "play" && <div className="page-content">
          <section className="hero-banner">
            <div className="hero-shade" />
            <div className="hero-content"><div className="hero-kicker"><span className="kicker-line" /> ENTER YOUR NEXT WORLD</div><h1>Wkrocz do<br /><em>swojego świata.</em></h1><p>Wszystkie Twoje światy. Jedno eleganckie centrum dowodzenia.</p><button className="hero-cta" onClick={() => document.getElementById("launch-panel")?.scrollIntoView({ behavior: "smooth" })}>ODKRYJ SWÓJ ŚWIAT <span>↗</span></button></div>
            <div className="hero-version"><span className="hero-version-dot" /> JAVA EDITION <b>·</b> {version}</div>
          </section>

          <div className="section-heading"><div><span className="section-eyebrow">CENTRUM GRY</span><h2>Twoje centrum Minecraft</h2></div><span className="live-tag"><i /> GOTOWY DO GRY</span></div>
          <div className="dashboard-grid">
            <section className="launch-card" id="launch-panel">
              <div className="card-topline"><span className="section-eyebrow">SESJA & URUCHAMIANIE</span></div>
              <h3>Szybki start</h3>
              <label htmlFor="nickname">TWÓJ NICK</label><input id="nickname" value={username} onChange={e => setUsername(e.target.value)} placeholder="Wpisz nick gracza" maxLength={16} autoComplete="off" />
              <label htmlFor="version">WERSJA GRY</label>
              <select id="version" value={version} onChange={e => { setVersion(e.target.value); localStorage.setItem("lunexa-version", e.target.value); void refreshJava(e.target.value); }}>
                {versions.map(v => <option key={v.id} value={v.id}>Minecraft {v.id} · {v.label}</option>)}
              </select>
              <label htmlFor="loader">MODLOADER</label>
              <select id="loader" value={loader} onChange={e => { setLoader(e.target.value); localStorage.setItem("lunexa-loader", e.target.value); }}>
                <option value="vanilla">Vanilla</option><option value="fabric">Fabric</option><option value="forge">Forge</option><option value="neoforge">NeoForge</option><option value="quilt">Quilt</option>
              </select>
              <button className="text-link manage-versions" onClick={() => navigate("versions")}>Zarządzaj wersjami <span>›</span></button>
              <button className="launch-button" onClick={() => void play()} disabled={busy || !username.trim() || !java?.available}><span>{busy ? "PRZYGOTOWYWANIE GRY…" : "URUCHOM GRĘ"}</span><b>{busy ? <span className="spinner" /> : "→"}</b></button>
              <p className="microcopy">Pierwsze uruchomienie pobiera pliki gry. Wymagane połączenie z internetem.</p>
              {error && <div className="error-box">{error}</div>}
              {lastLaunch && <div className="success-box">Uruchomiono Minecraft {lastLaunch.installed_version} · PID {lastLaunch.process_id}<small>{lastLaunch.game_directory}</small></div>}
              <p className="status-line">{message}</p>
            </section>
            <section className="info-card recent-card" id="recent-instances">
              <div className="card-topline"><span className="section-eyebrow">OSTATNIO GRANE</span><span className="card-number">TWOJA BIBLIOTEKA</span></div>
              <h3>Twoje instancje</h3>
              <div className="instance-list">
                <button className="instance-row" onClick={() => { setVersion("1.21.4"); navigate("play"); }}>
                  <span className="world-thumb world-thumb-one" />
                  <span className="instance-copy"><strong>Survival {version}</strong><small>Wybrana wersja gry</small></span>
                  <span className="instance-meta">{version}</span>
                </button>
                <button className="instance-row" onClick={() => { setLoader("fabric"); navigate("play"); }}>
                  <span className="world-thumb world-thumb-two" />
                  <span className="instance-copy"><strong>Profil Fabric</strong><small>Konfiguracja modowana</small></span>
                  <span className="instance-meta">FABRIC</span>
                </button>
                <button className="instance-row" onClick={() => { setLoader("vanilla"); navigate("play"); }}>
                  <span className="world-thumb world-thumb-three" />
                  <span className="instance-copy"><strong>Vanilla</strong><small>Czysta instalacja</small></span>
                  <span className="instance-meta">VANILLA</span>
                </button>
              </div>
              <button className="instance-add" onClick={() => navigate("versions")}><span>＋</span> Dodaj nową instancję</button>
            </section>
            <section className="info-card community-card">
              <div className="card-topline"><span className="section-eyebrow">STATUS SERWERÓW & SPOŁECZNOŚĆ</span></div>
              <h3>Serwery & Społeczność</h3>
              <div className="server-status"><span>Serwery Minecraft</span><strong><i /> MODUŁ W PRZYGOTOWANIU</strong></div>
              <div className="server-tile"><div><strong>Lunexa Network</strong><small>Panel serwerów społecznościowych</small></div><span>WKRÓTCE</span></div>
              <div className="news-tile"><span className="news-thumb"><i>▧</i></span><div><strong>Co nowego w Minecraft?</strong><small>Aktualności, wersje gry i informacje o launcherze Lunexa.</small><button onClick={() => { navigate("updates"); void checkUpdates(); }}>SPRAWDŹ AKTUALIZACJE ↗</button></div></div>
            </section>
          </div>
          <div className="bottom-note"><span>ⓘ</span> Profil offline nie jest kontem Microsoft i nie zapewnia autoryzacji na serwerach online.</div>
        </div>}

        {section === "versions" && <div className="page-content inner-page"><div className="page-intro"><span className="section-eyebrow">BIBLIOTEKA MINECRAFT</span><h1>Wybierz swój<br /><em>świat gry.</em></h1><p>Wyszukaj dowolną wersję Minecrafta po numerze lub typie wydania. Wybierz ją, a Lunexa przygotuje instalację przy uruchomieniu.</p></div><div className="version-search-wrap"><span className="version-search-icon">⌕</span><input className="version-search" type="search" value={versionSearch} onChange={e => setVersionSearch(e.target.value)} placeholder="Wpisz wersję, np. 1.21.1, 26.4.1 lub snapshot..." aria-label="Wyszukaj wersję Minecraft" /><span className="version-count">{filteredVersions.length} / {versions.length}</span></div><div className="version-list">{filteredVersions.map((item, index) => <button key={item.id} className={version === item.id ? "version-row active-version" : "version-row"} onClick={() => { setVersion(item.id); localStorage.setItem("lunexa-version", item.id); void refreshJava(item.id); navigate("play"); }}><span className="version-index">{String(index + 1).padStart(3, "0")}</span><span className="version-tile">▧</span><span className="version-meta"><strong>Minecraft {item.id}</strong><small>{item.label} · {item.type}</small></span>{item.badge && <span className="popular-badge">{item.badge}</span>}<span className="version-action">{version === item.id ? "WYBRANA ✓" : "WYBIERZ →"}</span></button>)}{filteredVersions.length === 0 && <div className="version-empty">Nie znaleziono wersji „{versionSearch}”. Sprawdź zapis lub wpisz inny numer.</div>}</div><div className="bottom-note">Katalog wersji jest pobierany bezpośrednio z oficjalnego manifestu Mojang. Modloadery wybierzesz na ekranie uruchamiania.</div></div>}

        {section === "settings" && <div className="page-content inner-page"><div className="page-intro"><span className="section-eyebrow">KONFIGURACJA</span><h1>Ustawienia<br /><em>launchera.</em></h1><p>Dostosuj środowisko uruchomieniowe Minecrafta.</p></div><section className="settings-card"><div className="settings-title"><div><span className="section-eyebrow">ŚRODOWISKO JAVA</span><h2>Runtime gry</h2></div><span className={java?.available ? "settings-status good" : "settings-status"}>{java?.available ? "WYKRYTO JAVĘ" : "BRAK JAVY"}</span></div><label htmlFor="java">ŚCIEŻKA DO JAVA EXECUTABLE</label><input id="java" value={javaPath} onChange={e => setJavaPath(e.target.value)} placeholder={navigator.userAgent.includes("Windows") ? "C:\Program Files\Java\bin\java.exe" : "/usr/bin/java"} /><p className="setting-help">Pozostaw puste, aby użyć Javy dostępnej w systemowym PATH. Wymagana wersja Javy zależy od wybranej wersji Minecrafta. Lunexa sprawdza kompatybilność przed uruchomieniem.</p><button className="launch-button settings-save" onClick={() => { localStorage.setItem("lunexa-java", javaPath); void refreshJava(); }}><span>ZAPISZ I SPRAWDŹ</span><b>→</b></button><div className="settings-divider" /><div className="settings-title"><div><span className="section-eyebrow">KATALOG GRY</span><h2>Dane lokalne</h2></div></div><p className="setting-help">Pliki Minecrafta i konfiguracja Lunexa są przechowywane w katalogu danych użytkownika, w folderze Lunexa/minecraft.</p></section></div>}

        {section === "updates" && <div className="page-content inner-page"><div className="page-intro"><span className="section-eyebrow">LUNEXA RELEASES</span><h1>Zawsze<br /><em>na bieżąco.</em></h1><p>Sprawdź najnowszą wersję i pobierz instalator bezpośrednio z oficjalnego centrum wydań Lunexa.</p></div><section className="settings-card update-detail"><div className="update-large-icon">↻</div><span className="section-eyebrow">ZAINSTALOWANA WERSJA</span><h2>Lunexa {APP_VERSION}</h2><div className="update-result">{updateState === "checking" ? "Sprawdzanie dostępności aktualizacji…" : updateState === "error" ? "Nie udało się połączyć z GitHub. Spróbuj ponownie." : updateState === "available" ? "Dostępna jest nowsza wersja: " + (release?.tag_name || "") : "Korzystasz z najnowszej wersji."}</div><div className="update-actions"><button className="launch-button" onClick={() => void installUpdate()} disabled={updateBusy || updateState !== "available" || !availableUpdate}><span>{updateBusy ? "INSTALOWANIE AKTUALIZACJI…" : "AKTUALIZUJ TERAZ"}</span><b>{updateBusy ? <span className="spinner" /> : "↓"}</b></button>{updateState === "available" && !availableUpdate && windowsInstaller && <button className="launch-button secondary-action" onClick={() => void openExternal(windowsInstaller.browser_download_url)}><span>POBIERZ INSTALATOR WINDOWS</span><b>↗</b></button>}<button className="launch-button secondary-action" onClick={() => void checkUpdates()} disabled={updateBusy}><span>SPRAWDŹ PONOWNIE</span><b>↻</b></button><button className="release-link" onClick={() => void openExternal("https://github.com/stronezrobie-hub/lunexa.mc/releases/latest")}>OTWÓRZ CENTRUM POBIERANIA ↗</button><button className="release-link" onClick={() => void openExternal(release?.html_url || "https://github.com/stronezrobie-hub/lunexa.mc/releases")}>HISTORIA WYDAŃ GITHUB ↗</button></div>{updateError && <div className="error-box">{updateError}</div>}<p className="update-result">{updateBusy ? updateProgress : "Aktualizacje są pobierane i weryfikowane kryptograficznie bezpośrednio przez mechanizm Tauri."}</p>{updateBusy && <div className="update-progress"><div className="update-progress-track"><span style={{ width: updatePercent + "%" }} /></div><small>{updatePercent}%</small></div>}<p className="setting-help">Lunexa pobiera podpisaną aktualizację, weryfikuje jej autentyczność, instaluje ją i uruchamia ponownie aplikację. Dane Minecrafta pozostają w katalogu użytkownika.</p></section></div>}
      </section>
    </main>
  );
}
