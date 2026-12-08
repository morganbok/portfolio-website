# 莫庚 · BOK GENG — AI 视觉内容创作与动态影像作品集

基于 **Vite + Lenis + 原生 Canvas** 构建的个人作品集网站，采用 241 帧 1080p WebP 序列帧实现苹果官网同款无卡顿滚动正放 / 倒退体验，并整合三案例五段式导演画中画（PiP）审片窗、真实 MG / DIVTOP 静态展示与莲花 / 懂车帝静音循环商业短片。

## 数据与案例维护

所有文案、中英文翻译、三案例五段式结构、经历与工具栈均集中在：
- `src/data/resume.js`
- 静态案例图片与海报位于 `public/cases/`，静音循环视频位于 `public/videos/`。

## 本地开发与构建

```bash
npm install
npm run dev      # 本地预览（http://127.0.0.1:5173）
npm run build    # 生成生产包到 dist/
npm run preview  # 本地预览生产包
```

## GitHub Pages 自动部署

仓库已内置 `.github/workflows/deploy.yml`：
- 推送到 `main` 分支后自动执行 `npm ci && npm run build` 并将 `dist/` 部署至：
  `https://morganbok.github.io/portfolio-website/`
