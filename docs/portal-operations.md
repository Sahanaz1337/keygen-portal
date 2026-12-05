# 运行诊断

「运行诊断」展示服务状态、近期 HTTP 请求和 Keygen 设备激活记录。「版本与分发 → 版本管理」可按产品、软件包、渠道和发布状态筛选。

采集器每分钟更新一次，每个日志最多读取末尾 8 MiB，统计覆盖最近 24 小时内的采样。HTTP 结果反映请求层状态。设备激活与解除来自 Keygen 设备创建和删除请求。Bridge 设备认证请求也可在激活视图中查阅。响应只包含固定操作类型、状态码、时间和可用的耗时数据，没有原始 URL、IP、请求正文、卡密或令牌。

## 安装与回滚

- 用 pnpm build 构建门户，产物包含按字形分片的 Noto Sans SC 和字体许可。
- 将 portal_operations.py 安装到 /opt/sahanaz-portal-operations/，创建 sahanaz-portal-operations 系统组，安装三个 systemd 单元。
- 在 /etc/sahanaz-portal-operations.json 配置单一 Keygen 账户。文件权限 0640，所有者 root，组为上一步创建的系统组。
- 配置包含 tenant（UUID）、keygenHost、keygenVersion、keygenPort（回环端口）、listenPort、accessLog（Keygen Nginx combined 格式）、bridgeLog（含 ts、route、upstream、status、seconds 的 JSONL）、releaseObservation（含 tag 和 read_unix）、backends（固定上游地址到名称的映射）和 services（每项包含 id、label、group、unit，可选 scheduled）。只登记属于目标账户的日志和组件。
- 先运行采集单元并从回环验证 API。匿名或无效令牌应得到 401，普通用户得到 403，管理员能读取采样。将 Nginx location 作为门户站点扩展安装，验证配置，再发布门户并启用采集定时器。修改监听端口时同步修改 Nginx 配置。
- 回滚时恢复已验证的门户备份，移走本改动添加的 Nginx 扩展并重新加载，再停用诊断服务和定时器。

读取接口通过回环上的 Keygen /me 对指定账户复核管理员权限。服务状态来自已登记的 systemd 单元，发行版本来自发行监测回执。

## 验收记录

- 生产构建 14d0167f。路由生成、TypeScript 检查、Vite 生产构建通过。66 个路由定义完成扫描，48 个管理页在 390、820 和 1440 像素宽度通过渲染检查。
- Ed25519 公钥的十六进制和 Base64 切换、版本号列、自托管字体加载通过浏览器检查。
- 使用带独立数据库与网络命名空间的 Keygen CE 1.8 验证。管理员能读取并筛选运行诊断，普通账号返回 403。登录、MFA、卡密新建与编辑、续期、停用与恢复、设备详情和 Webhook 历史请求通过回归检查。
- 生产采集已验证 13 个组件及 Keygen 和 Bridge 两路日志。诊断服务和采集定时器均在运行，公网未登录和无效令牌请求均得到 401，响应禁止缓存。
- 切换前备份旧站，并在隔离目录验证恢复。切换后确认同源和公网均返回 14d0167f，站点验证文件和受保护路径检查一致。

## 在版本管理查看公开发行

为构建设置 VITE_PORTAL_RELEASE_REPOSITORY，值为 GitHub 仓库的 owner/repo。配置应与发行监测源指向同一仓库。账户管理员可在版本管理顶部看到采集器观察到的版本标签和时间，并打开公开发行页或历史记录。下面的 Keygen 版本表沿用现有数据和权限。

c71defe2 在真实 Keygen CE 沙箱通过版本管理联动检查，发行标签来自生产采集快照。已验证发行链接、历史入口和 390 像素视口，并完成公网切换和备份校验。

## 业务记录与移动端

