# 观玺三维沙盘

浏览 21 栋住宅、主园林、东门前庭和周边街区。可切换鸟瞰、楼层看景和自由漫游，调整日照时间，或进入 80 ㎡ 户型。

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
| 户型与光影 | [80 ㎡ 户型](http://127.0.0.1:8953/a3/) · [同机位对照](http://127.0.0.1:8953/) |

鸟瞰时拖动旋转，滚轮缩放，WASD 平移。自由漫游时按 F 切换飞行或降落，E 或空格上升，Q 下降。楼层看景可以选择楼栋和楼层，再用日照面板查看阴影变化。

## 模型范围

- 富力桃园 C 区按八栋示意，临街中段留空。红棕砖墙搭配浅色竖框。A 区板楼由南向北暂按 6、11、9 层排列，东侧塔楼按 20 层估算。B 区两排长板楼沿用原高度。
- 奥森 ONE 按开间交替布置不同宽度的窗洞，保留窗间实墙、窗台和局部百叶。窗墙比例来自建模参数。
- 街区高度、材质、位置和规划设施均为近似值，日照结果仅供可视化参考。精确尺寸和工程结论需以实测及正式资料为准。页面“周边”面板列出了参考来源。

## 维护与校验

`public/district/north.mjs` 定义东北街区楼体、道路与绿化，`public/district/housing.js` 控制住宅外立面，`public/tour/viewer.js` 包含各视角。修改浏览器模块后需同步更新引用处的版本号，避免旧模块留在缓存里。

`public/tour/packed.js` 记录共享资源分片。全区与户型使用同一批预计算资源，`public/a3/assemble.js` 按需重组园景。仓库包含可运行的前端源代码、预计算资源和测试。原始拍摄素材、生成工具链、下载缓存、运行日志和本机配置均未收录。无需配置任何外部服务凭据。

在仓库根目录使用 Node.js 24 或更新版本分别运行以下检查。测试直接读取随包资源，无需安装 npm 依赖。

```sh
node tests/district.mjs
node tests/apartment.mjs
node tests/lighting.mjs
```

检查覆盖周边楼栋与楼高、射线遮挡与拾取、漫游连通性、户型布局、接触阴影和园景可见性。模型数据更新后应同时在 Chrome 核对实际画面。

## 第三方资源

- Three.js 及附带模块保留 [MIT 许可](public/tour/vendor/LICENSE)。
- 天空环境使用 Poly Haven 的 [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)。
- 远景地标的照片署名和许可保存在模型节点的“原照作者”和“许可”字段，相关原图改编部分沿用 [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) 或 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。各项第三方权利归原权利人所有。
