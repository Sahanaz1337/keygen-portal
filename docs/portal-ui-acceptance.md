# 门户全站 UI 验收记录

验收日期为 2026-12-05。以下结果对应静态构建 `7b4172a1`，生产旧版本为 `b4cf3d4`。

## 构建与业务边界

- 使用原锁文件及 pnpm 10.33.0 安装依赖。路由生成、TypeScript 和 Vite 生产构建通过。原仓库的 Vitest 检查未发现测试文件。Vite 仍报告部分 JavaScript 分块超过默认体积阈值。
- 新版共用黑白灰的浅色和深色主题、可折叠导航、认证布局、列表、分页、表单、浮层和状态提示。主导航和主要操作使用中文，细项说明和部分操作保留英文。
- 对照旧版检查了 API 客户端、查询、认证提供者、数据验证、路由、依赖锁和 GitHub Actions 文件的差异。生产端仍使用原租户和 Keygen CE 单租户模式。新版浏览器的请求协议版本由 1.7 更新到 1.8，使用相同的 Keygen CE 服务。
- CI 定义只监听 master。验收在本地与 SSH 隔离环境执行，提交保留跳过 CI 的标记。

## 验收结果

- 扫描 65 个路由定义。47 个管理页面均在 Chromium 渲染，390 像素和 820 像素分别通过 47 和 47 个。另有 13 项未登录路径和跳转检查。
- 本地交互验证了仪表盘加载、卡密分页、创建和编辑表单、续期、停用及恢复。双重验证的启用和登录验证码输入也在独立演示上下文测试。
- 沙箱使用已部署版本的 Keygen CE，单独初始化 PostgreSQL 与 Redis。服务运行在独立网络命名空间。验收账号和测试记录仅存在于该环境。
- 真实沙箱已通过以下项目。
  - 在沙箱创建产品、策略、卡密、激活设备和普通用户测试记录。
  - 管理员通过正常门户登录。
  - 卡密查询、新建、编辑、续期、停用和恢复。
  - 激活设备详情。
  - MFA 启用、下次登录要求验证码、有效 TOTP 登录。
  - 普通用户的卡密写操作被拒绝，管理员复查目标记录。
- 注册入口在使用固定租户的 CE 配置下会跳转登录。EE 受限页面的路由渲染使用仓库演示环境验证。逐页渲染与上述写操作所用的数据环境各自独立。批量卡密操作未在原门户界面找到独立入口。
- Webhook 投递、邮件外发、账单支付、SSO 回调和跨浏览器实设备验收未执行。

## 部署与回滚

- 隔离候选记录了 129 个构建文件、5 项静态 HTTP 检查和 SHA-256。站点完整归档通过校验，并对隔离副本执行了故障回滚演练。
- 正式站已切换至 `7b4172a1`。源站完成 6 项 HTTPS 检查，公网版本回读一致。站点验证和服务器配置文件保持原路径。
- 回滚归档保留在服务器受限备份目录。入口和版本文件保留可恢复副本，旧版带哈希的静态资源仍可用。

## 逐路由覆盖

