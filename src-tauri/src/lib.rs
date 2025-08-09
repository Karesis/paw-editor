use tokio::fs::{self, read_to_string, write};
use std::env; 
use serde::Serialize;
// --- 错误处理 ---
// 定义一个所有命令都将返回的错误类型。
// 这样前端就能收到一个结构化的错误信息，而不是一个笼统的 "Error"。
#[derive(Debug, thiserror::Error)]
enum CommandError {
    #[error("IO Error: {0}")]
    Io(#[from] std::io::Error), // 自动将 IO 错误转换为我们的错误类型
    
    #[error("An unexpected error occurred: {0}")]
    Unexpected(String),
}

// 为了让 Tauri 能将我们的错误发送给前端，它必须是可序列化的。
// 我们为它实现 serde::Serialize trait。
impl Serialize for CommandError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::ser::Serializer,
    {
        serializer.serialize_str(self.to_string().as_ref())
    }
}

// 定义一个所有命令都将使用的 Result 类型别名，使代码更简洁。
type CommandResult<T> = Result<T, CommandError>;

// --- 新增: 用于返回初始化路径的结构体 ---
#[derive(Serialize)]
pub struct InitialPaths {
    cwd: String,
    home_dir: Option<String>,
}
// --- Tauri 命令 ---

#[tauri::command]
async fn read_file(path: String) -> CommandResult<String> {
    println!("Reading file from: {}", path); // 在后端打印日志，方便调试
    read_to_string(path)
        .await
        .map_err(CommandError::from) // 如果出错，转换为我们的 CommandError
}

#[tauri::command]
async fn write_file(path: String, content: String) -> CommandResult<()> {
    // 增加更详细的日志
    println!("[Debug] Attempting to write file. Target path: '{}'", path);
    
    match write(&path, content).await {
        Ok(_) => {
            println!("[Debug] SUCCESS: File '{}' was written successfully.", path);
            Ok(())
        }
        Err(e) => {
            // 使用 eprintln! 打印错误，这是一种好习惯
            eprintln!("[Debug] CRITICAL FAILURE: Could not write to file '{}'. Reason: {}", path, e);
            Err(CommandError::from(e)) // 将错误返回给前端
        }
    }
}

// #[tauri::command]
// async fn write_file(path: String, content: String) -> CommandResult<()> {
//     println!("Writing file to: {}", path); // 后端调试日志
//     write(path, content)
//         .await
//         .map_err(CommandError::from)
// }

// --- 新增: 应用启动时获取路径的命令 ---
#[tauri::command]
fn get_initial_paths() -> CommandResult<InitialPaths> {
    let cwd = env::current_dir()
        .map(|path| path.to_string_lossy().to_string())
        .map_err(|e| CommandError::Unexpected(e.to_string()))?;

    let home_dir = dirs::home_dir()
        .map(|path| path.to_string_lossy().to_string());

    Ok(InitialPaths { cwd, home_dir })
}

// --- 新增: 验证路径是否存在且为目录的命令 ---
#[tauri::command]
async fn verify_directory_exists(path: String) -> CommandResult<bool> {
    match fs::metadata(path).await {
        Ok(metadata) => Ok(metadata.is_dir()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(false),
        Err(e) => Err(CommandError::Io(e)),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            read_file,
            write_file,
            get_initial_paths,
            verify_directory_exists,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
