use mc_launcher_core::prelude::*;
use serde::{Deserialize, Serialize};
use std::{path::PathBuf, process::Command};

#[derive(Serialize)]
struct JavaStatus {
    available: bool,
    executable: String,
    version: Option<String>,
    message: String,
}

#[derive(Serialize)]
struct LaunchResult {
    installed_version: String,
    process_id: u32,
    game_directory: String,
}

#[derive(Serialize)]
struct MinecraftVersion {
    id: String,
    kind: String,
    release_time: String,
}

#[derive(Deserialize)]
struct VersionManifest {
    versions: Vec<ManifestVersion>,
}

#[derive(Deserialize)]
struct ManifestVersion {
    id: String,
    #[serde(rename = "type")]
    kind: String,
    #[serde(rename = "releaseTime")]
    release_time: String,
}

fn required_java(version: &str) -> u32 {
    let mut parts = version.split('.').filter_map(|p| p.parse::<u32>().ok());
    let major = parts.next().unwrap_or(1);
    let minor = parts.next().unwrap_or(0);
    let patch = parts.next().unwrap_or(0);
    if major >= 2 || (major == 1 && (minor > 20 || (minor == 20 && patch >= 5))) { 21 }
    else if major == 1 && minor >= 18 { 17 }
    else if major == 1 && minor == 17 { 16 }
    else { 8 }
}

fn java_probe(executable: &str, minecraft_version: &str) -> std::result::Result<String, String> {
    let output = Command::new(executable)
        .arg("-version")
        .output()
        .map_err(|e| format!("Nie znaleziono Java. Zainstaluj odpowiednią 64-bitową Javę. Szczegóły: {e}"))?;
    if !output.status.success() {
        return Err("Java nie uruchomiła się poprawnie. Sprawdź instalację Javy.".into());
    }
    let text = String::from_utf8_lossy(&output.stderr).to_string()
        + &String::from_utf8_lossy(&output.stdout);
    let first = text.lines().next().unwrap_or("Java wykryta").trim().to_string();
    let version = first.split('"').nth(1).unwrap_or("");
    let major = if version.starts_with("1.") {
        version.split('.').nth(1).and_then(|v| v.parse::<u32>().ok()).unwrap_or(0)
    } else {
        version.split('.').next().and_then(|v| v.parse::<u32>().ok()).unwrap_or(0)
    };
    let required = required_java(minecraft_version);
    if major < required {
        return Err(format!("Minecraft {minecraft_version} wymaga Java {required} lub nowszej. Wykryto: {first}"));
    }
    Ok(first)
}

#[tauri::command]
fn check_java(java_path: Option<String>, version: Option<String>) -> JavaStatus {
    let executable = java_path.filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| if cfg!(windows) { "java.exe".into() } else { "java".into() });
    let target = version.unwrap_or_else(|| "1.21.4".into());
    match java_probe(&executable, &target) {
        Ok(version) => JavaStatus { available: true, executable, version: Some(version), message: "Java gotowa".into() },
        Err(message) => JavaStatus { available: false, executable, version: None, message },
    }
}

#[tauri::command]
async fn list_minecraft_versions() -> std::result::Result<Vec<MinecraftVersion>, String> {
    let response = reqwest::get("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json")
        .await.map_err(|e| format!("Nie można pobrać katalogu wersji Minecraft: {e}"))?;
    if !response.status().is_success() {
        return Err(format!("Serwer Mojang zwrócił status {}.", response.status()));
    }
    let manifest: VersionManifest = response.json().await
        .map_err(|e| format!("Nie można odczytać katalogu wersji: {e}"))?;
    Ok(manifest.versions.into_iter().map(|v| MinecraftVersion {
        id: v.id, kind: v.kind, release_time: v.release_time
    }).collect())
}

