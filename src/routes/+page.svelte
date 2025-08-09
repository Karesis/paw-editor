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
  import { vim, Vim } from '@replit/codemirror-vim';

  import { 
    readFile, 
    writeFile,
    getInitialPaths,
    verifyDirectoryExists,
    resolvePath,
  } from '$lib/core/tauri-api';
  import { 
    fileState, 
    projectStore,
    statusBarMessage, 
    showStatusMessage, 
    loadFileToEditor 
  } from '$lib/core/store';

  // --- Resizer 逻辑  ---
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

  // --- 智能路径显示 ---
  $: displayPath = (() => {
    const root = $projectStore.root;
    const currentFile = $fileState.path;

    if (!root || !currentFile) return currentFile;
    if (!currentFile.startsWith(root)) return currentFile; // 外部文件

    // +1 是为了去掉路径分隔符 / 或 \
    const relativePath = currentFile.substring(root.length + 1);
    return relativePath === '' ? '/' : relativePath; // 如果根目录本身被打开
  })();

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

  async function initializeEditor() {
    // --- 1. 应用启动逻辑 ---
    try {
        const paths = await getInitialPaths();
        // 简单的判断逻辑：如果CWD是根目录，则认为它“不友好”
        const isCwdSane = paths.cwd.length > 3; // 避免 '/', 'C:\' 

        if (isCwdSane) {
            projectStore.set({ root: paths.cwd });
            showStatusMessage(`Workspace initialized at: ${paths.cwd}`);
        } else if (paths.home_dir) {
            projectStore.set({ root: paths.home_dir });
            showStatusMessage(`Workspace initialized at Home: ${paths.home_dir}`);
        }
    } catch (error) {
        showStatusMessage(`Error initializing workspace: ${error}`);
    }
    // --- 使用 Vim API 进行自定义 ---
    // 1. 定义 Ex 命令 (例如保存文件)

    // 新的 :r 命令
    Vim.defineEx('root', 'r', async (cm, params) => {
        const targetPath = params.args?.[0];
        if (!targetPath) {
            showStatusMessage(`Current root: ${$projectStore.root || 'Not set'}`);
            return;
        }
        
        const newPotentialRoot = await resolvePath(targetPath, $projectStore.root);
        const isValid = await verifyDirectoryExists(newPotentialRoot);

        if (isValid) {
            projectStore.set({ root: newPotentialRoot });
            showStatusMessage(`Root changed to: ${newPotentialRoot}`);
        } else {
            showStatusMessage(`Error: Directory not found - ${newPotentialRoot}`);
        }
    });

    // :w 命令 - 保存文件
    Vim.defineEx('write', 'w', async (cm: any, params: { args?: string[] }) => {
      const userInputPath = params.args?.[0];
        // 如果用户没输入路径，就用当前文件的路径。否则，解析用户输入的新路径。
        const targetPath = userInputPath 
            ? await resolvePath(userInputPath, $projectStore.root)
            : $fileState.path;

      if (!targetPath || targetPath === 'untitled.js') {
        showStatusMessage('Error: No filename. Use :w <filename>');
        return;
      }

      const content = view.state.doc.toString();
      showStatusMessage(`Saving ${targetPath}...`);

      try {
        await writeFile(targetPath, content);
            // 如果是新保存或另存为，需要更新 fileState
            if (targetPath !== $fileState.path) {
                loadFileToEditor(targetPath, content, view);
            } else {
                fileState.update(s => ({ ...s, isDirty: false }));
            }
            showStatusMessage(`Saved: ${displayPath}`);

      } catch (error) {
        showStatusMessage(`Error: ${(error as Error).message}`);
      }
    });

    // :e 命令 - 编辑文件
    Vim.defineEx('edit', 'e', async (cm: any, params: { args?: string[] }) => {
      const targetPath = params.args?.[0];
      if (!targetPath) {
        showStatusMessage('Error: Filename must be specified for :e');
        return;
      }

      const absolutePath = await resolvePath(targetPath, $projectStore.root);
        showStatusMessage(`Opening "${absolutePath}"...`);


      try {
        const content = await readFile(absolutePath);
            loadFileToEditor(absolutePath, content, view);
            showStatusMessage(`Opened: ${displayPath}`);
      } catch (error) {
        showStatusMessage(`Error: ${(error as Error).message}`);
      }
    });


    // 2. 映射快捷键 (一个非常流行的配置: jj -> Esc)
    Vim.map("jj", "<Esc>", "insert");

    // --- 创建 Editor ---
    const startState = EditorState.create({
      doc: initialContent,
      extensions: [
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
                width: "100%", // 显式设置宽度为100%
                height: "100%",
                boxSizing: "border-box", // 确保 padding 和 border 被包含在宽高内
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
  }

  onMount(() => {
    
    initializeEditor();
    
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
  {#if $statusBarMessage}
    <div class="status-message">{$statusBarMessage}</div>
  {:else}
    <div class="file-info">{$fileState.path} {$fileState.isDirty ? '[+]' : ''}</div>
  {/if}
  <div class="cursor-pos">1:1</div>
</div>
</div>

<style>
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
    flex-basis: 0;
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
  .status-message {
    color: white;
    background-color: #3a3d41;
    padding: 0 10px;
    flex-grow: 1;
    text-align: center;
  }
  .mode {
    font-weight: bold;
  }
  .file-info {
    flex-grow: 1;
    text-align: center;
  }
</style>