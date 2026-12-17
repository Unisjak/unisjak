fn main() {
    // Kun disse to kommandoer findes, og kun unisjak.dk må kalde dem (se capabilities/default.json).
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["pending_files", "read_pending"])),
    )
    .expect("tauri-build fejlede");
}
