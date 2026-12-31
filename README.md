# 建发越秀 · 观玺三维沙盘

在浏览器里看 21 栋住宅、园林和周边街区。可以从鸟瞰切到某一层的窗边，调整日期和时间观察遮挡，也可以走进两套样板间，坐下看窗外。

**[进入三维沙盘](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=district)**　·　**[80 ㎡ 样板间](https://xxxlzhxxx.github.io/guanxi-3d-tour/a3/)**　·　**[118 ㎡ 样板间](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=home&room=tv)**　·　[同机位光影对照](https://xxxlzhxxx.github.io/guanxi-3d-tour/)

[![观玺全区鸟瞰，点击进入三维沙盘](https://xxxlzhxxx.github.io/guanxi-3d-tour/frames/overview-b.jpg)](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=overview)

建议用支持 WebGL 2 的新版桌面 Chrome。首次打开沙盘需下载约 125 MiB 的主模型。80 ㎡ 样板间会先显示室内，再自动加载约 145 MiB 的园景数据，其中大部分分片与沙盘共用。流量有限时可直接打开 [80 ㎡ 简化园景版](https://xxxlzhxxx.github.io/guanxi-3d-tour/a3/?garden=simple)。

## 如何使用

### 选择看景位置

| 想看什么 | 在线直达 |
| --- | --- |
| 入口和园林 | [东门与两池](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=gateModel) · [临街涌泉](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=streetJets) · [曲桥](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=bridgeEye) · [下沉水庭](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=courtPhoto) |
| 楼层与户型 | [18 号楼 5 层](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=floor&building=18&floor=5) · [80 ㎡ 客厅窗边](https://xxxlzhxxx.github.io/guanxi-3d-tour/a3/?room=客厅窗边) · [118 ㎡ 主卧](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=home&room=master) |
| 北侧街区 | [街区全景](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=northernLook) · [富力桃园 A 区](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=taoAFront) · [富力桃园 C 区](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=taoCFront) · [硅谷小区南门](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=siliconGate) |
| 其他周边 | [程远大厦](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=chengyuanCourt) · [奥森 ONE](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=oneFront) · [奥海明月北区南门](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=moonNorthLook) · [奥海明月南区南门](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=moonSouthLook) |

### 从鸟瞰走到窗边

1. 在「全局鸟瞰」中拖动旋转、滚轮缩放，用 **W A S D** 平移。左上角可切换预设视角。「周边」面板可以调整周边建筑的显示和高度。
2. 点击住宅或切到「楼层看景」，选择楼栋、楼层和朝向。打开「日照」调整日期与时间，比较同一窗口在不同时段的遮挡。按 **G** 切换原版与预计算光照。
3. 在 12 号楼选择户位可进入 118 ㎡ 样板间。选择有 80 ㎡ 户位的楼栋（例如 18 号楼）可进入 80 ㎡ 样板间。
4. 在室内拖动环视，用 **W A S D** 或方向键移动。靠近沙发、椅子或床沿，看到提示后按 **E** 坐下。再按 **E**、**Esc** 或移动即可起身。也可以直接点击座位提示。
5. 想在室外走动时，切到「自由漫游」。按 **F** 起飞或降落，飞行时按 **E** 或空格上升，按 **Q** 下降。可收起漫游面板腾出视野。

### 80 ㎡ 样板间

- **窗外园林**　加载期间可继续走动。点击右上角的园景进度可停止下载，切换到简化园景。点击「简化园景」恢复加载。网络出错时可点「重试园景」。
- **房间与家具**　点击底部房间名或平面图定位。在「家具试摆」中拖动、旋转或还原家具。摆放结果按户位保存在当前浏览器，分享链接不会带上这些改动。
- **分享视角**　选好楼栋、户位、楼层和房间后复制地址栏链接。普通链接默认加载全区园景，选择简化园景后链接会保留 `garden=simple`。

## 仓库结构

```text
guanxi-3d-tour/
├── public/                     静态站点的发布根目录
│   ├── index.html              同机位光影对照页
│   ├── frames/                 对照页的预渲染画面
│   ├── tour/                   三维沙盘和 118 ㎡ 样板间
│   │   ├── index.html          界面、视角菜单、模块入口
│   │   ├── viewer.js           相机、视角、楼层与漫游控制
│   │   ├── buildings.json      楼栋、楼层和户位数据
│   │   ├── apartment.js        118 ㎡ 室内场景
│   │   ├── seating.mjs         两种户型共用的座位交互
│   │   ├── packed.js           资源分片清单与读取逻辑
│   │   ├── assets/             压缩模型、光照等二进制分片
│   │   └── vendor/             Three.js 和加载器
│   ├── a3/                     80 ㎡ 独立入口及室内资源
│   │   ├── tour.js             漫游、户位、门柜和家具试摆
│   │   ├── layout.json         房间、窗口、家具和预设位置
│   │   ├── park.js             园景切换与窗外可见性判断
│   │   └── assemble.js         在 Web Worker 中重组园景
│   └── district/               周边建筑、街道、边界与导航
├── tests/                      Node.js 回归测试
├── deploy/                     可选的 Linux 安装脚本与 Caddy 配置
└── .github/workflows/pages.yml GitHub Pages 自动发布流程
```

仓库提供浏览器端源码、可运行的模型和预计算光照数据。原始拍摄素材、建模工程和离线烘焙工具链未收录。80 ㎡ 页面也会读取 `tour/` 和 `district/`，部署时请保留整个 `public/`。

## 如何开发

### 启动预览

准备 Git、Python 3 和新版 Chrome。项目直接使用浏览器 ES 模块，Three.js 已随仓库提供，无需安装 npm 依赖、配置 API 密钥或执行构建。

```sh
git clone https://github.com/xxxlzhxxx/guanxi-3d-tour.git
cd guanxi-3d-tour
python3 -m http.server 8953 --bind localhost --directory public
```

在 Chrome 打开终端显示的地址，从首页进入沙盘或样板间。也可以在该地址后加 `tour/` 或 `a3/`。按 **Ctrl+C** 停止服务。直接双击 HTML 会受到浏览器对模块和资源读取的限制。

macOS 用户也可以双击仓库根目录的 `打开观玺周边沙盘.command` 或 `打开观玺80㎡.command`。启动器会打开 Chrome，关闭相应的终端窗口即可停止它启动的服务。

### 修改场景

| 任务 | 从哪里开始 |
| --- | --- |
| 增加鸟瞰机位 | 在 `tour/viewer.js` 的 `points` 中配置相机位置与目标点，在 `tour/index.html` 的视角菜单增加同名选项，用 `?view=机位名` 验证。 |
| 修改东门与水景 | 先看 `tour/east-entry.js` 和 `tour/gate-fountain.js`。改完从正面、俯视和临街三个方向检查。 |
| 修改周边住宅 | 在 `district/north.mjs` 查找东北片区的楼栋参数，在 `district/housing.js` 调整住宅立面。改变道路或边界后同步检查 `district/navigation.mjs`。 |
| 修改户型交互 | 80 ㎡ 的定位和碰撞见 `a3/layout.json`、`a3/logic.mjs`。118 ㎡ 的室内控制见 `tour/apartment.js`。改动座位时要测试东西户镜像。 |
| 修改光照 | 全区日照计算见 `tour/solar.js`，80 ㎡ 室内光照见 `a3/lighting.js`。 |

表内路径均相对 `public/`。新增资源时使用相对路径，避免站点部署到项目子目录后出现 404。修改带 `?v=` 的模块时一并更新引用处的版本号。替换模型分片时要同步更新清单，并检查 80 ㎡ 园景引用的共享分片。

### 测试改动

使用 Node.js 24 或更高版本，在仓库根目录执行以下命令。

```sh
node tests/district.mjs
node tests/apartment.mjs
node tests/lighting.mjs
node tests/seating.mjs
```

四组测试分别覆盖街区与漫游、户型布局与通行、光照与园景、坐下与起身。提交前再用 Chrome 验证实际画面，尤其是不同楼层的窗外遮挡、切换户位后的朝向和移动时的帧率。80 ㎡ 的「户型依据」面板提供漫游帧率测试。

## 如何部署

### GitHub Pages

当前站点由 [Publish Pages](https://github.com/xxxlzhxxx/guanxi-3d-tour/actions/workflows/pages.yml) 发布，使用 GitHub 提供的域名。工作流只上传 `public/`，无需另建发布分支。

1. 在自己的公开仓库中保留 `main` 分支和 [发布配置](https://github.com/xxxlzhxxx/guanxi-3d-tour/blob/main/.github/workflows/pages.yml)。如果使用 Fork，先在 **Actions** 中启用工作流，并把 README 里的网址换成自己的站点和仓库地址。
2. 打开 **Settings → Pages → Build and deployment**，将 **Source** 设为 **GitHub Actions**。
3. 首次发布时进入 **Actions → Publish Pages → Run workflow**，选择 `main`。成功后从部署记录打开站点，分别检查首页、`tour/` 和 `a3/`。
4. 以后将 `public/` 或发布配置的改动推送到 `main` 即可自动部署。只更新 README 或测试不会触发发布。要回滚时，用 `git revert` 撤销相应的站点提交并推送。

仓库公开后，任何人都能查看源码和历史提交。推送前请检查暂存内容，避免提交密钥、环境配置、日志或私人素材。

### 其他静态服务器

将 `public/` 内的文件原样复制到站点根目录，保留目录结构。启用 HTTPS 和目录首页 `index.html`。确保 `.mjs` 以 JavaScript 类型返回，`.bin` 以原始字节返回。压缩分片由浏览器解压，服务器不要给原文件额外标注 `Content-Encoding: gzip`。

已有 Linux 主机时，可在安装了 systemd、Caddy 2、Bash、curl、flock 和 cmp 的主机上检出仓库，从仓库根目录运行以下命令。

```sh
sudo bash deploy/install.sh
systemctl is-active guanxi-3d-tour.service
```

独立服务只监听回环地址的 18953 端口。对外提供访问时需由现有 HTTPS 反向代理转发到该端口。安装脚本会检查页面和模型，更新失败时恢复旧版本。已有上一个成功版本时，运行 `sudo bash deploy/install.sh --rollback` 可手动回滚。

## 模型依据与使用范围

楼层、材质、门址和规划设施含估算值。室内参考样板间与图纸，部分户位采用镜像布局。80 ㎡ 的日夜切换展示固定光照效果。需要按日期观察遮挡时，请使用沙盘的「日照」面板。画面仅供参考，尺寸和日照结论以实测及正式资料为准。

- 富力桃园 C 区按八栋示意，A 区板楼从南到北暂按 6、11、9 层排列，东侧塔楼按 20 层估算。
- 奥森 ONE 参考[住宅实景](https://www.wellcee.com/rent-apartment/1698327579749443)制作窗组和百叶，未见部分按相邻立面推定。
- 奥海明月依据[分区总平图](https://k.sina.com.cn/article_1661725184_630bea0000100t810.html)和[街景与航拍](https://ggzyfw.beijing.gov.cn/cmsbj/u/cms/cn.gov.bjggzyfw.www/202607/7504765599141.pdf#page=22)估算出入口。北区南门暂设在 A8 东侧，南区南门位于 B9 和 B10 之间。

## 第三方资源

- Three.js 及附带模块保留 [MIT 许可](https://github.com/xxxlzhxxx/guanxi-3d-tour/blob/main/public/tour/vendor/LICENSE)。
- 天空环境使用 Poly Haven 的 [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)。
- 远景地标照片的作者和许可记录在模型节点的「原照作者」和「许可」字段。相关改编部分沿用 [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) 或 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。各项第三方权利归原权利人所有。
