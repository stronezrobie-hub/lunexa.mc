use mc_launcher_core::prelude::*;
use serde::Serialize;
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

fn java_probe(executable: &str) -> std::result::Result<String, String> {
    let output = Command::new(executable)
        .arg("-version")
        .output()
        .map_err(|e| format!("Nie znaleziono Java. Zainstaluj Java 21 (64-bit) i uruchom ponownie. Szczegóły: {e}"))?;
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
    if major < 21 {
        return Err(format!("Minecraft 1.21.4 wymaga Java 21 lub nowszej. Wykryto: {first}"));
    }
    Ok(first)
}

#[tauri::command]
fn check_java(java_path: Option<String>) -> JavaStatus {
    let executable = java_path.filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| if cfg!(windows) { "java.exe".into() } else { "java".into() });
    match java_probe(&executable) {
        Ok(version) => JavaStatus { available: true, executable, version: Some(version), message: "Java gotowa".into() },
        Err(message) => JavaStatus { available: false, executable, version: None, message },
    }
}

#[tauri::command]
async fn install_and_launch(username: String, version: String, java_path: Option<String>) -> std::result::Result<LaunchResult, String> {
    if username.len() < 3 || username.len() > 16 ||
        !username.chars().all(|c| c.is_ascii_alphanumeric() || c == '_') {
        return Err("Nick musi mieć 3–16 znaków: litery, cyfry lub podkreślenie.".into());
    }
    if !["1.21.4", "1.20.1", "1.19.4", "1.18.2", "1.16.5"].contains(&version.as_str()) {
        return Err("Ta wersja nie jest jeszcze dostępna w pierwszym wydaniu Lunexa.".into());
    }

    tokio::task::spawn_blocking(move || -> std::result::Result<LaunchResult, String> {
        let java = java_path.filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| if cfg!(windows) { "java.exe".into() } else { "java".into() });
        java_probe(&java)?;

        let data_dir = dirs_next::data_local_dir()
            .or_else(dirs_next::home_dir)
            .ok_or_else(|| "Nie można ustalić katalogu danych użytkownika.".to_string())?
            .join("Lunexa")
            .join("minecraft");
        std::fs::create_dir_all(&data_dir)
            .map_err(|e| format!("Nie można utworzyć katalogu gry: {e}"))?;

        let launcher = Launcher::new(&data_dir);
        let installed = launcher
            .install(InstallRequest::vanilla(version.clone()))
            .map_err(|e| format!("Instalacja Minecrafta nie powiodła się: {e}"))?;
        let resolved = launcher
            .load_version(&installed.version_id)
            .map_err(|e| format!("Nie można odczytać zainstalowanej wersji: {e}"))?;

        let options = LaunchOptions {
            account: Account::offline(username),
            java_executable: Some(PathBuf::from(&java)),
            ..Default::default()
        };
        let launch = launcher
            .build_launch_command_from_version(&resolved, options)
            .map_err(|e| format!("Nie można przygotować uruchomienia gry: {e}"))?;

        let child = Command::new(&launch.executable)
            .args(&launch.args)
            .current_dir(&launch.working_dir)
            .spawn()
            .map_err(|e| format!("Nie udało się uruchomić Minecrafta: {e}"))?;

        Ok(LaunchResult {
            installed_version: installed.version_id,
            process_id: child.id(),
            game_directory: data_dir.to_string_lossy().to_string(),
        })
    })
    .await
    .map_err(|e| format!("Zadanie launchera zostało przerwane: {e}"))?
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![check_java, install_and_launch])
        .run(tauri::generate_context!())
        .expect("error while running Lunexa");
}
