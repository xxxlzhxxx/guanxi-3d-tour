# 观玺三维沙盘

浏览 21 栋住宅、主园林、东门前庭和周边街区。可切换鸟瞰、楼层看景和自由漫游，调整日照时间，或进入 80 ㎡ 和 118 ㎡ 户型。

[在线沙盘](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=district) · [东门前庭](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=gateModel) · [118 ㎡ 客厅](https://xxxlzhxxx.github.io/guanxi-3d-tour/tour/?view=home&room=tv) · [80 ㎡ 户型](https://xxxlzhxxx.github.io/guanxi-3d-tour/a3/) · [光影对照](https://xxxlzhxxx.github.io/guanxi-3d-tour/)

建议用支持 WebGL 2 的桌面版 Chrome 打开。沙盘首次加载会下载并解压约 125 MiB 的主模型，建议使用 Wi-Fi。进入户型后靠近沙发、椅子或床沿，按 **E** 坐下，再按一次起身。

![观玺全区鸟瞰](public/frames/overview-b.jpg)

## 本机运行

解压完整目录。在 macOS 上可双击 `打开观玺周边沙盘.command` 或 `打开观玺80㎡.command`。启动器使用 Python 3 和 Google Chrome。关闭启动器所在的终端窗口即可停止它启动的服务。

也可以在仓库根目录执行以下命令。

```sh
python3 -m http.server 8953 --bind 127.0.0.1 --directory public
```

使用支持 WebGL 2 的新版 Chrome 访问下列地址。模型分片和贴图均在本地，首次加载需要解压，请保留整个 `public` 目录。直接双击 HTML 文件无法加载这些模块。终端按 Ctrl+C 停止服务。

| 视角 | 本机链接 |
| --- | --- |
| 全区与周边 | [沙盘总览](http://127.0.0.1:8953/tour/?view=district) |
| 东门与水景 | [东门前庭](http://127.0.0.1:8953/tour/?view=gateModel) |
| 富力桃园 | [街区全景](http://127.0.0.1:8953/tour/?view=northernLook) · [A 区](http://127.0.0.1:8953/tour/?view=taoAFront) · [C 区](http://127.0.0.1:8953/tour/?view=taoCFront) |
| 奥森 ONE | [住宅立面](http://127.0.0.1:8953/tour/?view=oneFront) |
| 奥海明月 | [北区南门](http://127.0.0.1:8953/tour/?view=moonNorthLook) · [南区南门](http://127.0.0.1:8953/tour/?view=moonSouthLook) |
| 室内看景 | [118 ㎡ 客厅](http://127.0.0.1:8953/tour/?view=home&room=tv) · [118 ㎡ 主卧](http://127.0.0.1:8953/tour/?view=home&room=master) · [80 ㎡ 客厅窗边](http://127.0.0.1:8953/a3/?room=客厅窗边) |
| 户型与光影 | [80 ㎡ 户型](http://127.0.0.1:8953/a3/) · [同机位对照](http://127.0.0.1:8953/) |

鸟瞰时拖动旋转，滚轮缩放，WASD 平移。自由漫游时按 F 切换飞行或降落，E 或空格上升，Q 下降。楼层看景可以选择楼栋和楼层，再用日照面板查看阴影变化。

### 坐下看景

在“楼层看景”中选 12 号楼，选择楼层和户位，进入 118 ㎡ 样板间。80 ㎡ 入口也支持相同的坐姿操作。

1. 走近沙发、椅子或床沿，朝向想坐的位置。屏幕下方会显示当前可用座位。
2. 按 **E** 或点击提示坐下，拖动查看周围。可从上表的客厅、主卧链接直接体验。
3. 再按 **E**、Esc 或移动即可起身。起身回到坐下前的位置。换房间或调整家具会自动退出坐姿。室外飞行时 E 仍控制上升。

## 用 GitHub Pages 发布

无需自备域名。以下流程用于公开仓库。公开前请核对所有分支和历史提交，确保代码、模型、贴图与署名均可公开，且不包含密钥或私人信息。

1. 在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中，将 **Source** 设为 **GitHub Actions**。
2. 到 **Actions → Publish Pages → Run workflow**，选择 `main` 运行。完成后点击部署记录中的站点链接。在项目网址末尾加上 `tour/` 可直接打开三维沙盘，`a3/` 为 80 ㎡ 户型。
3. 后续将 `public/` 或 [发布流程](.github/workflows/pages.yml) 的变更推送到 `main` 即可自动更新。仅修改说明文件不会触发部署。需要回滚时，将要撤销的站点变更用 `git revert` 还原并推送。

工作流只上传 `public/` 里的静态文件，无需填写个人令牌。公开仓库中的其余文件和提交历史仍可通过 GitHub 访问。使用自己的仓库时，请把本文在线链接的用户名和仓库名换成自己的，并保留相对资源路径。

## 自有服务器部署

这是静态 WebGL 应用。运行只需要完整的 `public/`，无需构建、数据库或 API 凭据。请选择独立站点根目录，保留文件名和子目录结构。服务器要以 JavaScript 类型返回 `.mjs`，按原始字节返回 `.bin`。这些分片由浏览器自行解压，不能额外标记为 `Content-Encoding: gzip`。

### 独立服务

适用于使用 systemd 的 Linux 主机。预装 Caddy 2、Bash、curl、flock 和 cmp。下面用 `demo-host` 表示自己已配置的 SSH 主机别名。检出仓库后，在本机仓库根目录执行。

```sh
git archive --format=tar.gz --prefix=guanxi/ -o guanxi-site.tar.gz HEAD public deploy
scp guanxi-site.tar.gz demo-host:~/
ssh -t demo-host 'set -e
  work=$(mktemp -d)
  tar -xzf guanxi-site.tar.gz -C "$work"
  cd "$work/guanxi"
  sudo bash deploy/install.sh'
```

使用已打包的 `guanxi-site.tar.gz` 时可跳过第一行。若拿到仓库 ZIP，在服务器空目录中解压，进入含 `public` 和 `deploy` 的目录后执行 `sudo bash deploy/install.sh`。

脚本把每次发布放入 `/opt/guanxi-3d-tour/releases/`，通过 `current` 切换版本。独立服务 `guanxi-3d-tour.service` 仅监听 `127.0.0.1:18953`。原有站点的配置、端口和目录保持不变。脚本会检查两个入口、交互模块和模型文件，更新检查失败会切回上一个版本。

### 访问与检查

在本机执行 `ssh -N -L 18953:127.0.0.1:18953 demo-host`，打开 [服务器沙盘](http://127.0.0.1:18953/tour/) 或 [服务器户型](http://127.0.0.1:18953/a3/)。关闭隧道只会断开本机访问。

若需对外提供 HTTPS，可在已有反向代理中为独立域名添加站点，转发到上述回环地址。例如使用 Caddy 时，将示例域名换成实际域名，并按现有站点的访问策略配置认证。

```caddyfile
tour.example.org {
    reverse_proxy 127.0.0.1:18953
}
```

只向浏览器提供 `public/`。不要把仓库根目录、部署归档、SSH 文件、服务器配置或环境变量放入站点目录。私有仓库的访问权限不会延伸到已发布的网站。

在服务器上可用以下命令检查。回滚需要已有一次成功的旧部署，命令在解压目录执行。

```sh
systemctl is-active guanxi-3d-tour.service
curl -fsSI http://127.0.0.1:18953/tour/seating.mjs
curl -fsSI http://127.0.0.1:18953/a3/room.bin
# 仅在需要回滚时运行
sudo bash deploy/install.sh --rollback
```

## 模型范围

- 富力桃园 C 区按八栋示意，临街中段留空。红棕砖墙搭配浅色竖框。A 区板楼由南向北暂按 6、11、9 层排列，东侧塔楼按 20 层估算。B 区两排长板楼沿用原高度。
- 奥森 ONE 参考[小区实景](https://www.wellcee.com/rent-apartment/1698327579749443)按中间宽窗、两侧窄窗、两列百叶和层间挑檐建模，背面和未见部分按同类窗组推定。
- 奥海明月依据[分区总平图](https://k.sina.com.cn/article_1661725184_630bea0000100t810.html)和[街景与航拍](https://ggzyfw.beijing.gov.cn/cmsbj/u/cms/cn.gov.bjggzyfw.www/202607/7504765599141.pdf#page=22)估算入口。北区南门暂设在 A8 东侧，南区南门位于 B9 和 B10 之间。门址、宽度和造型未经现场测量。
- 街区高度、材质、位置和规划设施均为近似值，日照结果仅供可视化参考。精确尺寸和工程结论需以实测及正式资料为准。页面“周边”面板列出了参考来源。

## 维护与校验

`public/district/north.mjs` 定义东北街区楼体、道路与绿化，`public/district/housing.js` 控制住宅外立面，`public/tour/viewer.js` 包含各视角。修改浏览器模块后需同步更新引用处的版本号，避免旧模块留在缓存里。

`public/tour/packed.js` 记录共享资源分片。全区与户型使用同一批预计算资源，`public/a3/assemble.js` 按需重组园景。仓库包含可运行的前端源代码、预计算资源和测试。原始拍摄素材、生成工具链、下载缓存、运行日志和本机配置均未收录。无需配置任何外部服务凭据。

在仓库根目录使用 Node.js 24 或更新版本分别运行以下检查。测试直接读取随包资源，无需安装 npm 依赖。

```sh
node tests/district.mjs
node tests/apartment.mjs
node tests/lighting.mjs
node tests/seating.mjs
```

检查覆盖周边楼栋与楼高、射线遮挡与拾取、漫游连通性、户型布局、接触阴影和园景可见性。模型数据更新后应同时在 Chrome 核对实际画面。

## 第三方资源

- Three.js 及附带模块保留 [MIT 许可](public/tour/vendor/LICENSE)。
- 天空环境使用 Poly Haven 的 [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)。
- 远景地标的照片署名和许可保存在模型节点的“原照作者”和“许可”字段，相关原图改编部分沿用 [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) 或 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。各项第三方权利归原权利人所有。
