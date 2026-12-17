# 武康大楼 · WUKANG MANSION

**让一万个字符，落成一座船形的楼。**

一个全屏的生成式线描交互网页：初始是缓缓聚散的 WebGL 字符场，轻触屏幕后，暖色光圈从指尖晕开，字符退场；一座由弧线、壳面与细线勾勒的武康大楼在水面上逐渐成形，之后可以轻触水面，泛起涟漪。

> **单文件上线**：根目录的 [`index.html`](index.html) 已经把全部 JS、CSS、SVG 与图标内联在一个文件里（约 397 KB）。把这个文件上传到 GitHub 并开启 Pages 就能访问，**不需要构建，也不依赖 CDN、外链图片或在线字体**；直接双击打开也可以离线运行。

![武康大楼完成态](screenshots/final.webp)

## 画面

| 初始字符场 | 光圈展开中 | 线描完成 |
| :---: | :---: | :---: |
| ![初始界面](screenshots/idle.webp) | ![展开过程](screenshots/reveal.webp) | ![完成态](screenshots/final.webp) |

轻触水面会激起细线涟漪：

![触水涟漪](screenshots/ripple.webp)

手机竖屏：

<p align="center">
  <img src="screenshots/mobile-idle.webp" width="260" alt="手机初始界面" />
  <img src="screenshots/mobile-final.webp" width="260" alt="手机完成态" />
</p>

## 上传到 GitHub

仓库已经整理好，可以直接作为 GitHub 仓库上传。页面上线只需要根目录的 `index.html`，其余文件用于说明、预览和后续修改。

### 方式一：网页上传（最简单）

1. 在 GitHub 新建一个仓库（例如 `wukang-mansion`），勾选 **Public**。
2. 进入仓库，点击 **Add file → Upload files**，把本文件夹里的全部内容拖进去（**至少包含 `index.html`**；隐藏文件 `.nojekyll` 可一并上传），提交。
3. 打开仓库的 **Settings → Pages**。
4. **Build and deployment → Source** 选择 **Deploy from a branch**；**Branch** 选择 **`main`**，目录选择 **`/ (root)`**，点击 **Save**。
5. 等待约 1 分钟，访问：

   ```text
   https://<你的 GitHub 用户名>.github.io/<仓库名>/
   ```

> 如果仓库名就是 `<用户名>.github.io`，页面地址则是 `https://<用户名>.github.io/`。
> 页面入口文件名必须是小写的 `index.html`，并放在仓库根目录。

### 方式二：命令行上传

在 GitHub 新建空仓库后，在本文件夹中执行：