- 账户管理员可在行末点击圆圈感叹号。入口访问记录包含时间、来源、HTTP 状态与耗时。授权与设备业务记录按账本中的卡密和设备关联显示。卡密弹层显示末六位，可进入原详情页。机器码由 Keygen 设备接口提供，Bridge 返回自己的设备指纹。
- 配置 authorizationHistory 后，采集进程通过本地 PostgreSQL 套接字执行固定的只读查询，按 Keygen 账户及产品 ID 过滤。它只输出必要的记录标识、已登记的产品关联、连接数和容量。API 读取同一份快照，继续复核 Keygen 管理员权限。
- 总控的 Bridge 分类显示主备地址、实际请求来源及产品的默认核心资产与卡密关联数量。添加 Bridge 产品沿用 Keygen 新建产品权限，标记 portalBridgeManaged 只用于总控登记。资产授权仍使用 Bridge 中已有的对应产品配置。
- VITE_PORTAL_BRIDGE_PRODUCTS=true 时为创建产品表单启用登记选项。PostgreSQL 分类提供 Keygen 与 Bridge 数据库运行指标。

上线版本 d624fddb。Chromium 的 320 和 390 像素触屏导航通过，390、820 和 1440 像素宽度均完成 48 个管理页渲染回归。隔离 Keygen CE 验证了设备与卡密详情、Bridge 产品登记、MFA 和普通用户拒绝诊断访问。Windows WebKit 进程在加载页面前退出，仍需 Safari 实机覆盖。

## Bridge、PostgreSQL 与版本关联

| 侧栏 | 页面 | 用途 |
| --- | --- | --- |
| Bridge | 入口与监控 | 查看服务端登记的主备入口，设置优先展示的入口与浏览器刷新频率 |
| Bridge | 产品接入 | 分开显示已登记产品和可登记的 Keygen 产品，查看已登记产品的默认资产和卡密引用 |
| PostgreSQL | 数据库状态 | 查看连接数、容量及自定义提醒阈值 |
| PostgreSQL | 监控设置 | 选择显示的数据库、连接数提醒阈值及自动刷新频率 |
| 版本与分发 | 版本管理 | 在 Keygen 版本表下方查看 GitHub 监测，按版本号查询并关联公开发行 |

创建 Keygen 产品时默认选择「仅使用 Keygen」。管理员也可在同一页选择「同时接入 Bridge 总控」，或在编辑产品时切换。门户通过现有产品 API 保存 `portalBridgeManaged`，采集器每分钟读入。服务端已配置了资产但尚未登记的产品会显示在可登记列表中。生产流量切换和资产权益继续由各自的运维配置管理。

监控设置保存到管理员当前浏览器，按账户、用户及服务区分。手动刷新重新读取最新快照。入口顺序、数据库筛选及提醒阈值均为显示选项。

创建或编辑 Keygen 版本时，可在「GitHub 发行（可选）」填入仓库主页或 `owner/repo`，按所填版本号点「立即同步」。查询依次尝试原标签及带／不带 `v` 的对应标签。浏览器仅向 `https://api.github.com` 请求公开发行，发送请求时省略凭据。结果验证后显示发行及文件链接，保存版本后可在详情中再次打开。Keygen 发布操作仍走原来的权限及流程。

默认仓库仍取自 `VITE_PORTAL_RELEASE_REPOSITORY`，各版本可以关联不同仓库。托管环境如果通过站点响应设置 CSP，后续发布时需允许 `connect-src https://api.github.com`。本次验收使用本地预览和隔离接口数据，未修改生产站点、代理配置或数据库。

本地构建与 13 项 GitHub 链接测试通过。Chromium 验证了桌面上的产品新建和编辑、监控设置保存、版本关联与解除，以及 390 像素触屏下的子菜单跳转。模拟普通用户直接打开监控路由时没有发出监控接口请求。另通过 GitHub 公共 API 只读查询 `v0.9.1-beta.41`，核对了发行页和 12 个文件链接。
