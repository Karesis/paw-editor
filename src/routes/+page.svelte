<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorState } from '@codemirror/state';
  import {
    EditorView,
    keymap,
    lineNumbers,
    highlightActiveLineGutter,
    highlightActiveLine,
    drawSelection
  } from '@codemirror/view';
  import { history, historyKeymap } from '@codemirror/commands';
  import { javascript } from '@codemirror/lang-javascript';
  import { oneDark } from '@codemirror/theme-one-dark';
  import { bracketMatching } from '@codemirror/language';
  // 假设你会用到 Tauri 的 API, 可以在需要时取消注释
  // import { invoke } from '@tauri-apps/api/tauri';

  // --- 正确的 Vim 扩展导入 ---
  import { vim, Vim } from '@replit/codemirror-vim';

  // --- Resizer 逻辑 (保持不变) ---
  let editorHeight = 70;
  let isResizing = false;

  function handleMouseDown(event: MouseEvent) {
    isResizing = true;
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }

  function handleMouseMove(event: MouseEvent) {
    if (!isResizing) return;
    const totalHeight = window.innerHeight;
    const newEditorHeight = (event.clientY / totalHeight) * 100;
    if (newEditorHeight > 10 && newEditorHeight < 90) {
      editorHeight = newEditorHeight;
    }
  }

  function handleMouseUp() {
    isResizing = false;
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      editorHeight = Math.max(10, editorHeight - 1);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      editorHeight = Math.min(90, editorHeight + 1);
    }
  }
  // --- Resizer 逻辑结束 ---


  // --- CodeMirror 逻辑 ---
  let editorEl: HTMLDivElement;
  let view: EditorView;

  // 用于状态栏的响应式变量
  let vimMode = 'normal';

  const initialContent = `// Welcome to Paw Editor!
// Correctly using @replit/codemirror-vim now.
// Press 'jj' in INSERT mode to exit.
// Type ':w' in NORMAL mode to see the save command.

function helloWorld() {
  console.log("Hello, from Paw Editor!");
}

helloWorld();
`;

  onMount(() => {
    // --- 使用 Vim API 进行自定义 ---
    // 1. 定义 Ex 命令 (例如保存文件)
    Vim.defineEx('write', 'w', () => {
      const content = view.state.doc.toString();
      console.log('--- Executing :w ---');
      console.log('File content retrieved, ready to be saved via Tauri.');
      // 在这里调用你的 Tauri 后端函数
      // invoke('save_file_command', { path: 'untitled.js', content: content });
      alert("':w' command executed! Check the browser console.");
    });

    // 2. 映射快捷键 (一个非常流行的配置: jj -> Esc)
    Vim.map("jj", "<Esc>", "insert");

    // --- 创建 Editor ---
    const startState = EditorState.create({
      doc: initialContent,
      extensions: [
        // 核心: 严格按照官方文档的顺序
        // 1. 首先放入 vim() 扩展
        vim(),
        // 2. 放入其他所有扩展
        lineNumbers(),
        highlightActiveLineGutter(),
        history(),
        bracketMatching(),
        highlightActiveLine(),
        drawSelection(), // 对于Vim的可视模式(visual mode)至关重要
        javascript(),
        oneDark,
        // 这里的快捷键会在 Vim 的 insert 模式下生效 (例如撤销/重做)
        keymap.of([...historyKeymap]),
        
        EditorView.theme({
            "&": {
                // --- 终极修复 ---
                width: "100%", // 显式设置宽度为100%
                height: "100%",
                boxSizing: "border-box", // 确保 padding 和 border 被包含在宽高内
                // --- 修复结束 ---
                fontSize: "14px",
            },
            ".cm-scroller": {
                overflow: "auto",
                fontFamily: "'SF Mono', 'Consolas', 'Menlo', monospace"
            },
            "&.cm-focused": {
                outline: "none" // 移除焦点时的轮廓线
            },
        }),
      ],
    });

    view = new EditorView({
      state: startState,
      parent: editorEl,
    });
    
    // --- 更新状态栏的正确方式: 监听自定义DOM事件 ---
    const onVimModeChange = (e: Event) => {
        const newMode = (e as CustomEvent).detail.mode;
        if (newMode && newMode !== vimMode) {
            vimMode = newMode;
        }
    };
    view.dom.addEventListener('vim-mode-change', onVimModeChange);
    
    // 在组件销毁时返回一个清理函数，移除监听器
    return () => {
        view?.dom.removeEventListener('vim-mode-change', onVimModeChange);
    };
  });

  onDestroy(() => {
    // 销毁 view 实例以防止内存泄漏
    if (view) {
      view.destroy();
    }
  });

</script>

<div class="main-container">
  <div class="editor-pane" style="height: {editorHeight}%;" bind:this={editorEl}>
    </div>

  <div 
    class="resizer" 
    on:mousedown={handleMouseDown}
    on:keydown={handleKeyDown}
    role="slider"
    tabindex="0"
    aria-valuenow={Math.round(editorHeight)}
    aria-valuemin="10"
    aria-valuemax="90"
    aria-orientation="horizontal"
    aria-label="Editor and terminal panel resizer"
  ></div>

  <div class="terminal-pane">
    <div class="placeholder-text">终端区</div>
  </div>

  <div class="status-bar">
    <div class="mode">-- {vimMode.toUpperCase()} --</div>
    <div class="file-info">untitled.js</div>
    <div class="cursor-pos">1:1</div>
  </div>
</div>

<style>
  :global(body, html) {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: #1e1e1e;
    color: #d4d4d4;
    font-family: 'SF Mono', 'Consolas', 'Menlo', monospace;
  }
  .main-container {
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
  }
  .editor-pane {
    width: 100%;
    background-color: #1e1e1e;
    padding: 0;
    box-sizing: border-box;
    overflow: hidden;
  }
  .resizer {
    width: 100%;
    height: 5px;
    background-color: #333;
    cursor: ns-resize;
    flex-shrink: 0;
  }
  .resizer:hover {
    background-color: #4f4f4f;
  }
  .terminal-pane {
    flex-grow: 1;
    width: 100%;
    background-color: #252526;
    overflow: auto;
    padding: 10px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
  }
  .placeholder-text {
    color: #555;
    font-size: 2rem;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    user-select: none;
  }
  .status-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    height: 24px;
    background-color: #007acc;
    color: white;
    font-size: 0.8rem;
    padding: 0 10px;
    box-sizing: border-box;
    flex-shrink: 0;
  }
  .mode {
    font-weight: bold;
  }
  .file-info {
    flex-grow: 1;
    text-align: center;
  }
</style>