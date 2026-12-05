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