```bash
git init -b main
git add .
git commit -m "feat: Wukang Mansion interactive page"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

推送完成后，仍然在仓库的 **Settings → Pages** 中选择 `main` / `/ (root)` 即可。`.nojekyll` 已随仓库提供，用于跳过 Jekyll 处理、加快静态页部署。

## 交互

| 操作 | 效果 |
| --- | --- |
| 初始界面轻触 / 点击任意位置 | 以触点为圆心展开暖色光圈，字符场退场，线描建筑开始生长 |
| 初始界面划动 / 移动鼠标 | 字符场中的字符随触点聚散、留下墨迹 |
| 初始界面点按 | 激起字符波 |
| 初始界面按 `Enter` / `Space` | 等同于点按屏幕中心入画 |
| 完成态轻触 / 点击水面 | 生成一组同心椭圆涟漪 |
| 完成态按住拖动 | 沿轨迹连续激起涟漪 |
| 右上角全屏按钮 / `F` | 进入或退出浏览器全屏 |
| 右上角重置按钮 / `R` | 回到初始字符场 |

页面本身按 `100dvh × 100vw` 全屏布局，同时适配竖屏手机和横屏桌面。系统开启“减少动态效果”（`prefers-reduced-motion`）时，会跳过字符场循环与入场绘制，直接显示静态成品，同时关闭触水涟漪。

完成态入场、线描生长与装饰浮尘由 SVG 描边动画和 CSS 动画完成；整座建筑由 `pathLength="1"` 的路径逐段画出，不依赖任何位图素材。

## 本地查看与修改

### 直接查看成品

双击根目录的 `index.html`，或用任意静态服务器：

```bash
npx serve .
```

### 修改源码

完整源码在 [`source/`](source/) 中，是一个 Vite + React + TypeScript + Tailwind CSS 的开源项目结构（shadcn 布局）。

```bash
cd source
pnpm install
pnpm dev          # 本地开发，默认 http://localhost:5173
pnpm typecheck    # TypeScript 检查
pnpm build        # 常规构建，输出到 source/dist
pnpm build:site   # 构建单文件成品，并覆盖根目录的 index.html
```

`pnpm build:site` 的流程是：先执行 `vite build`，再用 `source/scripts/build-site.mjs` 把打包后的 JS 和 CSS 内联进 HTML，并同步写入根目录 `index.html`。因此修改源码后，只需重新运行这一条命令，然后提交更新后的根目录 `index.html`。

## 目录结构

```text
.
├─ index.html                 单文件成品（GitHub Pages 入口）
├─ README.md
├─ .gitignore
├─ .nojekyll                  GitHub Pages 跳过 Jekyll
├─ screenshots/               README 预览图（WebP）
└─ source/                    可编辑源码
   ├─ index.html              Vite 开发入口
   ├─ package.json
   ├─ pnpm-lock.yaml
   ├─ components.json         shadcn 配置
   ├─ vite.config.ts
   ├─ tsconfig*.json
   ├─ scripts/
   │  └─ build-site.mjs       将构建产物内联为单文件
   └─ src/
      ├─ main.tsx
      ├─ App.tsx              交互状态、光圈入场、标题与全屏控制
      ├─ index.css            Tailwind 主题、动画、reduced-motion
      ├─ components/
      │  ├─ ui/
      │  │  └─ backgrounds-glyph.tsx   WebGL 字符场组件
      │  └─ WukangScene.tsx   武康大楼 SVG 线描、倒影、水波、涟漪
      ├─ lib/
      │  ├─ geometry.ts       平滑曲线与山脊填充工具
      │  └─ utils.ts          cn()（clsx + tailwind-merge）
      └─ hooks/
         └─ use-media-query.ts
```

## 技术栈

- Vite 8 + React 19 + TypeScript 6（strict）
- Tailwind CSS v4（`@tailwindcss/vite`）+ shadcn 项目约定
- `motion`（字符场的 `frame` 循环与波生命周期）
- `@animate-ui/react`（`ReducedMotionConfig`、`useShouldReduceMotion`、`usePageVisible`）
- `lucide-react`（全屏、重置图标）

## 关于字符场组件

`source/src/components/ui/backgrounds-glyph.tsx` 保留了题目中 `GlyphBackground` 的 WebGL shader、字符 atlas、字符波与 hover trail 逻辑，WebGL 中生成字符云与墨迹，再由 Canvas 上的波环叠加形状。为了接入 shadcn 项目，做了两处小改动：

- 将原来的 `import { cn } from "cn"` 改为 shadcn 约定的 `import { cn } from "@/lib/utils"`；
- 增加可选 props `rest`、`haze`、`hoverInk`（默认仍为原组件的 `0`、`0.1`、`0.3`），便于让字符墨色与暖纸背景协调。

`source/` 中已包含 `src/lib/utils.ts` 的 `cn()` 实现（`clsx` + `tailwind-merge`）。如果要单独复用这个组件，安装 `motion`、`@animate-ui/react`、`react`、`lucide-react`，并确保 Tailwind v4、TypeScript、`@/*` 路径别名及 `@/lib/utils` 已就绪即可。

视觉参考图仅用于离线对照，没有打进页面或本仓库；页面没有任何外部图片与字体请求。浏览器需要支持 WebGL 才能显示初始字符场；不支持 WebGL 时仍可点击进入 SVG 成品画面。

## 浏览器支持与验证

- 1440×900 桌面：初始、光圈展开、线描完成、触水涟漪、重置、全屏均实测通过；
- 390×844 @ 2x 手机：触摸入场、手机竖屏构图与全屏布局均已实测；
- `prefers-reduced-motion` 静态成品模式已验证；
- `pnpm typecheck`、`pnpm build`、`pnpm build:site` 均通过；
- 单文件 `index.html` 经静态检查确认无外部脚本、样式表或资源路径引用。

## 许可

本仓库暂未附带开源许可证。如果计划公开长期维护，请按需要添加 `LICENSE`（例如 MIT）；如使用了第三方组件或素材，请遵循其各自的许可条款。
