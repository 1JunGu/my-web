# 多端代理覆写仓库（FlClash & Stash）

遵循 **奥卡姆剃刀** 与 **所见即所得** 原则：零构建脚本、零产物副本，仓库里的文件即最终配置。

- **桌面端（macOS / Windows）**：使用 **FlClash**，单文件脚本 [`flclash.js`](flclash.js) 内置私有节点占位符，复制到 FlClash 本地替换后通过 **FlClash 自带的 WebDAV 同步**在多端自动同步，无需额外维护本地 YAML 文件。
- **iOS 端**：使用 **Stash**，按场景拆分 5 份可独立开关的 `.stoverride`。
- **共用规则集**：学术期刊直连与 OneDrive 直连放在 [`rules/`](rules/) 作为三端唯一真源。
- **公私分离**：公开仓库只保留 `YOUR_...` 占位符，不保存任何真实密码、UUID 或 Reality 密钥。

## 目录结构

```text
.
├── flclash.js                             # 桌面端 FlClash 统一覆写脚本（顶部为 PRIVATE_NODES 占位符 + CONFIG）
├── rules/
│   ├── academic-direct.yaml               # 学术期刊与科研数据直连（三端共用）
│   └── onedrive-domain.yaml               # OneDrive / SharePoint 同步直连（三端共用）
└── stash/
    ├── academic-direct.stoverride         # iOS：学术直连（校外可单独关闭）
    ├── onedrive-direct.stoverride         # iOS：OneDrive 直连
    ├── lazycat.stoverride                 # iOS：懒猫微服共存（127.0.0.1:31086）
    ├── fudan.stoverride                   # iOS：校园网代理 + 校内外精准 DNS
    ├── tailscale.stoverride               # iOS：Tailscale 原生节点（解决单 VPN 冲突）
    └── private-nodes.example.stoverride   # iOS：Oracle 自建节点本地覆写模板（勿订阅）
```

## 订阅与模板直链

| 平台 | 用途 | 地址 |
| --- | --- | --- |
| FlClash (macOS / Windows) | 桌面端统一脚本（复制后填占位符） | `https://raw.githubusercontent.com/1JunGu/my-web/main/flclash.js` |
| Stash (iOS) | 学术期刊直连 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/academic-direct.stoverride` |
| Stash (iOS) | OneDrive 直连 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/onedrive-direct.stoverride` |
| Stash (iOS) | 懒猫微服共存 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/lazycat.stoverride` |
| Stash (iOS) | 校园网（代理 + DNS） | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/fudan.stoverride` |
| Stash (iOS) | Tailscale 原生节点 | `https://raw.githubusercontent.com/1JunGu/my-web/main/stash/tailscale.stoverride` |

---

## 桌面端配置（FlClash：macOS & Windows）

1. **复制到 FlClash 本地脚本**：打开 [`flclash.js`](flclash.js)（或从上面的直链获取），在 FlClash 中新建脚本并粘贴内容。
2. **替换顶部占位符**：把脚本顶部 `PRIVATE_NODES` 里的 `YOUR_...` 替换成真实的学校代理账号密码与 Oracle Always Free（Osaka VLESS-REALITY）参数。
   - 若暂时只填其中一项（例如只填 Oracle 节点、暂不填学校账号），另一项保留 `YOUR_...` 占位符即可，脚本会自动跳过未配置节点并让对应策略组安全回退到 `DIRECT`。
3. **绑定主订阅并同步**：将脚本绑定到主订阅（如 GLaDOS），然后在 FlClash 设置中开启自带的 **WebDAV 同步**，即可在 macOS 与 Windows 之间自动同步这份已填好凭据的脚本。
4. **策略组说明**：
   - `🏫 学校`：包含学校代理节点（若已填写）与 `DIRECT`，用于 `caixin.com` 等需校内出口的域名，绝不泄露进普通策略组。
   - `🛰️ 自建`：包含 `PRIVATE_NODES.selfHosted` 中已填写的自建节点（支持追加多个）与 `DIRECT`，并自动将 `🛰️ 自建` 注入机场订阅里的普通 `select` 策略组（跳过带 `filter` / `include-all` 的自动过滤组与纯直连/拦截组），方便在任意应用场景下切到固定自建 IP。
