# 萤火 Firefly

手机电脑都能用的在线代码编辑器（IDE），纯前端、本地优先、免登录。

## 功能

- **多文件项目**：文件夹、标签页（关标签不删文件）、重命名查重、删除二次确认；切文件保留撤销历史与光标位置
- **编辑器**：CodeMirror 6，HTML/CSS/JS/TS/JSON/Markdown 高亮，官方补全 + 代码片段（Tab 跳转占位符）+ 标签闭合，中文 lint 提示，一键格式化
- **手机编辑**：符号键盘（成对插入/包裹选区）、注释/复制行/删除行/格式化快捷键、光标方向键；工具栏跟随虚拟键盘，44px 触控目标
- **桌面端**：常驻侧边栏、左右分屏预览，`Ctrl+P` 快速打开、`Ctrl+F` 查找替换、`Ctrl+Enter` 运行预览、`Ctrl+S` 保存提示
- **导入**：
  - GitHub 公开仓库免登录导入（粘贴链接或 `owner/repo`，支持 `/tree/分支/子目录`，自动跳过 node_modules/dist 与二进制）
  - 本地文件 / ZIP 导入
- **预览与部署测试**：
  - 多文件组装预览：本地 CSS/JS 自动内联，未引用的样式/脚本也会注入；沙箱隔离（预览脚本拿不到编辑器数据）
  - 控制台捕获（console 输出与报错）、手机/平板/桌面宽度切换、自动刷新可关
  - **分享预览链接**：整个项目 gzip 编码进 URL，打开链接即全屏预览，无需服务器
  - **导出项目 ZIP**：保留文件夹结构，解压到任意静态托管即可部署
- **本地优先**：项目自动保存到 localStorage（防抖写入），PWA 离线可用；外观跟随系统/浅色/深色

## 开发

```bash
npm install
npm run dev     # 本地开发
npm run build   # 构建到 dist/
npm run lint
```

部署：把 `dist/` 里的内容放到任意静态服务器根目录即可（如 ide.henry.city）。
产品介绍页在 `/product.html`。

## 技术栈

React 18 + TypeScript + Vite + Tailwind CSS + CodeMirror 6 + Zustand
