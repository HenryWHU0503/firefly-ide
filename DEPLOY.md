# 萤火 Firefly 自有服务器部署方案

适用：把 萤火 部署到自己的服务器，用 `ide.henry.city`（或任意子域名）访问。
前提：服务器已有 nginx（你的 henry.city 就是 nginx），域名 DNS 能自己加解析。
原理：萤火 是纯前端静态站，**不需要 Node、不需要数据库、不需要后端**，把构建产物 `dist/` 放到 nginx 目录里就行。用户的文件存在各自浏览器 localStorage，GitHub 导入走 GitHub 公开 API，分享预览链接把项目编码在 URL 里——服务器只发静态文件。

---

## 方案一：上传 dist（推荐，最简单）

适合：不想在服务器装 Node，每次更新传一个压缩包。

### 1. 本地构建

```bash
cd mobile-ide
npm install
npm run build      # 产物在 dist/
```

或者直接用我给你的 `mobile-ide-dist.zip`，解压即是 dist 内容。

### 2. DNS 加解析

在域名服务商处给 `henry.city` 加一条 A 记录：

| 主机记录 | 类型 | 记录值 |
|---|---|---|
| ide | A | 你的服务器公网 IP |

等几分钟生效后 `ping ide.henry.city` 能通即可。如果服务器在国内且域名已备案，子域名不用单独备案。

### 3. 上传到服务器

```bash
# 本地执行（把 user@server 换成你的）
scp mobile-ide-dist.zip user@server:/tmp/
ssh user@server
sudo mkdir -p /var/www/mobile-ide
sudo unzip -o /tmp/mobile-ide-dist.zip -d /var/www/mobile-ide
sudo chown -R www-data:www-data /var/www/mobile-ide   # 宝塔用户是 www:www
```

用宝塔面板的话：文件管理里建目录 `/www/wwwroot/ide.henry.city`，上传 zip 解压到该目录。

### 4. nginx 配置

命令行版：新建 `/etc/nginx/sites-available/mobile-ide`（宝塔在「网站 → 添加站点」填域名 `ide.henry.city`、根目录选上面的目录，然后把下面 location 部分粘进站点配置）：

```nginx
server {
    listen 80;
    server_name ide.henry.city;
    root /var/www/mobile-ide;
    index index.html;

    # 静态资源长缓存（文件名带 hash，更新自动换名）
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # 入口和 Service Worker 不缓存，保证更新立刻生效
    location = /index.html {
        add_header Cache-Control "no-cache";
    }
    location = /sw.js {
        add_header Cache-Control "no-cache";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;
}
```

启用并重载：

```bash
sudo ln -s /etc/nginx/sites-available/mobile-ide /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 5. HTTPS（必须，PWA 和剪贴板 API 都要求安全上下文）

命令行版用 certbot：

```bash
sudo apt install certbot python3-certbot-nginx   # Debian/Ubuntu
sudo certbot --nginx -d ide.henry.city
```

certbot 会自动改 nginx 配置加 443 并设置自动续期。宝塔版：站点设置 → SSL → Let's Encrypt → 申请，勾选「强制 HTTPS」。

### 6. 验证清单

- [ ] `https://ide.henry.city` 打开，默认三文件项目正常显示
- [ ] 点「运行」，预览里标题是蓝色的（style.css 注入成功），点按钮有弹窗
- [ ] 控制台能看到 `Hello from 萤火`
- [ ] GitHub 导入任意公开仓库成功（需要浏览器能访问 api.github.com）
- [ ] 分享链接复制后新窗口打开能预览
- [ ] 手机浏览器打开，键盘弹起时底部符号栏不被遮挡；「添加到主屏幕」后能离线打开
- [ ] `/product.html` 介绍页能打开

---

## 方案二：服务器上 git 拉取构建（适合频繁更新）

服务器装 Node 20+ 后：

```bash
# 首次
cd /var/www
git clone https://github.com/HenryWHU0503/firefly-ide.git
cd mobile-ide
npm install
npm run build
# nginx root 指向 /var/www/mobile-ide/dist，其余配置同方案一

# 以后每次更新
cd /var/www/mobile-ide
git pull
npm install        # 依赖有变时
npm run build
```

注意：当前升级版代码还在本地分支 `ide-upgrade-2026-12-29`，没推 GitHub。走这个方案前先把代码推上去（或用 bundle 在服务器上拉）。

## 更新与回滚

- **更新**：新 dist 覆盖旧目录即可。`index.html` 不缓存、assets 带 hash，用户刷新就是新版；Service Worker 会在下次访问时更新缓存。
- **回滚**：覆盖前把旧目录改名备份 `mv mobile-ide mobile-ide.bak-$(date +%F)`，出问题改回来并 reload nginx。
- **注意**：不要只传一半文件。index.html 引用的 assets 文件名每次构建都变，漏传会导致白屏——整包覆盖最稳。

## 常见问题

| 现象 | 原因与处理 |
|---|---|
| 打开白屏，控制台 404 assets | dist 没传全或 nginx root 指错目录，检查 root 下直接有 index.html 和 assets/ |
| 更新后还是旧版 | index.html 被缓存：确认配置里 `location = /index.html` 的 no-cache 生效，强刷一次 |
| 分享链接打开是编辑器不是预览 | 链接被聊天软件截断了（# 后面丢了），重新复制完整链接 |
| GitHub 导入报限流 | 免登录 API 每 IP 每小时 60 次，等一小时或换网络；不是服务器问题 |
| 预览里图片裂了 | 导入只拉文本文件，本地图片没进来；把图片换成 CDN 链接 |
| 手机上装不了 PWA | 必须 HTTPS 且证书有效；检查 manifest.webmanifest 能正常访问 |

## 安全说明

- 预览 iframe 已沙箱隔离（无 allow-same-origin），预览里的代码读不到编辑器里存的项目。
- 服务器上没有任何用户数据，不用做备份；用户项目在各自浏览器里，提醒重要代码导出 ZIP。
- nginx 可选加安全头：`add_header X-Content-Type-Options nosniff;` 和 `add_header Referrer-Policy no-referrer;`。注意不要加会挡住 iframe 预览的 `X-Frame-Options: DENY` 在同站路径上——预览是 srcDoc，不受影响，但分享页同理，一般不加最省事。
