# Paw Editor

**A Blazingly Fast, Keyboard-First Code Editor for the Modern Developer.**

[![Build Status](https://img.shields.io/github/actions/workflow/status/your-username/paw-editor/rust.yml?branch=main&style=for-the-badge)](https://github.com/your-username/paw-editor/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Crates.io](https://img.shields.io/crates/v/paw-editor?style=for-the-badge)](https://crates.io/crates/paw-editor)


Paw Editor is a lightweight, modern code editor built for developers who live in the terminal and cherish keyboard-driven workflows. It combines the power and safety of Rust (via Tauri) with a sleek and responsive Svelte frontend, offering a pure, distraction-free editing experience.

---

![Paw Editor Screenshot](https://raw.githubusercontent.com/karesis/paw-editor/main/paw-editor.png)
*(Recommendation: Please replace this with an actual screenshot of your editor in action!)*

---

## Core Philosophy

This editor is built on a few uncompromising principles:

1.  **Keyboard is King:** All primary actions are designed to be executed via commands and keybindings. The mouse is an optional accessory, not a necessity. There are no intrusive GUI pop-ups to break your flow.
2.  **Minimalist by Design:** Paw Editor provides the core essentials for coding without the clutter of a full-blown IDE. It's about focus and speed.
3.  **Performance and Safety:** By leveraging Rust for the backend, we ensure memory safety and high performance for all file operations and core logic.

## Features

-   **Modal Editing:** Full Vim keybindings powered by `@replit/codemirror-vim` for an authentic Vim experience.
-   **Workspace-Aware:** A powerful "Project Root" system that makes file navigation intuitive.
-   **Command-Line File Operations:** Manage files (`:e`, `:w`) and workspaces (`:r`) directly from the Vim command line.
-   **Intelligent Startup:** Automatically detects a sensible default workspace (your CWD or home directory) on launch.
-   **Contextual Status Bar:** Cleanly displays relative file paths within your project root and absolute paths for external files.
-   **Modern Tech Stack:** Built with Tauri, Rust, SvelteKit, and TypeScript for a robust and enjoyable development experience.
-   **Syntax Highlighting:** Powered by the mature CodeMirror 6 ecosystem.

## Getting Started

To get a local development environment running, please follow these steps.

### Prerequisites

-   [Rust](https://www.rust-lang.org/) and Cargo
-   [Node.js](https://nodejs.org/) and a package manager (pnpm is recommended)
-   [Tauri CLI Prerequisites](https://tauri.app/v1/guides/getting-started/prerequisites)

### Installation & Running

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/Karesis/paw-editor.git
    cd paw-editor
    ```

2.  **Install frontend dependencies:**
    ```bash
    pnpm install
    ```

3.  **Run the development server:**
    ```bash
    pnpm tauri dev
    ```

## Usage Guide

Paw Editor's primary interaction is through its Vim command line (activated by pressing `:` in Normal mode).

### The Project Root

The "Project Root" is the directory that Paw Editor considers your current workspace.
-   On startup, this is automatically set to the directory where you launched the app, or your home directory as a fallback.
-   File paths are resolved relative to this root.

### Key Commands

-   **:e `[path]`** - Open a file for editing.
    -   *Example (relative):* `:e src/main.ts` will open the `main.ts` file inside your project root's `src` directory.
    -   *Example (absolute):* `:e /etc/hosts` will open the hosts file, regardless of your current project root.

-   **:w `[path]`** - Write (save) a file.
    -   *Example (save current):* `:w` will save the current file to its original location.
    -   *Example (save as):* `:w dist/bundle.js` will save the current buffer's content to the specified relative path.

-   **:r `[path]`** - Change the Project Root.
    -   *Example (view current):* `:r` will display the current project root in the status bar.
    -   *Example (change root):* `:r ./src/components` will set the `components` directory as the new project root.
    -   This command validates that the target directory exists before changing to it.

## Development

We welcome contributions! Please feel free to fork the repository, make changes, and submit a pull request.

### Tech Stack

-   **Framework:** [Tauri](https://tauri.app/)
-   **Backend:** [Rust](https://www.rust-lang.org/)
-   **Frontend:** [SvelteKit](https://kit.svelte.dev/) & [TypeScript](https://www.typescriptlang.org/)
-   **Editor Core:** [CodeMirror 6](https://codemirror.net/)
-   **Package Manager:** [pnpm](https://pnpm.io/)

### Branching Strategy

This project follows a `main`/`dev`/`feature` Git workflow:
-   `main` contains stable, production-ready releases.
-   `dev` is the primary development branch where all features are integrated.
-   New features are developed on `feat/*` branches and merged into `dev` via Pull Requests.

## Roadmap

This project is just getting started. Here are some ideas for the future:

-   [ ] File tree explorer panel
-   [ ] Tab completion for commands and file paths
-   [ ] Fuzzy file finder (Ctrl+P style)
-   [ ] Integrated terminal panel
-   [ ] Theming and further customization

## License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.