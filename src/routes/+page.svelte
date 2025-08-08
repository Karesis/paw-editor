<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorState } from '@codemirror/state';
  import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightActiveLine } from '@codemirror/view';
  import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
  import { javascript } from '@codemirror/lang-javascript';
  import { oneDark } from '@codemirror/theme-one-dark'; // 一个流行的暗色主题
  import { bracketMatching } from '@codemirror/language';

  // --- Resizer Logic (from previous step) ---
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

    // --- Keyboard Resizer Logic ---
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      editorHeight = Math.max(10, editorHeight - 1);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      editorHeight = Math.min(90, editorHeight + 1);
    }
  }
  // --- End Resizer Logic ---


  // --- CodeMirror Logic ---
  let editorEl: HTMLDivElement;
  let view: EditorView;

  // 编辑器的初始内容
  const initialContent = `// Welcome to Paw Editor!
// This is a Tauri + Svelte + CodeMirror 6 setup.
// Let's start coding!

function helloWorld() {
  console.log("Hello, from Paw Editor!");
}

helloWorld();
`;

  onMount(() => {
    const startState = EditorState.create({
      doc: initialContent,
      extensions: [
        lineNumbers(), // 显示行号
        highlightActiveLineGutter(), // 高亮当前行号
        history(), // 撤销/重做历史记录
        bracketMatching(), // 括号匹配
        highlightActiveLine(), // 高亮当前行
        javascript(), // JavaScript 语法高亮
        oneDark, // 使用 oneDark 主题
        keymap.of([...defaultKeymap, ...historyKeymap]), // 绑定默认快捷键
        // 我们稍后会在这里添加 Vim 模式
        EditorView.theme({ // 自定义样式以完美融入我们的布局
            "&": {
                height: "100%",
                fontSize: "14px",
            },
            ".cm-scroller": {
                overflow: "auto",
                fontFamily: "'SF Mono', 'Consolas', 'Menlo', monospace"
            },
            ".cm-gutters": {
                backgroundColor: "#1e1e1e", // 匹配我们的面板背景色
                borderRight: "1px solid #2c2c2c"
            }
        })
      ],
    });

    view = new EditorView({
      state: startState,
      parent: editorEl,
    });
  });

  onDestroy(() => {
    // 组件销毁时，清理 CodeMirror 实例以防止内存泄漏
    if (view) {
      view.destroy();
    }
  });

</script>

<div class="main-container">
  <!-- Editor Pane -->
  <div class="editor-pane" style="height: {editorHeight}%;" bind:this={editorEl}>
    <!-- CodeMirror 会被挂载到这里 -->
  </div>

  <!-- Resizer Handle -->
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

  <!-- Terminal Pane -->
  <div class="terminal-pane">
    <div class="placeholder-text">终端区</div>
  </div>

  <!-- Status Bar -->
  <div class="status-bar">
    <div class="mode">-- INSERT --</div>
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
    /* 移除内边距，CodeMirror 会自己处理内部空间 */
    padding: 0;
    box-sizing: border-box;
    overflow: hidden; /* 内部的滚动条由 CodeMirror 控制 */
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
