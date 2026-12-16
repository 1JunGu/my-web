# 多端代理覆写仓库（FlClash & Stash）

遵循 **奥卡姆剃刀** 与 **所见即所得** 原则：零构建脚本、零产物副本，仓库里的文件即各端直接订阅的最终配置。

- **桌面端（macOS / Windows）**：使用 **FlClash**，订阅单文件覆写脚本 [`flclash.js`](flclash.js)。
- **iOS 端**：使用 **Stash**，按场景拆分 5 份可独立开关的 `.stoverride`。
- **共用规则集**：学术期刊直连与 OneDrive 直连放在 [`rules/`](rules/) 作为三端唯一真源。
- **公私分离**：公开仓库不保存任何密码、UUID 或 Reality 密钥。桌面端通过本地 `private-proxies.yaml`（WebDAV 同步）注入；iOS 端复旦账号走 Stash `arguments` 本地保存，Oracle 自建节点放本机覆写。

## 目录结构

```text
.
├── flclash.js                             # 桌面端 FlClash 统一覆写脚本（顶部为可编辑 CONFIG 区）
├── rules/
│   ├── academic-direct.yaml               # 学术期刊与科研数据直连（三端共用）
│   └── onedrive-domain.yaml               # OneDrive / SharePoint 同步直连（三端共用）
├── stash/
│   ├── academic-direct.stoverride         # iOS：学术直连（校外可单独关闭）
│   ├── onedrive-direct.stoverride         # iOS：OneDrive 直连
│   ├── lazycat.stoverride                 # iOS：懒猫微服共存（127.0.0.1:31086）
│   ├── fudan.stoverride                   # iOS：复旦代理 + 校内外精准 DNS
│   ├── tailscale.stoverride               # iOS：Tailscale 原生节点（解决单 VPN 冲突）
│   └── private-nodes.example.stoverride   # iOS：Oracle 自建节点本地覆写模板（勿订阅）
└── private/
    └── private-proxies.example.yaml       # 桌面端：本地私有节点模板（勿提交真实文件）
```

## 订阅直链

| 平台 | 用途 | 订阅地址 |
| --- | --- | --- |
| FlClash (macOS / Windows) | 桌面端统一脚本覆写 | `https://raw.githubusercontent.com/1JunGu/my-web/main/flclash.js` |
| Stash (iOS) | 学术期刊直连 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/academic-direct.stoverride` |
| Stash (iOS) | OneDrive 直连 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/onedrive-direct.stoverride` |
| Stash (iOS) | 懒猫微服共存 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/lazycat.stoverride` |
| Stash (iOS) | 复旦大学（代理 + DNS） | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/fudan.stoverride` |
| Stash (iOS) | Tailscale 原生节点 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/tailscale.stoverride` |

---

## 桌面端配置（FlClash：macOS & Windows）

1. **准备本地私有节点文件**：复制 [`private/private-proxies.example.yaml`](private/private-proxies.example.yaml) 为 `private-proxies.yaml`，填写真实的复旦代理账号密码与 Oracle Always Free（Osaka VLESS-REALITY）参数。
2. **放到 Mihomo 家目录**：将 `private-proxies.yaml` 放入 FlClash 使用的 Mihomo 配置根目录（并用 WebDAV 在 macOS 与 Windows 间同步）。若某台设备家目录路径不一致，直接修改 `flclash.js` 顶部 `CONFIG.privateProxiesPath`。
3. **添加脚本覆写**：在 FlClash 中添加远程脚本 `https://raw.githubusercontent.com/1JunGu/my-web/main/flclash.js`，并绑定到主订阅（如 GLaDOS）。
4. **策略组说明**：
   - `🏫 学校`：仅筛选私有文件里的 `复旦大学`（不可用时自动回退 `DIRECT`），用于 `caixin.com` 等需校内出口的域名。
   - `🛰️ 自建`：自动筛选私有文件里的自建节点（匹配 `osaka` / `reality` / `oracle`），并自动注入机场订阅里的普通 `select` 策略组（跳过带 `filter` / `include-all` 的自动过滤组与纯直连/拦截组），方便在任意应用场景下切到固定自建 IP。
5. **已内置的桌面端网络优化**：
   - **懒猫微服纯直连打洞**：将局域网网段、`6.6.6.6/32`、`2000::6666/128`、`fc03:1136:3800::/40` 排除出 TUN 与 Sniffer，`+.heiyu.space` 走懒猫 DNS `udp://[fc03:1136:3800::1]:53`，直连打洞无需走本地代理端口或 Cloudflare Tunnel。
   - **桌面 Tailscale 共存**：自动将 `100.64.0.0/10`、`fd7a:115c:a1e0::/48`、`+.ts.net` 排除出 TUN / fake-ip，与官方 Tailscale 客户端互不干扰。
   - **HPC SSH 防断连**：`eshell111.hpccube.com:65082` 及配置区内的 HPC IP 均写入 `tun.route-exclude-address`，重启 FlClash 内核不断开 SSH。
   - **复旦精准 DNS**：`+.fudan.edu.cn` 跟随 `system`（校内用校园 DHCP DNS、校外用运营商 DNS，避免校外打不开普通复旦站点）；仅 `cfff.fudan.edu.cn` 指定校内 DNS `61.129.42.6` + `real-ip` + 直连。
   - **OneDrive & 学术直连**：匹配 Windows 与 macOS 的 OneDrive 进程名并引用共用规则集。

---

## iOS 端配置（Stash）

在 Stash 中按需添加上面的 5 份远程覆写（均可独立开关）：

1. **学术期刊直连** & **OneDrive 直连**：添加即用；离开校园网时可单独关闭「学术期刊直连」，不影响 OneDrive 省流量。
2. **懒猫微服**：
   - 配合懒猫 iOS 客户端代理模式使用（`Lzc` 策略组默认走 `127.0.0.1:31086`，也可切 `DIRECT`）。
   - 安装后务必前往 Stash **「设置 → 网络设置 → 跳过路由」**，确认保留 `6.6.6.6/32` 和 `2000::6666/128`，并**移除 `fc00::/7`**。
3. **复旦大学**：
   - 添加覆写时会弹窗要求填写 `username` 和 `password`，参数仅保存在本机，后续远程更新覆写不会被清空。
   - 同样采用 `+.fudan.edu.cn -> system`、仅 `cfff.fudan.edu.cn -> 61.129.42.6` 的校内外防断连 DNS 策略。
4. **Tailscale**：
   - 启用后在 Stash 代理列表中打开 `Tailscale` 节点的 Tailscale 页面，通过浏览器完成交互登录（不写 `auth-key`）。
   - 登录成功后 Stash 默认自动接管 Tailnet Peer 地址与 MagicDNS，无需手写分流规则。
5. **Oracle Always Free 自建节点**：
   - 在 Stash 中新建一份**本地覆写**，复制 [`stash/private-nodes.example.stoverride`](stash/private-nodes.example.stoverride) 的内容并填写真实节点信息（切勿订阅示例文件本身）。

---

## 日常维护

- **增删学术 / OneDrive 域名**：直接编辑 [`rules/academic-direct.yaml`](rules/academic-direct.yaml) 或 [`rules/onedrive-domain.yaml`](rules/onedrive-domain.yaml) 并推送，FlClash 与 Stash 自动同步更新。
- **增删 HPC IP / 校内域名 / 进程名**：直接编辑 [`flclash.js`](flclash.js) 顶部的 `CONFIG` 配置块并推送，无需运行任何构建命令。
- 每次提交由 GitHub Actions 自动校验 JS 语法与核心合并逻辑、YAML 格式以及敏感信息防泄露。
