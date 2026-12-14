# 代理覆写

桌面端用 FlClash，iOS 用 Stash。两边都吃同一套 Mihomo 规则，但客户端的覆写格式不同。这个仓库按公私拆开：

- 会经常改的规则、策略组和懒猫 / Tailscale 逻辑放在公开文件里，用 GitHub 或 Cloudflare Pages 同步。
- 复旦账号密码和 Osaka 节点留在每台设备本地。公开文件里只有占位符。

原先那份单文件脚本里的复旦密码和 Reality 密钥已经出现在对话里。填本地文件之前先把这两样换掉。

## 订阅地址

合并到 `main` 之后，默认地址是：

| 用途 | 地址 |
| --- | --- |
| FlClash 脚本 | `https://raw.githubusercontent.com/1JunGu/my-web/main/site/flclash.js` |
| 懒猫微服 | `https://raw.githubusercontent.com/1JunGu/my-web/main/site/stash/lazycat.stoverride` |
| Tailscale | `https://raw.githubusercontent.com/1JunGu/my-web/main/site/stash/tailscale.stoverride` |
| 复旦大学 | `https://raw.githubusercontent.com/1JunGu/my-web/main/site/stash/fudan.stoverride` |
| 学术与 OneDrive 直连 | `https://raw.githubusercontent.com/1JunGu/my-web/main/site/stash/direct-common.stoverride` |

国内如果 `raw.githubusercontent.com` 不稳定，把 `proxy-configs/base-url.txt` 改成自己的 Pages 域名，运行 `npm run build`，再提交 `site/`。Cloudflare Pages 的构建设置：

- 构建命令：`node proxy-configs/build.mjs`
- 输出目录：`site`
- 环境变量 `PUBLIC_BASE_URL`：Pages 分配到的 `https://<project>.pages.dev`，或自己绑的域名。第一次部署看到域名后再填，然后重新部署一次，这样文件里的规则地址才会指向 Pages。

## 桌面端

1. 复制 `proxy-configs/private/private-proxies.example.yaml` 为 `private-proxies.yaml`，填入换过的复旦账号和 Osaka 节点。
2. 继续用 WebDAV 在 macOS 和 Windows 之间同步这个文件。把它放到 FlClash 使用的 Mihomo 家目录，文件名保持 `private-proxies.yaml`。脚本通过 `proxy-provider` 读取 `./private-proxies.yaml`。
3. FlClash 里添加脚本，地址用上面的 `flclash.js`，再给订阅套上这个脚本覆写。
4. `🏫 学校` 选「复旦大学」。`🛰️ 自建` 选 Osaka。这两个名字来自私有文件，不会被写进链式入口或住宅 IP 策略组。
5. `懒猫微服策略` 默认是 DIRECT。猫客户端改成代理模式后，再把这个组改成「懒猫微服」。懒猫模块会按共存指南把局域网网段排除出 TUN。SSH 和集群地址写在公开的桌面模块 `02-ssh-hpc.js` 里；如果这些地址不想公开，把该文件移出仓库再构建。

家目录对不上时，只改 `proxy-configs/flclash/modules/00-lib.js` 里的 `PRIVATE_PROXIES_PATH`，然后重新构建。

## iOS

在 Stash 里分别添加这几份远程覆写：

1. 学术与 OneDrive 直连
2. 懒猫微服。安装后到「设置 → 网络设置 → 跳过路由」，保留 `6.6.6.6/32` 和 `2000::6666/128`，去掉 `fc00::/7`。
3. 复旦大学。安装时填写账号和密码，之后远程更新会保留这两项。
4. Tailscale。启用后打开该节点的 Tailscale 页面，用浏览器登录。不要把 auth-key 写进仓库。

Osaka 节点一年几乎不变：把 `proxy-configs/stash/private-nodes.example.stoverride` 的内容做成一份只存在手机上的本地覆写。不要订阅示例文件本身。

## 改规则

共用域名在 `proxy-configs/rules/`。桌面端逻辑在 `proxy-configs/flclash/modules/`，按文件名顺序拼进一个 `main(config)`。iOS 每个功能一份 `proxy-configs/stash/*.stoverride`。

改完运行：

```bash
npm test
```

`npm test` 会重新生成 `site/` 和 `proxy-configs/flclash/dist/flclash.js`，并检查脚本不会把自建节点塞进带过滤器的策略组，也不会把密码写进公开脚本。