| 路由 | 源文件 | 验证 |
| --- | --- | --- |
| `/$accountId/app/arches` | `src/routes/$accountId/app.arches.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/artifacts/$id` | `src/routes/$accountId/app.artifacts.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/artifacts` | `src/routes/$accountId/app.artifacts.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/billing` | `src/routes/$accountId/app.billing.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/channels` | `src/routes/$accountId/app.channels.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/components/$id` | `src/routes/$accountId/app.components.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/components` | `src/routes/$accountId/app.components.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/dashboard` | `src/routes/$accountId/app.dashboard.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/developers` | `src/routes/$accountId/app.developers.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/engines` | `src/routes/$accountId/app.engines.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/entitlements/$id` | `src/routes/$accountId/app.entitlements.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/entitlements` | `src/routes/$accountId/app.entitlements.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/event-logs/$id` | `src/routes/$accountId/app.event-logs.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/event-logs` | `src/routes/$accountId/app.event-logs.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/general` | `src/routes/$accountId/app.general.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/groups/$id` | `src/routes/$accountId/app.groups.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/groups` | `src/routes/$accountId/app.groups.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/` | `src/routes/$accountId/app.index.tsx` | 未登录浏览器路径或跳转已检查 |
| `/$accountId/app/learn` | `src/routes/$accountId/app.learn.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/licenses/$id` | `src/routes/$accountId/app.licenses.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/licenses` | `src/routes/$accountId/app.licenses.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/machines/$id` | `src/routes/$accountId/app.machines.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/machines` | `src/routes/$accountId/app.machines.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/packages/$id` | `src/routes/$accountId/app.packages.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/packages` | `src/routes/$accountId/app.packages.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/permissions` | `src/routes/$accountId/app.permissions.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/platforms` | `src/routes/$accountId/app.platforms.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/policies/$id` | `src/routes/$accountId/app.policies.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/policies` | `src/routes/$accountId/app.policies.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/processes/$id` | `src/routes/$accountId/app.processes.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/processes` | `src/routes/$accountId/app.processes.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/products/$id` | `src/routes/$accountId/app.products.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/products` | `src/routes/$accountId/app.products.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/releases/$id` | `src/routes/$accountId/app.releases.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/releases` | `src/routes/$accountId/app.releases.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/request-logs/$id` | `src/routes/$accountId/app.request-logs.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/request-logs` | `src/routes/$accountId/app.request-logs.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/security` | `src/routes/$accountId/app.security.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/team/$id` | `src/routes/$accountId/app.team.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/team` | `src/routes/$accountId/app.team.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/tokens/$id` | `src/routes/$accountId/app.tokens.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/tokens` | `src/routes/$accountId/app.tokens.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app` | `src/routes/$accountId/app.tsx` | 共享布局由其子路由验证 |
| `/$accountId/app/users/$id` | `src/routes/$accountId/app.users.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/users` | `src/routes/$accountId/app.users.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/webhook-endpoints/$id` | `src/routes/$accountId/app.webhook-endpoints.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/webhook-endpoints` | `src/routes/$accountId/app.webhook-endpoints.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/webhook-events/$id` | `src/routes/$accountId/app.webhook-events.$id.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/app/webhook-events` | `src/routes/$accountId/app.webhook-events.tsx` | 演示数据下已渲染，三种宽度 |
| `/$accountId/auth/forgot` | `src/routes/$accountId/auth.forgot.tsx` | 未登录浏览器路径或跳转已检查 |
| `/$accountId/auth/` | `src/routes/$accountId/auth.index.tsx` | 未登录浏览器路径或跳转已检查 |
| `/$accountId/auth/login` | `src/routes/$accountId/auth.login.tsx` | 未登录浏览器路径或跳转已检查 |
| `/$accountId/auth/reset` | `src/routes/$accountId/auth.reset.tsx` | 未登录浏览器路径或跳转已检查 |
| `/$accountId/auth` | `src/routes/$accountId/auth.tsx` | 共享布局由其子路由验证 |
| `/$accountId/` | `src/routes/$accountId/index.tsx` | 未登录浏览器路径或跳转已检查 |
| `/$accountId` | `src/routes/$accountId.tsx` | 共享布局由其子路由验证 |
| `__root__` | `src/routes/__root.tsx` | 共享布局由其子路由验证 |
| `/auth/` | `src/routes/auth.index.tsx` | 未登录浏览器路径或跳转已检查 |
| `/auth/register` | `src/routes/auth.register.tsx` | 未登录浏览器路径或跳转已检查 |
| `/auth` | `src/routes/auth.tsx` | 共享布局由其子路由验证 |
| `/goto/$` | `src/routes/goto.$.tsx` | 未登录浏览器路径或跳转已检查 |
| `/` | `src/routes/index.tsx` | 未登录浏览器路径或跳转已检查 |
| `/sso/error` | `src/routes/sso.error.tsx` | 未登录浏览器路径或跳转已检查 |
| `/sso/` | `src/routes/sso.index.tsx` | 未登录浏览器路径或跳转已检查 |
| `/sso` | `src/routes/sso.tsx` | 共享布局由其子路由验证 |

