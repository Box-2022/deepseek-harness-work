# 雨夜のコンビニ — Rainy Corner · Sculta Edition

![雨夜便利店街角](docs/screenshot-corner.png)

用 **Sculta-Pipe** 从零重建的雨夜日本便利店街角。模型不再是手写的 4000 行 Three.js 几何代码，而是 9 个可读、可参数化的 `.sculta` 模块：Sculta 负责全部几何、布尔、材质与立体字，严格通过水密性校验后导出为一份 GLB 场景；Three.js 只负责把它点亮。

- **291 个命名实体零件**（全部 `WT=ok NM=0 B=0`，严苛模式校验通过）、**430 个实例**、约 **96,000 三角面**（含 430 个实例）
- 街角 / 正面 / 俯视三个机位，自动环绕、雨势切换、**四段 CC0 实地录音叠成的雨声（随雨势渐变）**、开场「组装」动画重播、全屏
- **第一视角入店**：靠近时自动滑开的双扇门、可在店内行走的碰撞边界、轻微的步行起伏与手机/触屏摇杆；靠近店面时店内灯光与 bloom 自动收敛，货架商品不再被高光淹没
- 新的界面、新的运镜、程序化雨丝（屋顶/雨棚溅水、檐口流水）、体积感 bloom 与暖冷对照的夜景灯光；路面分「表面湿润」和「路面积水」两层随雨势和时间演化：细雨只会让路面缓慢变湿（发暗、起高光），不产生积水；中雨先打湿路面，随后逐个灌满所有水洼（原暴雨效果）；暴雨湿透路面并把水洼向外大幅扩张，形成更大的水面和更密的水圈。切换雨势时雨滴、溅水、路面和水洼都平滑过渡，不会突变
- 所有导出一键重建：GLB、STL、3MF、STEP、SVG 蓝图、Sculta 预览图

![第一视角入店，双扇玻璃门正在滑开](docs/screenshot-walk.png)
![第一视角在货架前，商品在柔和灯光下清晰可辨](docs/screenshot-walk-interior.png)
![手机竖屏第一视角：右上角是蜜柑卡片，左下角是移动摇杆，右侧是拿起 / 放回按钮](docs/screenshot-walk-mobile.png)
![正面视角：雨丝落在屋顶和雨棚上，檐口流下成串的雨水，中雨的街面带着积水反光](docs/screenshot-front.png)

## 脆皮捏捏 · 货架上的 44 件

捏捏不再是单独页面，而是住进了店里：走进「雨夜のコンビニ」，四组货架上的旧商品换成了 **44 款「脆皮捏捏」**。后 20 款是照着购物网站上常见的仿真食物慢回弹捏捏款式做的（吐司、可颂、饭团、章鱼小丸子、纸杯蛋糕、华夫饼、西瓜切片、菠萝、香蕉、牛油果、双樱桃、南瓜、茄子、蘑菇、青甜椒、西兰花、珍珠奶茶、脆皮雪糕、屋顶盒鲜橙汁、椰青），和原有的 24 款一起摆满四组货架：

- **捏捏果园（11 款）**：蜜柑、蜜桃、草莓、葡萄串、青苹果、柠檬、西瓜切片、小菠萝、香蕉、牛油果、双樱桃
- **捏捏菜园（11 款）**：番茄、奶油生菜、水果黄瓜、胡萝卜、紫皮洋葱、甜玉米、小南瓜、紫茄子、褐蘑菇、青甜椒、西兰花
- **捏捏甜品屋（12 款）**：草莓奶油杯、月见布丁、奶油夹心面包、草莓糖霜甜甜圈、葡式蛋挞、抹茶大福、黄油吐司、焦糖可颂、三角饭团、章鱼小丸子、草莓纸杯蛋糕、枫糖华夫饼
- **捏捏冰饮（10 款）**：蜜桃汽水罐、海盐苏打、抹茶牛奶、星屑冰咖啡、草莓气泡水、乳酸菌小饮、珍珠奶茶、脆皮雪糕、鲜橙果汁、椰青