5. **已内置的桌面端网络优化**：
   - **懒猫微服纯直连打洞**：将局域网网段、`6.6.6.6/32`、`2000::6666/128`、`fc03:1136:3800::/40` 排除出 TUN 与 Sniffer，`+.heiyu.space` 走懒猫 DNS `udp://[fc03:1136:3800::1]:53`，直连打洞无需走本地代理端口或 Cloudflare Tunnel。
   - **桌面 Tailscale 共存**：自动将 `100.64.0.0/10`、`fd7a:115c:a1e0::/48`、`+.ts.net` 排除出 TUN / fake-ip，与官方 Tailscale 客户端互不干扰。
   - **HPC SSH 防断连**：`eshell111.hpccube.com:65082` 及配置区内的 HPC IP 均写入 `tun.route-exclude-address`，重启 FlClash 内核不断开 SSH。同时排除 eshell 解析网段 `221.11.21.0/24`，使其绕过 TUN 网卡（TUN MTU 9000 高于物理网卡 1500，传大文本会 broken pipe）。
  - **TUN MTU 限制**：脚本强制 `tun.mtu = 1400`（`CONFIG.tunMtu`）。mihomo 默认 TUN MTU 为 9000，高于物理网卡 1500，TCP 按大 MSS 协商后 SSH 传大文本（尤其是 agent 场景）会 broken pipe；统一降低 MTU 后与目标 IP 无关，eshell 换地址也无需再维护排除网段。若物理网络为 1500 可改为 1500，不建议低于 1280。
   - **校园网精准 DNS**：学校主域名跟随 `system`（校内用校园 DHCP DNS、校外用运营商 DNS，避免校外打不开普通校内站点）；仅纯校内计算平台域名单独指定校内 DNS + `real-ip` + 直连，并开启 `direct-nameserver-follow-policy: true`。
   - **OneDrive & 学术直连**：匹配 Windows 与 macOS 的 OneDrive 进程名并引用共用规则集（学术/OneDrive 域名在仓库修改后，本地脚本无需重填占位符也会自动拉取最新规则集）。
   - **Grok Bot 本机转发兼容（保留 TUN 模式）**：
     - 独立分区维护经本机转发的国内电商（`taobao.com`、`tmall.com`、`alicdn.com`、`mmstat.com`、`jd.com`、`360buyimg.com`、`360buy.com`）与 IP 探测站（`cip.cc`、`myip.ipip.net`），与学术/OneDrive 规则区分开：同步写入 `fake-ip-filter`、`nameserver-policy`（`system` / `udp://223.5.5.5:53#DIRECT`）与置顶 `DIRECT` 规则，保留 TUN 模式的同时返回真实公网 IP（避免被 Grok Bot 桌面端以 `refused_private` / `not_allowlisted` 拦截 `198.18.x.x`），并确保流量统一走本地网络直连出口；同时保留这些公网域名的 Sniffer 嗅探，保证共享 CDN IP 上仍能稳定按域名命中 `DIRECT`。
     - 不新建额外的 Grok Bot 策略组；Grok Bot 云端控制面流量继续沿用订阅原有的 SpaceXSI 策略组（若为普通 `select` 组会自动注入 `🛰️ 自建`）。
     - **工作站核对清单**：确认 FlClash 客户端 DNS 覆写未覆盖 `fake-ip-filter` / `nameserver-policy`，在订阅原有的 SpaceXSI 策略组中固定一个稳定代理节点（避免直连与自动切换）并保持电脑不休眠；配置生效后在 WORKSTATION 重开「通过这台电脑转发流量」，再复测 `cip.cc` 和 `myip.ipip.net` 并确认连接计数开始增长。

