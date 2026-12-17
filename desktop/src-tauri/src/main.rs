// UniTegn til Windows: et eget vindue, der viser UniTegn fra unisjak.dk (altid nyeste version),
// og som åbner DWG/DXF/DGN-filer, man dobbeltklikker på.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Emitter, Manager, State};

const CAD_EXT: [&str; 3] = ["dwg", "dxf", "dgn"];

/// Filer, der er åbnet med dobbeltklik og venter på at blive hentet af UniTegn.
/// Siden kan KUN læse filer, der står her – aldrig andre filer på computeren.
#[derive(Default)]
struct Inbox {
    next: u32,
    files: Vec<(u32, PathBuf)>,
}

impl Inbox {
    fn push(&mut self, p: PathBuf) {
        self.next += 1;
        self.files.push((self.next, p));
    }
}

#[derive(serde::Serialize)]
struct FileInfo {
    id: u32,
    name: String,
    size: u64,
}

fn cad_paths(args: &[String], cwd: Option<&str>) -> Vec<PathBuf> {
    args.iter()
        .skip(1)
        .filter_map(|a| {
            let mut p = PathBuf::from(a);
            if p.is_relative() {
                if let Some(c) = cwd {
                    p = PathBuf::from(c).join(p);
                }
            }
            let ok = p
                .extension()
                .and_then(|e| e.to_str())
                .map(|e| CAD_EXT.contains(&e.to_ascii_lowercase().as_str()))
                .unwrap_or(false);
            if ok && p.is_file() {
                Some(p)
            } else {
                None
            }
        })
        .collect()
}

#[tauri::command]
fn pending_files(state: State<'_, Mutex<Inbox>>) -> Vec<FileInfo> {
    let ib = state.lock().unwrap();
    ib.files
        .iter()
        .map(|(id, p)| FileInfo {
            id: *id,
            name: p
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_else(|| "tegning.dwg".into()),
            size: std::fs::metadata(p).map(|m| m.len()).unwrap_or(0),
        })
        .collect()
}

#[tauri::command]
fn read_pending(id: u32, state: State<'_, Mutex<Inbox>>) -> Result<tauri::ipc::Response, String> {
    let path = {
        let mut ib = state.lock().unwrap();
        let pos = ib
            .files
            .iter()
            .position(|(i, _)| *i == id)
            .ok_or("Filen er allerede åbnet eller findes ikke længere")?;
        ib.files.remove(pos).1
    };
    let bytes = std::fs::read(&path).map_err(|e| format!("Kunne ikke læse filen: {e}"))?;
    Ok(tauri::ipc::Response::new(bytes))
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let mut inbox = Inbox::default();
    for p in cad_paths(&args, None) {
        inbox.push(p);
    }

    tauri::Builder::default()
        // Dobbeltklik på en fil, mens UniTegn allerede er åben: filen sendes til det åbne vindue i stedet for et nyt.
        .plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
            let new = cad_paths(&argv, Some(&cwd));
            if let Some(st) = app.try_state::<Mutex<Inbox>>() {
                let mut ib = st.lock().unwrap();
                for p in new {
                    ib.push(p);
                }
            }
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
            let _ = app.emit("unitegn-files", ());
        }))
        .manage(Mutex::new(inbox))
        .invoke_handler(tauri::generate_handler![pending_files, read_pending])
        .run(tauri::generate_context!())
        .expect("UniTegn kunne ikke starte");
}