同一款会在货架上摆几份，四组货架共 **122 件**、覆盖全部 44 款（每个货架位按顺序轮排，保证每款至少上架一次）；货架牌换成了「捏捏果园 / 捏捏菜园 / 捏捏甜品屋 / 捏捏冰饮」。甜品柜原本盖着一块发光的玻璃盖板、把甜点全挡在下面，这次顺手把盖板挪走，12 款甜点改成摆在敞口的冷藏托盘里，走到甜品屋就能直接看到。

- 第一视角走到货架前，准星对准即可按左键拿起；拿起后光标会释放出来（点空白处拖动仍是转视角）。**点住商品上想捏的位置**再按住蓄力、松手，壳就从指下的那一点碎开：破口是带直线折边的碎壳边、带浅色脆壳内缘，每次裂开还会崩下 2–3 片翘起的脆壳小片粘在露出来的软泥上（跟着软泥一起被揉、被卷，壳全剥光后仍粘在软泥和流心表面），逐次点别处会把洞连成片、剥下壳片碎屑并放出清脆剥落声；**按住商品拖动可以把商品在手里转起来**（左右 360°、上下翻到顶和底），哪一面还剩脆皮就转过来继续点，剥到脆度 10% 以下就进入可丢弃状态（壳还在，剩余脆皮照样能继续点碎），剥到 0% 则脆壳全部消失、只剩软泥裹着流心。每款商品从外到内都是三层：**脆壳 → 软泥 → 流心**。掀开脆壳以后露出来的不是光滑的椭圆球，而是紧贴壳内侧的哑光软泥——带揉捏颗粒、表面有疙瘩，像橡皮泥一样按哪凹哪、松手回弹；点住露出来的软泥按住揉，蓄力过半后指下会被揉开一个毛边小开口，最里层那款商品自己的流心（果汁果肉、奶油、蛋奶、汽水……）就顺着开口涌上来，在软泥上露出一小窗油亮的流心，继续按住开口还会扩大；想换地方就点软泥别处，再揉开第二个口。点到露出来的流心按住揉，流心会凹下去再弹回并挤出几滴。每件商品有自己的薄壳厚度、硬度、手感和 44 款图鉴条目；还剩脆皮的壳按 `E` 能放回货架，破洞和揉开的软泥口都会留在上面。
- 壳还完整时，按 `E` / 右键放回原处。**脆度降到 10% 左右就可以丢**（不必把外圈脆皮全部剥光）：按 `G`、右键、或点界面上的「丢掉」按钮，站在原地就能把商品**抛进门口的脆屑回收桶**——先向后上方蓄力一摆，再沿抛物线翻滚着飞过去，缩小落入桶口时桶会晃一下并发出入桶声，1.5 秒后该位置补上一件新的；靠近时也可以直接把鼠标点到桶上左键丢。拿着还没到阈值的商品按 `G` 会被拒绝并提示「捏到 10% 以下就能丢了」；10% 以下按 `E` 也变成丢弃，`putBack` 会拒绝并提示直接扔掉。
- 右上角「脆度」实时显示还剩多少脆皮（按壳面实际被啃掉的面积采样计算，不是估值）；蓄力条的金色区间会触发「咔——」的黄金脆响，2.6 秒内连续捏同一个会叠连击；不到 4.5% 的极短轻触不结算。
- 脆度归零时外壳裂开、露出软泥，并从破口溅出对应商品的内里：蜜柑橘汁带籽、番茄汁、草莓 / 甜甜圈果酱、奶油杯 / 夹心面包 / 大福的奶油、布丁 / 蛋挞的蛋奶、汽水的气泡、抹茶牛奶的奶液……剥光后整颗就是软泥裹着流心：可以继续把软泥揉开、揉出更多流心，流心被揉时会再挤出一股夹心，破掉的商品流心也会从小口往外渗。
- **流油效果（参照「流油青壳蛋」捏捏视频提炼）**：软泥被揉开的地方会渗出油渍片——流心同色、带高光、半透明，贴着软泥表面随软泥一起变形；每揉一次流心，软泥的粗糙度、清漆和颜色都会变一点（越揉越油亮、颜色越深，油从 0 到 1 最多十来次揉满）；揉流心时会额外挤出更粘稠的大颗油滴，油滴落到地上会摊成一片片油洼并持久留在原地，越滴越大（落在同一处会合并摊开，约半分钟后慢慢缩掉）。
- **手指画圈，把夹心卷起来**：脆皮剥光后，在软泥上**画圈拖动**（和直线拖动旋转商品区分：转够约 35° 就进入卷泥，直线拖动仍是旋转）——软泥和流心会顺着螺旋卷起来：表面隆起一圈圈螺旋脊并向中间收成一根翘起的**泥尖**，同时沿螺旋线开出一串细长的流心窗（夹心像被卷进面团里），越转越紧，约 1.5 圈卷满。卷满后提示变成「戳戳刚卷起来的泥尖」：戳泥尖（按住）会凹下去，松手**慢慢回弹**（卷过的软泥比没卷时更软、回弹更慢），再转圈也不会散开。拖商品直线拖动仍可旋转看背面。
- 右上角是当前商品的「脆度 / 裂纹 / 连击」卡片、内里说明和 44 款图鉴进度；左上角记录已发现与已捏坏。进度存在 `localStorage`（`hoshi-crisp-lab-v2`）。触屏界面会多出「按住捏 / 放回」按钮与「丢掉」动作。脆响、裂壳、揉软芯的音效由 Web Audio 现场合成；没有图片或音频文件。
- 44 款捏捏的表面是一套程序化的「暖甜点 × 微距写实」材质：11 张共享的细节贴图（油胞、绒毛、水珠、酥粒、拉丝、叶脉、柑橘皮、桃绒、莓籽、条纹、玉米粒）分别驱动凹凸、粗糙度与色斑；外壳按 8 类材质（蜡质柑橘、亮面浆果、绒毛与纸皮、叶片、烘焙、糖霜、金属罐、冷饮瓶）分配清漆、sheen 与粗糙度。凑近或拿在手里能看到油胞、桃绒、面包酥粒和草莓籽，而不是一层平涂色。
- 玩法拆解、数值与资料来源：[`docs/crispy-squishy-analysis.md`](docs/crispy-squishy-analysis.md)

