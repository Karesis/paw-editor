import { invoke } from '@tauri-apps/api/core';
// 引入 Tauri 的 Path API，用于安全地拼接路径
import { join } from '@tauri-apps/api/path';

/**
 * 从后端读取指定路径的文件内容。
 * @param path 文件的绝对路径。
 * @returns 返回一个包含文件内容的 Promise。
 * @throws 如果后端发生错误（如文件不存在），则会抛出一个包含错误信息的 Error。
 */
export async function readFile(path: string): Promise<string> {
  try {
    // `invoke` 的第一个参数必须与 `#[tauri::command]` 宏下面的函数名完全一致。
    // 第二个参数是一个对象，其 key 必须与 Rust 函数的参数名完全一致。
    const content: string = await invoke('read_file', { path });
    return content;
  } catch (error) {
    console.error(`[Tauri API Error] Failed to read file ${path}:`, error);
    // 重新抛出错误，以便调用方可以捕获它
    throw new Error(error as string);
  }
}

/**
 * 将内容写入指定路径的文件。
 * @param path 文件的绝对路径。
 * @param content 要写入的内容。
 * @returns 一个在写入成功后解析的 Promise。
 * @throws 如果后端发生错误，则会抛出一个包含错误信息的 Error。
 */
export async function writeFile(path: string, content: string): Promise<void> {
  try {
    await invoke('write_file', { path, content });
  } catch (error) {
    console.error(`[Tauri API Error] Failed to write file ${path}:`, error);
    throw new Error(error as string);
  }
}

// 为 Rust 返回的结构体定义一个 TypeScript 接口
export interface InitialPaths {
    cwd: string;
    home_dir: string | null;
}

export async function getInitialPaths(): Promise<InitialPaths> {
    return await invoke('get_initial_paths');
}

export async function verifyDirectoryExists(path: string): Promise<boolean> {
    return await invoke('verify_directory_exists', { path });
}

// 新增: 路径解析辅助函数
// 它将永远返回一个绝对路径或准备传给后端的相对路径
export async function resolvePath(userInput: string, projectRoot: string | null): Promise<string> {
    // 简单的绝对路径检查 (需要更复杂的逻辑来兼容Windows)
    const isAbsolute = userInput.startsWith('/') || /^[A-Z]:\\/.test(userInput);

    if (isAbsolute) {
        return userInput;
    }

    if (projectRoot) {
        // 使用 Tauri 的 API 来拼接路径，这能正确处理不同操作系统的分隔符
        return await join(projectRoot, userInput);
    }

    // 如果没有项目根，则返回用户输入的相对路径，让后端基于CWD处理
    return userInput;
}