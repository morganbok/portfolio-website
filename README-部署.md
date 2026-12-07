# Morgan Bok — AI Visual & Motion Portfolio (4K Scroll Sequence + Director PiP Monitor)

基于 **Vite + Lenis + 原生 Canvas** 构建的电影级个人作品集网站，通过 241 帧 1080p WebP 序列帧实现苹果官网同款无卡顿滚动正放 / 倒退体验，并融合了低饱和灰雾粒子、35mm 微胶片颗粒、2.39:1 宽银幕开场拉幕、光学取景器光标、可拖拽导演画中画（PiP）监视弹窗与默认静音的 Web Audio 光学微音效。

## 数据维护

所有文案、中英文翻译、项目档案（含预留 `16:9` `media` 媒体位）、AI 模型矩阵及联系信息均集中在：
- `src/data/resume.js`

## 本地开发与构建

```bash
npm install
npm run dev      # 本地预览（http://127.0.0.1:5173）
npm run build    # 生成生产包到 dist/
npm run preview  # 本地预览生产包
```

## GitHub Pages 自动部署

仓库已内置 `.github/workflows/deploy.yml`：
- 推送到 `main` 分支后自动执行 `npm ci && npm run build` 并将 `dist/` 部署至 GitHub Pages。
- 请在 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**，发布地址：
  `https://morganbok.github.io/portfolio-website/`

## 部署到 Cloudflare Pages / Vercel

构建配置兼容任意根目录托管平台（`base: "./"`）：
- **Build command**: `npm run build`
- **Build output directory**: `dist`