#[tauri::command]
async fn install_and_launch(
    username: String,
    version: String,
    java_path: Option<String>,
    loader: Option<String>,
) -> std::result::Result<LaunchResult, String> {
    if username.len() < 3 || username.len() > 16 ||
        !username.chars().all(|c| c.is_ascii_alphanumeric() || c == '_') {
        return Err("Nick musi mieć 3–16 znaków: litery, cyfry lub podkreślenie.".into());
    }
    if version.len() > 32 || !version.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-') {
        return Err("Nieprawidłowy identyfikator wersji Minecraft.".into());
    }
    let loader_spec = match loader.as_deref().unwrap_or("vanilla") {
        "vanilla" => None,
        "fabric" => Some(LoaderSpec::Fabric { version: LoaderVersion::LatestStable }),
        "forge" => Some(LoaderSpec::Forge { version: LoaderVersion::LatestStable }),
        "neoforge" => Some(LoaderSpec::NeoForge { version: LoaderVersion::LatestStable }),
        "quilt" => Some(LoaderSpec::Quilt { version: LoaderVersion::LatestStable }),
        _ => return Err("Nieobsługiwany modloader.".into()),
    };

    tokio::task::spawn_blocking(move || -> std::result::Result<LaunchResult, String> {
        let java = java_path.filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| if cfg!(windows) { "java.exe".into() } else { "java".into() });
        java_probe(&java, &version)?;

        let data_dir = dirs_next::data_local_dir()
            .or_else(dirs_next::home_dir)
            .ok_or_else(|| "Nie można ustalić katalogu danych użytkownika.".to_string())?
            .join("Lunexa").join("minecraft");
        std::fs::create_dir_all(&data_dir)
            .map_err(|e| format!("Nie można utworzyć katalogu gry: {e}"))?;

        let launcher = Launcher::new(&data_dir);
        let request = InstallRequest {
            minecraft_version: version.clone(),
            loader: loader_spec,
            java: JavaInstallPolicy::Auto,
        };
        let installed = launcher.install(request)
            .map_err(|e| format!("Instalacja Minecrafta nie powiodła się: {e}"))?;
        let resolved = launcher.load_version(&installed.version_id)
            .map_err(|e| format!("Nie można odczytać zainstalowanej wersji: {e}"))?;
        let options = LaunchOptions {
            account: Account::offline(username),
            java_executable: Some(PathBuf::from(&java)),
            ..Default::default()
        };
        let launch = launcher.build_launch_command_from_version(&resolved, options)
            .map_err(|e| format!("Nie można przygotować uruchomienia gry: {e}"))?;
        let child = Command::new(&launch.executable).args(&launch.args)
            .current_dir(&launch.working_dir).spawn()
            .map_err(|e| format!("Nie udało się uruchomić Minecrafta: {e}"))?;
        Ok(LaunchResult {
            installed_version: installed.version_id,
            process_id: child.id(),
            game_directory: data_dir.to_string_lossy().to_string(),
        })
    }).await.map_err(|e| format!("Zadanie launchera zostało przerwane: {e}"))?
}


#[tauri::command]
async fn download_and_start_update(
    app: tauri::AppHandle,
    installer_url: String,
) -> std::result::Result<(), String> {
    let parsed = reqwest::Url::parse(&installer_url)
        .map_err(|_| "Nieprawidłowy adres instalatora.".to_string())?;
    if parsed.scheme() != "https"
        || parsed.host_str() != Some("github.com")
        || !parsed.path().starts_with("/stronezrobie-hub/lunexa.mc/releases/download/")
        || !parsed.path().to_ascii_lowercase().ends_with(".exe")
    {
        return Err("Dozwolony jest wyłącznie instalator EXE z oficjalnych wydań Lunexa.".into());
    }

    let response = reqwest::get(parsed).await
        .map_err(|e| format!("Nie udało się pobrać instalatora: {e}"))?;
    if !response.status().is_success() {
        return Err(format!("Serwer instalatora zwrócił status {}.", response.status()));
    }
    let bytes = response.bytes().await
        .map_err(|e| format!("Nie udało się odczytać instalatora: {e}"))?;
    if bytes.len() < 2 || bytes.len() > 200 * 1024 * 1024 || &bytes[..2] != b"MZ" {
        return Err("Pobrany plik nie jest prawidłowym instalatorem Windows Lunexa.".into());
    }

    #[cfg(target_os = "windows")]
    {
        let installer_path = std::env::temp_dir().join("Lunexa-update.exe");
        std::fs::write(&installer_path, &bytes)
            .map_err(|e| format!("Nie można zapisać instalatora: {e}"))?;
        Command::new(&installer_path).spawn()
            .map_err(|e| format!("Nie można uruchomić instalatora: {e}"))?;
        app.exit(0);
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = app;
        let _ = bytes;
        Err("Automatyczne uruchomienie instalatora EXE jest dostępne w wersji Windows.".into())
    }
}


#[tauri::command]
fn open_external_url(url: String) -> std::result::Result<(), String> {
    let parsed = reqwest::Url::parse(&url)
        .map_err(|_| "Nieprawidłowy adres strony.".to_string())?;
    let host = parsed.host_str().unwrap_or_default();
    let allowed_path = parsed.path().starts_with("/stronezrobie-hub/lunexa.mc")
        || host == "stronezrobie-hub.github.io";
    if parsed.scheme() != "https"
        || !(host == "github.com" || host == "stronezrobie-hub.github.io")
        || !allowed_path
        || parsed.query().is_some()
    {
        return Err("Można otwierać wyłącznie oficjalną stronę Lunexa i repozytorium GitHub.".into());
    }

    #[cfg(target_os = "windows")]
    let result = Command::new("cmd").args(["/C", "start", "", parsed.as_str()]).spawn();
    #[cfg(target_os = "macos")]
    let result = Command::new("open").arg(parsed.as_str()).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let result = Command::new("xdg-open").arg(parsed.as_str()).spawn();

    result.map(|_| ()).map_err(|e| format!("Nie udało się uruchomić przeglądarki: {e}"))
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![check_java, list_minecraft_versions, install_and_launch, download_and_start_update, open_external_url])
        .run(tauri::generate_context!())
        .expect("error while running Lunexa");
}
