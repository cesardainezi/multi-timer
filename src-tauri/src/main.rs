#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};
use tauri_plugin_opener::OpenerExt;

#[tauri::command]
fn open_repository(app: tauri::AppHandle) -> Result<(), String> {
    app.opener()
        .open_url("https://github.com/cesardainezi/multi-timer/", None::<&str>)
        .map_err(|error| error.to_string())
}

#[tauri::command]
async fn confirm_delete(window: tauri::Window, language: String) -> bool {
    let (message, delete, cancel) = match language.as_str() {
        "pt" => ("Excluir este alarme?", "Excluir", "Cancelar"),
        _ => ("Delete this alarm?", "Delete", "Cancel"),
    };
    window
        .dialog()
        .message(message)
        .title("Multi Timer")
        .parent(&window)
        .buttons(MessageDialogButtons::OkCancelCustom(delete.into(), cancel.into()))
        .blocking_show()
}

fn main() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_opener::Builder::default()
                .open_js_links_on_click(false)
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![open_repository, confirm_delete])
        .run(tauri::generate_context!())
        .expect("Não foi possível iniciar o Multi Timer");
}
