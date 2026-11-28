# 图片浏览 · 下拉切换

一个极简的静态图库：**顶部下拉框选图，下方立刻换成大图**。配左右箭头、键盘翻页、底部缩略图条，纯 HTML + CSS + 原生 JS，零框架、零 CDN、零构建步骤，直接丢到 GitHub Pages 就能用。

## 效果

- 下拉框列出全部图片（`1. 标题` 形式），选中即切换
- `←` `→` 上一张 / 下一张，`Home` / `End` 跳首尾
- 底部缩略图条：当前张高亮，点击直达
- 图片下方显示标题、尺寸、文件大小、`2 / 3` 计数
- 手机端：下拉框占满一行，图片区 16:10，左右滑动切图
- 图片切换有淡入，切换前预加载，加载中显示转圈
- URL 记录 `?i=2`，可分享某一张；`?i=3` 或 `?img=slug` 都能用

## 目录结构

```
├── index.html
├── .nojekyll             让 GitHub Pages 跳过 Jekyll
├── assets/
│   ├── css/style.css
│   └── js/app.js
├── data/
│   ├── images.json       图片清单（唯一数据源）
│   └── images.js         同一份清单的脚本版，file:// 直接打开时兜底
└── images/
    ├── *.png             原图
    └── thumbs/*.jpg      缩略图（720px 宽）
```

## 怎么加图片

1. 新截图丢进 `D:\新建文件夹\图片`
2. 在 `tools/build_assets.ps1` 顶部的 `$plan` 里加一行（文件名、slug、标题、分组、备注）
3. 运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\build_assets.ps1
```

脚本会复制原图、生成 720px 缩略图、重写 `data/images.json` 和 `data/images.js`。
提交推送后 Pages 自动更新。

## 本地预览

```powershell
python -m http.server 8138 --directory site-a
# 打开 http://127.0.0.1:8138/
```

## 部署到 GitHub Pages

1. 把本目录内容推到仓库 `main` 分支根目录
2. **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **main**，Folder: **/ (root)**
3. 1～2 分钟后访问 `https://<用户名>.github.io/<仓库名>/`

## 许可

页面代码可自由使用；图片内容按原出处授权。