![第一视角对准捏捏果园：货架上摆着 44 款脆皮捏捏，右上角是当前商品卡片](docs/screenshot-crisp-shop.png)
![蜜柑被捏碎：橘汁、果肉籽和碎壳一起溅开](docs/screenshot-crisp-broken.png)
![草莓奶油杯被捏碎：奶油、草莓果肉和碎壳炸开，卡片显示内里是草莓奶油](docs/screenshot-crisp-cream.png)

## 打开

**macOS：双击 [`start.command`](start.command)** —— 它会启动本地服务器并自动打开浏览器。终端窗口保持打开即服务器在运行，`Ctrl+C` 或关闭窗口即停止。

也可以手动：

```bash
python3 server.py
# http://127.0.0.1:8123
```

或者用任意静态服务器从项目根目录提供文件。浏览器禁止 `file://` 页面加载 ES Module 与本地 GLB，所以 `index.html` 不能直接双击打开。

### 操作

| 操作 | 说明 |
| --- | --- |
| 拖拽 | 环绕；滚轮 / 双指捏合缩放 |
| 双击场景 | 回到街角机位 |
| `1` `2` `3` | 街角 / 正面 / 俯视 |
| 空格 | 开关自动环绕 |
| `R` | 雨势：细雨 → 中雨 → 暴雨 |
| `M` | 雨声：开 / 关（切换雨势时，雨声也会同步变化） |
| `A` | 重播开场组装动画 |
| `F` | 全屏 |
| `V` | 进入 / 离开第一视角（也可点控制条的「入店」） |

底部控制条提供同样的按钮。手机竖屏下相机会自动拉远镜头，尽量把整块地台收进竖屏；`prefers-reduced-motion` 下停用自动环绕和开启动画。