## 路由内交互范围

认证表单和双重验证、资源创建和编辑、确认对话框、菜单与选择器、筛选分页、加载和空状态通过各自共享组件使用相同的设计规则。当前记录了有实际测试证据的交互结果。业务动作仍由各路由及其原有 Keygen 查询与权限守卫处理。

## 2026-12-05 CE 统计与中文界面补充验收

- 正式构建更新至 `7c6f5b96`。源站完成 6 项 HTTPS 检查，公网版本回读一致。
- CE 仪表盘通过已有的卡密和设备查询展示状态分布及 30 天内到期数。字段与次数已在真实 CE 沙箱核对。每类最多读取当前权限对应的前 100 条记录，页面会显示这个范围。当前 CE 部署的历史请求、验证和事件统计仍缺少数据源。
- 中文范围扩展至卡密详情与操作、表格列名、筛选器、创建和编辑表单、权限提示、导航、页面标题、状态、相对时间与日期。技术标识和用户填写的数据沿用原值。
- 65 个路由定义重新扫描。47 个管理页面在三个宽度通过渲染检查，13 项未登录路径和跳转通过。真实 CE 隔离环境通过卡密新建、修改、续期、停用、恢复、设备详情、管理员登录、MFA 和普通用户权限拒绝检查。
- 切换前重新验证 `7b4172a1` 的完整备份并演练回滚。站点验证文件和服务器配置保持原路径。

## 2026-12-05 CE 界面清理与 Webhook 投递记录

- 正式静态构建 `653a1534` 已通过源站和公网 HTTPS 核对。切换前验证 `7c6f5b96` 的完整备份，隔离回滚演练通过。
- 扫描生产界面的购买提示，移除权限、统计、日志和导航中的推广内容。CE 跳过无可用接口的自定义权限步骤，隐藏请求和事件审计日志入口。直接访问旧路径显示普通的找不到页面提示。
- 产品编辑采用有最大宽度的桌面对话框及手机单列布局，元数据在 CE 下使用整行。字段提示、共享控件、页签标题、筛选、编辑步骤与产品状态继续补充中文。
- CE 仪表盘从既有 Webhook 事件接口读取最近 8 条投递记录，并检查读取权限。界面保留事件代码等接口标识。自定义权限、请求和事件审计日志仍使用各自的服务能力检查。
- 全站静态扫描覆盖 65 个路由定义。47 个管理页面通过三种宽度回归，13 项未登录路径与跳转通过。真实 CE 沙箱核对产品修改、设备及卡密流程、登录、MFA 和权限拒绝，并确认 Webhook 列表接口返回 HTTP 200。

## 2026-12-05 侧栏切换与加载

- 正式构建 `fa7ff433` 通过 7 项源站 HTTPS 检查及公网版本回读。上线前备份 `653a1534` 并通过隔离回滚演练。
- 侧栏同组菜单使用单个 230 ms 滑动选中背景。浏览器验证切换的中间帧、前进后退的选中状态及系统减少动态效果时的直接切换。浏览器标签页换用钥匙图标。
- 鼠标停留、键盘聚焦或触摸开始时预加载目标路由。模拟 300 ms 网络延迟，每次新建浏览器上下文并悬停 700 ms，再点击卡密菜单。三次测量中，点击至标题显示的中位时间从 835 ms 降至 35 ms。
- 页面优先使用本机苹方简体的常规、中等及半粗字重，并保留系统字体回退。浏览器检查无字体网络请求。
- 47 个管理页面在 390、820 和 1440 px 下均通过渲染检查，13 项未登录路径及跳转通过。真实 CE 沙箱通过管理员登录、MFA、卡密和设备流程、Webhook 列表及权限拒绝。
