import { writable } from 'svelte/store';
import type { EditorView } from '@codemirror/view';

// 状态栏消息 Store
export const statusBarMessage = writable('');

// 文件状态 Store
export const fileState = writable({
  path: 'untitled.js', // 初始文件路径
  isDirty: false,      // 文件是否有未保存的更改
});

/**
 * 设置状态栏消息，并在一段时间后自动清除。
 * @param message 要显示的消息
 * @param duration 显示时长（毫秒），默认为 5000ms
 */
export function showStatusMessage(message: string, duration: number = 5000) {
  statusBarMessage.set(message);
  setTimeout(() => {
    // 只有当消息还是我们设置的那条时才清除，防止覆盖新消息
    statusBarMessage.update(current => (current === message ? '' : current));
  }, duration);
}

/**
 * 加载新文件内容到编辑器和状态中
 * @param path 新文件的路径
 * @param content 新文件的内容
 * @param view CodeMirror 的 EditorView 实例
 */
export function loadFileToEditor(path: string, content: string, view: EditorView) {
  // 1. 更新编辑器内容
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: content },
    // 将光标移动到文件开头，并重置选择
    selection: { anchor: 0 },
    // 可以在这里重置编辑历史等
  });

  // 2. 更新全局文件状态
  fileState.set({ path, isDirty: false });
}

// 新增: 项目状态 Store
export const projectStore = writable<{
    root: string | null;
}>({
    root: null,
});
