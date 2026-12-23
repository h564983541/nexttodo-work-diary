# Developing

[简体中文](DEVELOPMENT.md)

This repository is the template for writing [NextTodo](https://github.com/JunieXD/NextTodo) plugins with TypeScript and Vite, and is that plugin, "Due today", itself.

`README.md` and `README.en.md` are for users: they go into the plugin's package and show in NextTodo's install dialog and the plugin's details, in the interface's language, under the screenshots in `plugin.json` (`screenshots`). This file is for developers and isn't packed. Once your plugin is written, replace the README's paragraph at the top, "How to use" and "Permissions" with your plugin's, add a "Settings" section if it has a settings page, put in your plugin's screenshots, and make this file your plugin's notes for developers. How to write the name, description, screenshots and README is in [Rules](https://juniexd.github.io/NextTodo/en/guide/plugins#rules) on the website, and `npm run check -- --strict` checks them.

## Getting started

You need Node.js 22.12 or later.

1. On GitHub, click "Use this template" to make your own repository, and clone it.
2. Edit `plugin.json`: the name, description, author, categories, permissions and pages. VS Code suggests and checks its fields. In `LICENSE`, replace `[year]` and `[your name]` with the year and your name, or releasing fails; if the plugin includes code, images or data by others, say in this file where they come from and their licenses.
3. `npm install`, then `npm run build`, which makes `dist/plugin.zip`.
4. In NextTodo, pick it in Settings → Plugins → Add plugin → Install from file to see it.
5. To see your changes as you write: `npm run dev`, then turn on Developer mode in Settings → Plugins on the web or in the desktop app; it reloads a few seconds after you change the code. After changing `plugin.json`, build and install from the file again; on a phone, do that after every change.

The page is `index.html` and `src/`. Build the interface with the components NextTodo puts in the page (`<nt-button>`, `<nt-row>`, `<nt-task>` and others) and the theme variables starting with `--nt-`: it then follows NextTodo's theme, light or dark and text size.

## Releasing

The repository needs to be public for others to install from GitHub.

1. Change `version` in `plugin.json` and commit; keep `package-lock.json` and commit it too, as releasing installs from it.
2. Tag and push; the tag's message is what's new: `git tag -a v1.0.1 -m "Fixed …"`, `git push origin v1.0.1`.
3. GitHub Actions checks it and makes a Release with `plugin.zip`. Anyone can then install it by pasting the repository's address in Add plugin, and it updates itself daily.
4. To be on the community list, before tagging update to the newest check tool with `npm i -D @nexttodo/plugin@latest` (the list checks with the newest, and its rules grow), publish once `npm run check -- --strict` has nothing to say, then open a PR to [nexttodo-plugins](https://github.com/JunieXD/nexttodo-plugins).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Builds again whenever a file changes, for NextTodo's developer mode at `http://127.0.0.1:5174` |
| `npm run build` | Checks the types and makes `dist/plugin.zip` |
| `npm run check` | Checks the package; with `-- --strict` it also fails on what goes against the rules for plugins, as the community list checks |