第一视角下：`W` `A` `S` `D` 或方向键移动，`Shift` 快走，拖动画面或使用鼠标环顾，`Esc` 或 `V` 离开。桌面端进入时会尝试锁定鼠标（按 `Esc` 释放并返回）；手机或触屏设备（含触屏笔记本）进入后左下角会出现带方向标记的移动摇杆，按住并拖动即可行走，另一根手指拖动屏幕环顾。走近店门时两扇门会自动向两侧滑开，收银台、货架、冷柜等障碍都有碰撞，不能穿过。靠近店面时店内暖光、自发光材质与 bloom 会随距离柔和收敛，走进货架之间时商品颜色仍然清楚；后退离开或退回街角视角后恢复原来的展示亮度。`R` 雨势、`M` 雨声、`F` 全屏在第一视角下同样有效。切换雨势时，屋顶与雨棚的溅水、檐口流下的雨水会平滑变化；路面则分两层慢慢变化：细雨让路面逐渐变湿发暗、高光变亮，但不会积水；中雨在路面湿润后把低洼处的水洼逐个灌满；暴雨把水洼继续向外扩张成更大的水面，整条街更暗更亮，水圈更密。雨势减弱时积水按地面下渗和排水慢慢回落，水洼随之缩小、消失，路面则保持一段时间的潮湿后才缓慢变干。

雨声默认开启：页面加载后会立刻尝试发声；如果浏览器拦截自动播放，画面下方会出现「点击任意处，开启雨声」的提示，任意一次点击或按键后马上恢复。

### URL 参数（方便截图和分享）

| 参数 | 效果 |
| --- | --- |
| `?view=corner\|front\|top` | 初始机位 |
| `?rain=0\|1\|2` | 初始雨量（细 / 中 / 暴） |
| `?sound=0\|1` | 初始雨声开关（默认开；被浏览器拦截时，点击任意处继续） |
| `?walk=1` | 直接以第一视角开始（不锁定鼠标，方便测试或截图） |
| `?still=1` | 直接落到静止的街角画面（无开场运镜、无自动环绕、无组装动画） |
| `?noanim=1` | 只跳过组装动画 |
| `?ui=0` | 隐藏全部界面文字与控制条 |

## 重新构建

