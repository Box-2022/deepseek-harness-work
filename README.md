# 雨夜のコンビニ — Rainy Corner

A self-contained Three.js diorama of a Japanese convenience-store street corner on a rainy night.

## Open

Open `rainy-convenience-store.html` directly in a desktop browser. It is a single offline file: Three.js, OrbitControls, textures, shaders, and the scene code are all embedded.

## Interaction

### Diorama view
- Drag: free 360° horizontal and 360° vertical orbit (including underside views)
- Mouse wheel / pinch: zoom in and out
- Interacting during the opening animation immediately hands camera control to you
- `R`: replay the building assembly animation

### First-person store visit
- Press `F` or double-click the scene to walk through the automatic doors into the store
- Move: `WASD` or arrow keys, hold `Shift` to walk faster
- Look: mouse (pointer lock), or click-and-drag if pointer lock is unavailable
- Press `F` or `Esc` to leave first-person mode and return to the diorama view

There is no on-screen UI. The opening animation assembles the square display base, pavement, store shell, interior, signage, rain, and street furniture in staged layers.

## Build from source

The source version is served by any static HTTP server from this folder.

```powershell
python server.py
# then open http://127.0.0.1:8123/index.html
```

Rebuild the single-file version:

```powershell
python build_single.py
```

# 雨夜便利店 — Rainy Corner

一个自包含的 Three.js 微缩场景，呈现雨夜中的日本便利店街角。

## 打开

直接在桌面浏览器中打开 `rainy-convenience-store.html`。这是一个独立的离线文件：Three.js、OrbitControls、纹理、着色器以及场景代码均已内嵌。

## 交互

### 微缩场景视图

- 拖动：可自由进行 360° 水平旋转和 360° 垂直旋转（包括从下方查看）
- 鼠标滚轮 / 双指捏合：放大和缩小
- 在开场动画期间进行交互，会立即将相机控制权交给你
- `R`：重新播放建筑组装动画

### 第一人称进店体验

- 按 `F` 或双击场景，即可穿过自动门进入店内
- 移动：使用 `WASD` 或方向键，按住 `Shift` 可加快行走速度
- 查看：使用鼠标（锁定指针），若无法锁定指针，则可通过点击并拖动来查看
- 按 `F` 或 `Esc` 可退出第一人称模式，返回微缩场景视图

界面上没有 UI。开场动画会分阶段逐层组装方形展示底座、路面、店铺外壳、内部、招牌、雨水和街道设施。

## 从源代码构建

源代码版本可通过本文件夹中的任意静态 HTTP 服务器提供。

```powershell
python server.py
# 然后打开 http://127.0.0.1:8123/index.html
```
```

重新构建单文件版本：

```powershell
python build_single.py
```
