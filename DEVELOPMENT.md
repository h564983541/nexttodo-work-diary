# 开发

[English](DEVELOPMENT.en.md)

这个仓库是用 TypeScript 和 Vite 写 [NextTodo](https://github.com/JunieXD/NextTodo) 插件的模板，它本身就是这个插件“今天截止”。

`README.md` 和 `README.en.md` 写给用户，会打进插件包，按界面语言显示在 NextTodo 安装插件的确认框和插件详情里，`plugin.json` 里的截图（`screenshots`）显示在它上面；这份写给开发者，不打进插件包。写好插件后，把 README 的开头一段、“怎么用”和“权限”换成插件自己的，有设置页的加一节“设置”，截图换成插件自己的，这份改成插件自己的开发说明。名字、介绍、截图和 README 的写法见官网[开发插件](https://juniexd.github.io/NextTodo/guide/plugins)的“规范”，`npm run check -- --strict` 会查。

## 开始

须安装 Node.js 22.12 或更新的版本。

1. 在 GitHub 上点 “Use this template” 建自己的仓库，克隆下来。
2. 改 `plugin.json`：名字、介绍、作者、分类、权限和页面。在 VS Code 里打开时有字段的提示和校验。`LICENSE` 里的 `[year]` 和 `[your name]` 换成年份和你的名字，没换的发布会失败；插件里带了别人的代码、图片或数据的，在这份文件里写明来源和许可证。
3. `npm install`，再 `npm run build`，打出 `dist/plugin.zip`。
4. 在 NextTodo 的“设置 → 插件 → 添加插件 → 从文件安装”里选它，就能看到效果。
5. 边写边看：`npm run dev`，再在网页版或桌面 App 的“设置 → 插件”里打开“开发者模式”，改了代码几秒内就重新加载。`plugin.json` 改了要重新打包、从文件安装；手机上也是每次重新打包、从文件安装。

页面在 `index.html` 和 `src/` 里。界面用 NextTodo 放进页面的组件（`<nt-button>`、`<nt-row>`、`<nt-task>` 等）和 `--nt-` 开头的主题变量，跟着 NextTodo 的主题、深浅色和字号变。

## 发布

仓库须公开，其他人才能从 GitHub 安装。

1. 改 `plugin.json` 的 `version`，提交；`package-lock.json` 保留并一起提交，发布时按它安装依赖。
2. 打标签并推送，标签的说明就是更新说明：`git tag -a v1.0.1 -m "修好了……"`，`git push origin v1.0.1`。
3. GitHub Actions 检查后发 Release，附上 `plugin.zip`。别人在“添加插件”里贴仓库地址就能安装，之后每天自动更新。
4. 想进社区列表，打标签前先用 `npm i -D @nexttodo/plugin@latest` 升到最新的检查工具（社区列表用最新的查，规则会增加），`npm run check -- --strict` 没有提示再发布，然后给 [nexttodo-plugins](https://github.com/JunieXD/nexttodo-plugins) 提 PR。

## 命令

| 命令 | 做什么 |
|---|---|
| `npm run dev` | 改了文件就重新打包，在 `http://127.0.0.1:5174` 给 NextTodo 的开发者模式用 |
| `npm run build` | 检查类型，打出 `dist/plugin.zip` |
| `npm run check` | 检查插件包；加上 `-- --strict` 时不合开发规范也算不过，社区列表就这样查 |

## 给别的插件读的数据

`public:diary:YYYY-MM-DD` → `{ "text": string, "updated": number }`，每天一篇，和私有键 `diary:YYYY-MM-DD` 内容相同。工作总结插件靠它读日记。