需要 [Sculta](https://github.com/wrong-nebula/sculta) 0.4.7（`sculta-3d` npm 包）。查看器本身不需要构建。

```bash
npm install -g sculta-3d@0.4.7   # 或者交给 build.py 通过 npx 自动使用
python3 build.py
```

`build.py` 做两件事：

1. 把 `src/sculta/*.sculta` 按文件名顺序拼成 [`dist/rainy-corner.sculta`](dist/rainy-corner.sculta)（约 105 KB 的单文件模型源）。
2. 调用  

   ```bash
   sculta eval --strict --scene \
     --out dist/rainy-corner.glb --out dist/rainy-corner.stl \
     --out dist/rainy-corner.3mf --out dist/rainy-corner.step \
     --render dist/preview.png --draw dist/blueprint.svg --view iso --size 1600 \
     dist/rainy-corner.sculta
   ```

一次约 1.3 秒，输出：

| 文件 | 内容 |
| --- | --- |
| [`dist/rainy-corner.glb`](dist/rainy-corner.glb) | 查看器读取的 glTF 2.0 多节点场景（Y 轴向上，含 PBR 材质、实例与灯光用自发光） |
| [`dist/rainy-corner.stl`](dist/rainy-corner.stl) | 合并网格，可直接切片打印 |
| [`dist/rainy-corner.3mf`](dist/rainy-corner.3mf) | 保留零件划分的 3MF 场景 |
| [`dist/rainy-corner.step`](dist/rainy-corner.step) | 解析 B-Rep 的 AP214 CAD 文件 |
| [`dist/preview.png`](dist/preview.png) / [`dist/blueprint.svg`](dist/blueprint.svg) | Sculta 原生 iso 预览 / 1200×900 三视图蓝图 |

想用别的 Sculta 可执行文件：`SCULTA_BIN=/path/to/sculta python3 build.py`。

## 模型源

`src/sculta/` 里是全部手写造型，Sculta-Pipe 语法、Z 轴向上（X 向东、Y 向南、Z 向上）：

| 模块 | 内容 |
| --- | --- |
| [`00_palette.sculta`](src/sculta/00_palette.sculta) | 调色板、`T()` / `CY()` 坐标换算辅助函数、店铺包络常量 |
| [`10_base.sculta`](src/sculta/10_base.sculta) | 展示底座、铭牌、地面基础 |
| [`20_street.sculta`](src/sculta/20_street.sculta) | 路面、斑马线、路缘、人行道、停车位、井盖、水洼 |
| [`30_store_shell.sculta`](src/sculta/30_store_shell.sculta) | 店体结构、招牌、雨棚、窗框、玻璃、屋面设备、正门 |
| [`40_interior.sculta`](src/sculta/40_interior.sculta) | 吊顶灯带、货架、冷柜、岛柜、收银台、杂志架、ATM、悬挂牌、商品实例 |
| [`50_props_a.sculta`](src/sculta/50_props_a.sculta) | 后方民宅、小巷、围墙、树篱 |
| [`51_utilities.sculta`](src/sculta/51_utilities.sculta) | 电线杆、变压器、架空电线、路灯、立柱招牌 |
| [`52_street_furniture.sculta`](src/sculta/52_street_furniture.sculta) | 自动贩卖机、公告栏、自行车、伞桶、垃圾箱、护栏、路牌、神棚… |
| [`53_rear_details.sculta`](src/sculta/53_rear_details.sculta) | 店后门、后巷细节、空调外机、周转箱、摄像头等 |

每个零件都用 `mat("name", color=..., metallic=..., roughness=..., emissive=...)` 赋 PBR 材质；玻璃用 `alpha` / `transmission`，灯箱和灯管带 `emissive`，查看器再叠加真实灯光与 bloom。商品通过 `inst()` 复用 58 个原型（`_pbox*`、`_pcan*` 等），所以 GLB 里只有 430 个轻量实例。

常用检查：

```bash
sculta eval --strict --scene --json dist/rainy-corner.sculta > /tmp/report.json   # 逐零件水密性
sculta lint --json dist/rainy-corner.sculta                                       # 接触/穿插检查
sculta render --scene --view quad --out /tmp/quad.png dist/rainy-corner.sculta
```


## 查看器

- [`index.html`](index.html) — 页面骨架、控制条、加载遮罩
- [`src/squishy-products.js`](src/squishy-products.js) — 44 款脆皮捏捏的 3D 造型（Three.js 低模 + Canvas 标签）与流心元数据
- [`src/squishy-shop.js`](src/squishy-shop.js)、[`src/crisp-shop.css`](src/crisp-shop.css) — 店内货架上的脆皮捏捏：摆放、准星拿取、蓄力裂壳、流心、回收桶、图鉴与 HUD
- [`src/viewer.js`](src/viewer.js) — 读取 GLB、相机与轨道控制、程序化雨丝与录音雨声、灯光、bloom 后处理、界面状态、开场组装动画
- [`src/viewer.css`](src/viewer.css) — 深色玻璃质感界面、响应式、无 JS/加载态
- [`assets/audio/`](assets/audio/README.md) — 四段雨声循环（CC0 实地录音，含来源与处理说明）
- [`vendor/three/`](vendor/three) — 本地化的 Three.js 0.170.0（来自 `node_modules/three`，MIT），用 import map 引 `three` 与 `three/addons/`

场景读取 `dist/rainy-corner.glb`。查看器额外做的「雨夜」包装：ACES 色调映射、月亮/路灯/店内暖光的混合布光、Sculta 自发光材质配合 bloom、最多 2800 段程序化雨丝（三档 800 / 1600 / 2800）、晕影与胶片颗粒。雨丝会落在屋顶、店前雨棚、侧遮阳篷和后门棚上，碰到屋面就消失并换成缓慢扩散的水圈；屋檐边缘的水不是固定装饰：雨势越大，流下的水柱越密、越长也越快，细雨时只有零星几串，流量还会跟着屋面积水一起增长。路面则会慢慢吸水：细雨只打湿表面、不积水；中雨把水洼逐个灌满；暴雨让水洼大幅外扩、形成更大的水面，路面也更暗更亮。切换雨势后不会瞬间改变，而是随着时间积水或回落，路面颜色、高光、反光强度、积水范围和水圈都会随之变化。开场动画会把 291 个零件按组（底座 → 街道 → 建筑 → 室内 → 道具 → 电线）依次升起拼好，再落回自适应自动环绕。第一视角浮层（HUD）、准星和触屏摇杆会在进入后替换掉街角模式的品牌文字与视角按钮；双扇玻璃门的左右门扇、门框金属件与贴花是独立零件，由查看器按玩家位置滑动开合。第一视角靠近店面时，查看器会把暖光强度降到约五分之一、自发光降到八成并收紧 bloom，避免灯带和冷柜把货架商品冲成一片白；后退或离开第一视角后平滑恢复。

雨声来自真实录音而不是噪声合成：`assets/audio/` 中的四段循环摘自 conleec 的 CC0 实地录音（轻雨、中雨、大雨、檐下落水细节），由 Web Audio 叠成对应的三层床音和一层细节。切换雨势时只改增益、交叉淡入淡出，不改播放速度。页面加载就创建 AudioContext 并尝试自动发声；如果浏览器拦截，会出现「点击任意处，开启雨声」的提示，任意点击或按键后恢复。雨声开关状态保存在 `localStorage`（键 `rainy-corner-sound`），`M` 可随时切换。素材与处理方式见 [`assets/audio/README.md`](assets/audio/README.md)。

## 目录

```
index.html              新查看器
src/viewer.{js,css}     新查看器逻辑与样式
src/squishy-products.js 44 款脆皮捏捏的 3D 造型与流心数据
src/squishy-shop.js     店内货架摆放、拿取 / 蓄力 / 裂壳 / 流心 / 图鉴
src/crisp-shop.css      脆皮捏捏 HUD 与触屏操作样式
src/sculta/             9 个 Sculta 模型模块（全部几何在此）
dist/                   构建产物：GLB / STL / 3MF / STEP / SVG / PNG / 单文件 .sculta
build.py                拼接 + Sculta 严格校验 + 全格式导出
server.py               本地静态服务器（127.0.0.1:8123）
docs/                   新查看器截图
assets/audio/           四段 CC0 雨声循环与来源说明
legacy/                 上一版手写 Three.js 实现与历史截图（仅存档）
```

上一版（4147 行 `main.js` 的「无界面 + 第一人称进店」版本）连同旧工具、旧截图一起归档在 [`legacy/`](legacy/README.md)。它仍可通过 `/legacy/viewer/` 或单文件 [`legacy/rainy-convenience-store.html`](legacy/rainy-convenience-store.html) 独立打开。新版查看器以微缩场景的展示与重播为主，同时重新加回了基于新 GLB 的第一视角入店漫游。

---

## English

A rainy-night Japanese convenience-store corner rebuilt from scratch with the **Sculta-Pipe** polyhedral modeling language. Instead of ~4,000 lines of hand-typed Three.js geometry, the whole scene is nine readable, parametric `.sculta` modules (291 named solid parts, 430 instances, ~96k triangles, strict watertight validation). Sculta exports a GLB scene; Three.js only lights it.

```bash
python3 server.py               # http://127.0.0.1:8123
python3 build.py               # rebuild all exports with Sculta 0.4.7
```

- **Controls:** drag to orbit, wheel/pinch to zoom, double-click to reset; `1/2/3` corner/front/top views; `Space` auto-orbit; `R` rain level; `M` rain sound on/off; `A` replay the assembly intro; `F` fullscreen; `V` toggles first-person walk mode (or use the "入店" button).
- **Crispy squishy in the store:** the old six-item canvas toy has moved into the first-person shop. Four displays now hold 44 crispy-squishy flavours — eleven fruit, eleven vegetables, twelve sweets and ten chilled drinks (the 20 newest are modelled after the food-shaped slow-rising squishies sold on shopping sites: toast, croissant, onigiri, takoyaki, cupcake, waffle, watermelon slice, pineapple, banana, avocado, cherries, pumpkin, eggplant, mushroom, bell pepper, broccoli, boba milk tea, chocolate ice-cream bar, gable-top orange juice and young coconut), 122 pieces in all covering every flavour, with their old shelf signs replaced by 捏捏果园 / 捏捏菜园 / 捏捏甜品屋 / 捏捏冰饮. Aim and left-click to pick one up; the cursor is then released so you can press the exact spot you want to crack (drag anywhere else to look around). Hold to charge and release: the shell tears open right under your finger with a ragged, pale-edged hole, and pressing other spots spreads the tears until flakes peel away with their own crackle. **Drag a held piece to turn it freely in your hand** (full yaw, pitch all the way to the top and bottom) so every side of the remaining crisp skin can be reached and bitten off; the crispness readout is the measured, sampled share of shell still attached, and once crispness drops to about 10% the piece becomes discardable while any remaining skin can still be cracked (0% strips the shell completely and leaves only the soft insides). Every flavour is built in three nested layers — **crisp shell → matte clay → flowing filling**: under the torn skin sits a lumpy, matte, plasticine-like clay that dents wherever you press and springs back; holding a knead on exposed clay past the halfway mark of the charge part a ragged little opening under your finger and the product's own glossy filling wells up through it as a soft plug (knead again and the opening widens; knead elsewhere for a second opening), while pressing the exposed filling itself dents the jelly and squeezes out a few drops. **Reference-toy effects** (distilled from a 「流油青壳蛋」 squishy video, applied to all 44 products): a cracked shell breaks along faceted edges and leaves crisp shards clinging to the clay that move with it and stay after the peel; kneading the filling spreads glossy, see-through oil smears over the clay, makes the insides progressively glossier and deeper in colour, and squeezes thick oil drops that land on the floor and spread into lasting puddles; and with the shell gone, **circling a finger over the soft body rolls the filling up** — a spiral ridge winds into a raised tip, elongated filling windows open along the coil, the hint switches to 「戳戳刚卷起来的泥尖」 and poking the tip leaves a slow dent (a straight drag still turns the product). The clay and filling are posed in the product's own local space, so a torn shell put back on the shelf (or turned in the hand) keeps its openings lined up. The golden band of the charge bar lands a crisp hit and a 2.6 s combo raises damage, and a half-cracked shell can still be put back with E, holes and all. An intact shell can be returned with `E` / right-click; once crispness is around 10% or less the piece can be discarded from anywhere — press `G`, right-click, or hit the 丢掉 button to throw it in a tumbling arc into the 「脆屑回收桶」 by the door (it rattles the bin and a fresh piece restocks 1.5 s later), while clicking the bin up close still works too. Breaking reveals the core and splashes the appropriate filling: mandarin juice with seeds, tomato juice, strawberry / doughnut jam, cream from the cream cup, sandwich bread and daifuku, custard from the pudding and egg tart, bubbles from sodas and milk from the milk drinks. You can keep kneading a core for another squeeze. The top-right readout shows crispness, cracks, combo, filling name and the 24-flavour archive (stored under `hoshi-crisp-lab-v2` in `localStorage`); touch devices get hold / return / drop buttons. Each flavour carries a procedural "warm confection × macro realism" surface: eleven shared detail maps (pores, fuzz, condensation beads, crumb, brushing, leaf veins, citrus peel, peach blush, berry seeds, stripes, kernels) drive bump, roughness and colour mottling across eight material families (waxy citrus, glossy berry, fuzz/paper, leaf, baked, glaze, metal can, chilled bottle), so a held piece shows pores, peach fuzz, bread crumb and strawberry achenes instead of a flat colour. Artwork is procedural Three.js geometry, sounds are Web Audio; see [`docs/crispy-squishy-analysis.md`](docs/crispy-squishy-analysis.md).
- **First-person walking:** `W A S D` / arrow keys move, `Shift` hurries, drag or the mouse looks around, `Esc` or `V` exits. On desktop the pointer locks for mouse look (Esc releases it); phones and touch-capable hybrids get a labelled, directional touch joystick while another finger can look around. The two glass entrance leaves slide open as you approach, and the shelving, coolers, checkout and street furniture block movement with simple footprint colliders. Approaching the storefront gently dials the warm lights, emissive materials and bloom down so labels and products stay readable; the look restores as you walk back out or leave walk mode. `R`, `M` and `F` still work while walking. Rain splashes stay on the roofs, while the eaves now pour runoff that scales with the selected rain level (denser, longer and faster streams in heavier rain). More water gathers on the street the longer it rains: surface wetness and standing water are tracked separately. Drizzle slowly darkens and glistens the paving without forming puddles; medium rain soaks the surface and then fills every puddle (the previous downpour look); a downpour floods further, spreading the puddles into much larger water surfaces with denser ripples and stronger reflections. Switching rain levels never snaps: the drop field, splashes, runoff, surface wetness and water depth all ease toward their new equilibrium, and puddles shrink and vanish as the street drains.
- **URL params:** `?view=corner|front|top`, `?rain=0|1|2`, `?sound=0|1`, `?walk=1`, `?still=1`, `?noanim=1`, `?ui=0`.
- **Rebuild:** `build.py` bundles `src/sculta/*.sculta` into `dist/rainy-corner.sculta` and runs one strict `sculta eval --scene` pass that writes GLB, STL, 3MF, STEP, `preview.png` and `blueprint.svg` (about 1.3 s). Set `SCULTA_BIN` to use a specific Sculta binary, otherwise the script uses `sculta` from `PATH` or falls back to `npx sculta-3d@0.4.7`.
- **Viewer:** [`src/viewer.js`](src/viewer.js) loads `dist/rainy-corner.glb`, adds procedural rain and a matching three-level rain soundscape built from four CC0 field-recording loops in [`assets/audio/`](assets/audio/README.md) (the beds crossfade with the rain selector), warm/cool night lighting, bloom, a staged part-by-part assembly intro, responsive framing and a reduced-motion mode. Rain is intercepted by the store roof, front canopy, side awning and back door canopy, with animated splash rings on each surface and runoff streams pouring from their outer eaves — their count, length, speed and brightness rise with the rain level and the stored roof water. The street is modelled with two reservoirs: surface wetness soaks toward the current rain's target (drizzle takes ~35 s, a downpour ~7 s) and dries slowly afterwards, while standing water is an inflow/drain balance driven by the smoothed rain rate — drizzle settles at a barely damp film (~0.06), medium rain brims every puddle (~1.08), and heavy rain climbs to a flooded street (~1.9) that pushes past the overflow threshold and spreads the puddles into much larger water surfaces. Each puddle has its own fill threshold, so low spots appear first and medium rain eventually brims them all. Ripples spawn only on filled puddles (up to 26 in medium rain, 44 in a downpour), and the rain level is crossfaded over a couple of seconds so nothing jumps when switching. Playback starts automatically when the browser allows it; otherwise a click-anywhere cue resumes the sound. Three.js r170 is vendored under `vendor/three/` (MIT) and wired with an import map. First-person mode swaps the chrome for a compact HUD, centre reticle and touch stick; the two door leaves slide apart automatically and are individually animated scene nodes. Indoors, the point lights and emissives are toned down and the bloom threshold raised (fading in by distance from the storefront), so the shelves stay legible under the ceiling strips.
- **Legacy:** the previous first-person Three.js version and its tools/screenshots are archived under [`legacy/`](legacy/README.md). The Sculta-based viewer brings first-person walk mode back on top of the new GLB (sliding doors, interior collision, touch joystick).
