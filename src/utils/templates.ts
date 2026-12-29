import { EditorFile, getLanguageFromFilename } from './fileHelpers';

export interface ProjectTemplate {
  id: string;
  name: string;
  desc: string;
  files: { name: string; content: string }[];
}

const page = (title: string, body: string) => `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
  <script src="script.js"></script>
</body>
</html>
`;

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'landing',
    name: '产品落地页',
    desc: 'Hero + 特性卡片 + 页脚，改文案就能用',
    files: [
      { name: 'index.html', content: page('我的产品', `  <header class="hero">
    <p class="eyebrow">NEW</p>
    <h1>一句话说清<br>你的产品价值</h1>
    <p class="sub">补充说明：为谁解决什么问题，为什么现在用。</p>
    <div class="actions">
      <a class="btn primary" href="#features">开始使用</a>
      <a class="btn" href="#features">了解更多</a>
    </div>
  </header>
  <section id="features" class="grid">
    <article><h3>⚡ 快</h3><p>打开即用，不用安装。</p></article>
    <article><h3>🔒 安全</h3><p>数据只存在你自己的设备上。</p></article>
    <article><h3>📱 全平台</h3><p>手机电脑都能用，进度自动保存。</p></article>
  </section>
  <footer>© 2026 我的产品</footer>`) },
      { name: 'style.css', content: `*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;color:#26251e;background:#f7f7f4}
.hero{max-width:760px;margin:0 auto;padding:88px 24px 56px;text-align:center}
.eyebrow{letter-spacing:.2em;font-size:12px;color:#f54e00;font-weight:700}
h1{font-size:clamp(36px,7vw,60px);line-height:1.1;letter-spacing:-.03em;margin:16px 0}
.sub{color:#5a5852;font-size:18px}
.actions{display:flex;gap:12px;justify-content:center;margin-top:32px;flex-wrap:wrap}
.btn{padding:12px 24px;border-radius:10px;border:1px solid #e6e5e0;background:#fff;color:#26251e;text-decoration:none;font-weight:500}
.btn.primary{background:#f54e00;border-color:#f54e00;color:#fff}
.grid{max-width:960px;margin:0 auto;padding:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
article{background:#fff;border:1px solid #e6e5e0;border-radius:16px;padding:24px}
footer{text-align:center;color:#807d72;padding:48px 24px;font-size:14px}
` },
      { name: 'script.js', content: `console.log("落地页已加载");\n` },
    ],
  },
  {
    id: 'todo',
    name: '待办清单应用',
    desc: '增删、勾选、本地保存的完整小应用',
    files: [
      { name: 'index.html', content: page('待办清单', `  <main class="app">
    <h1>待办清单</h1>
    <form id="form">
      <input id="input" placeholder="输入一件事，回车添加" autocomplete="off">
      <button>添加</button>
    </form>
    <ul id="list"></ul>
    <p id="stat" class="stat"></p>
  </main>`) },
      { name: 'style.css', content: `body{margin:0;font-family:system-ui,sans-serif;background:#f7f7f4;color:#26251e}
.app{max-width:520px;margin:0 auto;padding:48px 20px}
h1{letter-spacing:-.02em}
form{display:flex;gap:8px}
input{flex:1;padding:12px 14px;border:1px solid #e6e5e0;border-radius:10px;font-size:16px;background:#fff}
button{padding:12px 20px;border:0;border-radius:10px;background:#f54e00;color:#fff;font-weight:600}
ul{list-style:none;padding:0}
li{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e6e5e0;border-radius:12px;padding:12px 14px;margin-top:10px}
li.done span{text-decoration:line-through;color:#a09c92}
li span{flex:1}
li button{background:none;color:#cf2d56;padding:4px 8px}
.stat{color:#807d72;font-size:14px}
` },
      { name: 'script.js', content: `const KEY = "todo-items";
let items = JSON.parse(localStorage.getItem(KEY) || "[]");
const list = document.getElementById("list");
const stat = document.getElementById("stat");

function render() {
  list.innerHTML = "";
  items.forEach((item, i) => {
    const li = document.createElement("li");
    li.className = item.done ? "done" : "";
    li.innerHTML = \`<input type="checkbox" \${item.done ? "checked" : ""}><span></span><button>删除</button>\`;
    li.querySelector("span").textContent = item.text;
    li.querySelector("input").onchange = () => { items[i].done = !items[i].done; save(); };
    li.querySelector("button").onclick = () => { items.splice(i, 1); save(); };
    list.appendChild(li);
  });
  stat.textContent = \`共 \${items.length} 件，已完成 \${items.filter(i => i.done).length} 件\`;
}
function save() { localStorage.setItem(KEY, JSON.stringify(items)); render(); }

document.getElementById("form").onsubmit = (e) => {
  e.preventDefault();
  const input = document.getElementById("input");
  if (!input.value.trim()) return;
  items.unshift({ text: input.value.trim(), done: false });
  input.value = "";
  save();
};
render();
` },
    ],
  },
  {
    id: 'canvas',
    name: 'Canvas 小游戏',
    desc: '点击小球得分，计时挑战',
    files: [
      { name: 'index.html', content: page('点球游戏', `  <main>
    <h1>点球游戏</h1>
    <p>得分 <b id="score">0</b> · 剩余 <b id="time">30</b> 秒 <button id="start">开始</button></p>
    <canvas id="game" width="360" height="420"></canvas>
  </main>`) },
      { name: 'style.css', content: `body{margin:0;font-family:system-ui,sans-serif;background:#1a1915;color:#eceade;text-align:center}
main{padding:24px}
canvas{background:#23221d;border:1px solid #35342c;border-radius:16px;max-width:92vw;touch-action:manipulation}
button{padding:8px 18px;border:0;border-radius:8px;background:#f54e00;color:#fff;font-weight:600}
` },
      { name: 'script.js', content: `const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let score = 0, time = 30, ball = null, timer = null;

function spawn() {
  ball = { x: 40 + Math.random() * 280, y: 40 + Math.random() * 340, r: 26 };
  draw();
}
function draw() {
  ctx.clearRect(0, 0, 360, 420);
  if (!ball) return;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = "#f54e00";
  ctx.fill();
}
canvas.onclick = (e) => {
  if (!ball || time <= 0) return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (360 / rect.width);
  const y = (e.clientY - rect.top) * (420 / rect.height);
  if (Math.hypot(x - ball.x, y - ball.y) <= ball.r) {
    score++;
    document.getElementById("score").textContent = score;
    spawn();
  }
};
document.getElementById("start").onclick = () => {
  score = 0; time = 30;
  document.getElementById("score").textContent = 0;
  document.getElementById("time").textContent = time;
  clearInterval(timer);
  spawn();
  timer = setInterval(() => {
    time--;
    document.getElementById("time").textContent = time;
    if (time <= 0) { clearInterval(timer); ball = null; draw(); alert("时间到！得分 " + score); }
  }, 1000);
};
draw();
` },
    ],
  },
  {
    id: 'chart',
    name: '数据图表页',
    desc: '纯手写 SVG 柱状图，渐变+平均线，无依赖',
    files: [
      { name: 'index.html', content: page('数据图表', `  <main>
    <header>
      <p class="eyebrow">WEEKLY REPORT</p>
      <h1>每周学习时长</h1>
      <p class="sub" id="summary"></p>
    </header>
    <div id="chart"></div>
    <p class="note">改 script.js 里的 data 数组，图表自动重绘。虚线是日均值，悬停柱子看数值。</p>
  </main>`) },
      { name: 'style.css', content: `*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"PingFang SC",sans-serif;background:#f7f7f4;color:#26251e}
main{max-width:760px;margin:0 auto;padding:48px 24px 64px}
.eyebrow{letter-spacing:.22em;font-size:11px;font-weight:700;color:#f54e00;margin:0}
h1{font-size:32px;letter-spacing:-.02em;margin:10px 0 6px}
.sub{color:#5a5852;margin:0 0 24px}
.sub b{color:#26251e}
#chart{background:#fff;border:1px solid #e6e5e0;border-radius:20px;padding:28px 20px 12px;box-shadow:0 12px 40px rgba(38,37,30,.06)}
.note{color:#807d72;font-size:13px;margin-top:16px}
text{font-size:12px;fill:#807d72;font-family:inherit}
.value{font-weight:700;fill:#26251e}
rect.bar{transition:opacity .15s}
rect.bar:hover{opacity:.75}
` },
      { name: 'script.js', content: `const data = [
  { label: "周一", value: 2.5 }, { label: "周二", value: 3 },
  { label: "周三", value: 1.5 }, { label: "周四", value: 4 },
  { label: "周五", value: 3.5 }, { label: "周六", value: 5 },
  { label: "周日", value: 2 },
];

const total = data.reduce((s, d) => s + d.value, 0);
const avg = total / data.length;
const max = Math.max(...data.map((d) => d.value));
const best = data.reduce((a, b) => (b.value > a.value ? b : a));
document.getElementById("summary").innerHTML =
  "本周共 <b>" + total.toFixed(1) + " 小时</b>，日均 <b>" + avg.toFixed(1) +
  " 小时</b>，最投入的是 <b>" + best.label + "</b>。";

const W = 680, H = 340, padL = 44, padR = 16, padT = 36, padB = 40;
const plotW = W - padL - padR, plotH = H - padT - padB;
const yMax = Math.ceil(max * 1.2);
const y = (v) => padT + plotH - (v / yMax) * plotH;
const bw = plotW / data.length;

// 横向网格线 + y 轴刻度
let grid = "";
for (let i = 0; i <= 4; i++) {
  const v = (yMax / 4) * i;
  grid += '<line x1="' + padL + '" y1="' + y(v) + '" x2="' + (W - padR) + '" y2="' + y(v) +
    '" stroke="#efeee8" stroke-width="1"/>' +
    '<text x="' + (padL - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
}

const bars = data.map((d, i) => {
  const x = padL + i * bw + bw * 0.18;
  const w = bw * 0.64;
  const top = y(d.value);
  const isBest = d === best;
  return '<rect class="bar" x="' + x + '" y="' + top + '" width="' + w + '" height="' + (y(0) - top) +
    '" rx="8" fill="url(#grad' + (isBest ? "Hot" : "") + ')"><title>' + d.label + "：" + d.value + ' 小时</title></rect>' +
    '<text class="value" x="' + (x + w / 2) + '" y="' + (top - 10) + '" text-anchor="middle">' + d.value + 'h</text>' +
    '<text x="' + (x + w / 2) + '" y="' + (H - padB + 22) + '" text-anchor="middle">' + d.label + '</text>';
}).join("");

const avgLine =
  '<line x1="' + padL + '" y1="' + y(avg) + '" x2="' + (W - padR) + '" y2="' + y(avg) +
  '" stroke="#26251e" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.55"/>' +
  '<text x="' + (W - padR) + '" y="' + (y(avg) - 8) + '" text-anchor="end">日均 ' + avg.toFixed(1) + 'h</text>';

document.getElementById("chart").innerHTML =
  '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="每周学习时长柱状图">' +
  '<defs>' +
  '<linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">' +
  '<stop offset="0" stop-color="#ff9a5c"/><stop offset="1" stop-color="#f54e00"/></linearGradient>' +
  '<linearGradient id="gradHot" x1="0" y1="0" x2="0" y2="1">' +
  '<stop offset="0" stop-color="#26251e"/><stop offset="1" stop-color="#5a5852"/></linearGradient>' +
  "</defs>" + grid + bars + avgLine + "</svg>";
` },
    ],
  },
  {
    id: 'react',
    name: 'React + Vite 项目',
    desc: 'src/main.tsx + App.tsx，裸导入走 esm.sh，点运行直接预览',
    files: [
      {
        name: 'index.html',
        content: `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>萤火 React 应用</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx">${'</'}script>
  </body>
</html>`,
      },
      {
        name: 'package.json',
        content: `{
  "name": "firefly-react",
  "private": true,
  "type": "module",
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  }
}`,
      },
      {
        name: 'src/main.tsx',
        content: `import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);`,
      },
      {
        name: 'src/App.tsx',
        content: `import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <main className="app">
      <p className="eyebrow">REACT + VITE</p>
      <h1>萤火里跑 React</h1>
      <p className="sub">改 src/App.tsx，点运行就能预览。多文件模块、CSS 导入、npm 裸导入都支持。</p>
      <button onClick={() => setCount((c) => c + 1)}>点了 {count} 次</button>
    </main>
  );
}`,
      },
      {
        name: 'src/index.css',
        content: `body { margin: 0; font-family: system-ui, 'PingFang SC', sans-serif; background: #f7f7f4; color: #26251e; }
.app { max-width: 560px; margin: 12vh auto; padding: 0 24px; text-align: center; }
.eyebrow { letter-spacing: .3em; font-size: 12px; color: #f54e00; font-weight: 700; }
h1 { font-size: 40px; margin: 12px 0; }
.sub { color: #5a5852; line-height: 1.7; }
button { margin-top: 20px; padding: 12px 28px; border: 0; border-radius: 999px; background: #f54e00; color: #fff; font-size: 16px; cursor: pointer; }
button:active { transform: scale(.97); }`,
      },
    ],
  },
  {
    id: 'vue',
    name: 'Vue 3 + Vite 项目',
    desc: 'src/main.ts + App.vue 单文件组件，点运行直接预览',
    files: [
      {
        name: 'index.html',
        content: `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>萤火 Vue 应用</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts">${'</'}script>
  </body>
</html>`,
      },
      {
        name: 'package.json',
        content: `{
  "name": "firefly-vue",
  "private": true,
  "type": "module",
  "dependencies": {
    "vue": "^3.5.13"
  }
}`,
      },
      {
        name: 'src/main.ts',
        content: `import { createApp } from 'vue';
import App from './App.vue';
import './style.css';

createApp(App).mount('#app');`,
      },
      {
        name: 'src/App.vue',
        content: `<script setup lang="ts">
import { ref } from 'vue';
import Counter from './components/Counter.vue';

const title = ref('萤火里跑 Vue');
</script>

<template>
  <main class="app">
    <p class="eyebrow">VUE 3 + VITE</p>
    <h1>{{ title }}</h1>
    <p class="sub">改 src/App.vue，点运行就能预览。script setup、scoped 样式、子组件都支持。</p>
    <Counter />
  </main>
</template>

<style scoped>
.app { max-width: 560px; margin: 12vh auto; padding: 0 24px; text-align: center; }
.eyebrow { letter-spacing: .3em; font-size: 12px; color: #42b883; font-weight: 700; }
h1 { font-size: 40px; margin: 12px 0; }
.sub { color: #5a5852; line-height: 1.7; }
</style>`,
      },
      {
        name: 'src/components/Counter.vue',
        content: `<script setup lang="ts">
import { ref } from 'vue';

const count = ref(0);
</script>

<template>
  <button @click="count++">点了 {{ count }} 次</button>
</template>

<style scoped>
button { margin-top: 20px; padding: 12px 28px; border: 0; border-radius: 999px; background: #42b883; color: #fff; font-size: 16px; cursor: pointer; }
button:active { transform: scale(.97); }
</style>`,
      },
      {
        name: 'src/style.css',
        content: `body { margin: 0; font-family: system-ui, 'PingFang SC', sans-serif; background: #f7f7f4; color: #26251e; }`,
      },
    ],
  },
  {
    id: 'notes',
    name: 'Markdown 笔记',
    desc: '写 Markdown，点运行看排版',
    files: [
      { name: 'README.md', content: `# 我的笔记

## 今天学了什么

- 第一件事
- 第二件事

> 记下来才算学会。

## 代码片段

\`\`\`js
console.log("hello");
\`\`\`

| 项目 | 状态 |
|---|---|
| 阅读 | 进行中 |
| 练习 | 未开始 |
` },
    ],
  },
];

export function templateToFiles(t: ProjectTemplate): Omit<EditorFile, 'id'>[] {
  const now = Date.now();
  return t.files.map((f) => ({
    name: f.name,
    content: f.content,
    language: getLanguageFromFilename(f.name),
    createdAt: now,
    updatedAt: now,
  }));
}