> [!WARNING]
> **内网/私有 DNS 分流与 FlClash 客户端设置提醒**
>
> 对于公网 DNS 无记录、仅内网 DNS 可解析到私网 IP（如 `10.0.0.0/8`）的域名，脚本通过以下机制同时保障**系统代理**与 **TUN 模式**连通：
> - **`nameserver-policy` 置顶与 `#DIRECT`**：Mihomo 对 `nameserver-policy` 按自上而下先命中优先（`OrderedMap`）执行，脚本会将精准内网域名置顶于宽泛父域与订阅原有策略（如 `geosite:cn`）之前，并为内网 DNS 追加 `#DIRECT`，避免开启 `respect-rules` 时查询误走代理。
> - **`fake-ip-filter` + TUN 路由排除**：TUN 模式下命中 `fake-ip-filter` 的域名会跳过 `198.18.0.0/16` Fake-IP，直接向内网 DNS 解析出真实私网 IP，并借助 `tun.route-exclude-address` 走物理网卡直连。
>
> **客户端侧务必核对两项设置**，否则即使分流规则已命中 `DIRECT`，仍可能报 `dns resolve failed: couldn't find ip`：
> 1. **关闭 FlClash 的 DNS 覆写**：客户端界面中的 DNS 覆写会在 JS 脚本之后生效（旧版请关闭「覆写 DNS」总开关；v0.9.0+ 请取消勾选 `nameserver-policy`、`direct-nameserver*`、`fake-ip-filter` 等字段覆写），以免顶掉脚本生成的 DNS 策略。
> 2. **关闭浏览器自定义安全 DNS（DoH）**：若浏览器指定了外部公网 DoH，在 TUN 模式下会绕过系统/内核 DNS 导致纯内网域名无法解析；建议关闭或设为「使用当前服务提供商」。

---

## iOS 端配置（Stash）

在 Stash 中按需添加上面的 5 份远程覆写（均可独立开关）：

1. **学术期刊直连** & **OneDrive 直连**：添加即用；离开校园网时可单独关闭「学术期刊直连」，不影响 OneDrive 省流量。
2. **懒猫微服**：
   - 配合懒猫 iOS 客户端代理模式使用（`Lzc` 策略组指向 `127.0.0.1:31086`）。
   - 安装后务必前往 Stash **「设置 → 网络设置 → 跳过路由」**，确认保留 `6.6.6.6/32` 和 `2000::6666/128`，并**移除 `fc00::/7`**。
3. **校园网（代理 + DNS）**：
   - 添加覆写时会弹窗要求填写 `username` 和 `password`，参数仅保存在本机，后续远程更新覆写不会被清空。
   - 同样采用学校主域名走 `system`、仅纯校内计算平台域名走校内 DNS 的校内外防断连 DNS 策略。
4. **Tailscale**：
   - 启用后在 Stash 代理列表中打开 `Tailscale` 节点的 Tailscale 页面，通过浏览器完成交互登录（不写 `auth-key`）。
   - 登录成功后 Stash 默认自动接管 Tailnet Peer 地址与 MagicDNS，无需手写分流规则。
5. **Oracle Always Free 自建节点（及设计取舍）**：
   - 在 Stash 中新建一份**本地覆写**，复制 [`stash/private-nodes.example.stoverride`](stash/private-nodes.example.stoverride) 的内容并填写真实节点信息（切勿订阅示例文件本身）。
   - **为什么 iOS 端不把自建节点强行注入机场原有策略组**：Stash 的 `.stoverride` 不支持定向修改已有 `proxy-groups` 数组里的静态 `proxies` 列表（如机场写死的 `Default Proxy` / `OpenAI` / `Streaming`）。虽然技术上可以通过 `proxy-providers` 拆解订阅并自建主配置，但**没有必要为了引入自建节点而破坏原有的托管订阅地址**（会显著增加后续维护成本，违背奥卡姆剃刀原则）。因此 iOS 端保持原订阅完整不动，仅维护独立的 `🛰️ 自建` 策略组；若个别服务需要固定自建 IP，在本机覆写里按需补充几条置顶 `GEOSITE`/域名规则指向 `🛰️ 自建`，或临时切换 Stash 全局模式即可。

---

## 日常维护

- **增删学术 / OneDrive 域名**：直接编辑 [`rules/academic-direct.yaml`](rules/academic-direct.yaml) 或 [`rules/onedrive-domain.yaml`](rules/onedrive-domain.yaml) 并推送，FlClash（即使本地化改过占位符）与 Stash 都会自动拉取最新规则集。
- **增删 HPC IP / 自建节点 / Grok Bot 转发直连域名**：直接在 FlClash 本地脚本里修改 `PRIVATE_NODES` 或 `CONFIG`（如 `grokBotDirectDomainSuffixes`、`grokBotDirectExactDomains`）并通过 FlClash WebDAV 同步，需要归档公开变更时再同步更新仓库里的 [`flclash.js`](flclash.js)。
- 每次提交由 GitHub Actions 自动校验 JS 语法与核心合并逻辑、YAML 格式，以及确保 `flclash.js` 中所有敏感字段均为 `YOUR_...` 占位符。
