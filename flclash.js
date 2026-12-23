// FlClash (macOS / Windows) 统一覆写脚本 — 零构建、所见即所得
// 仓库地址：https://github.com/1JunGu/my-web
// 模板地址：https://raw.githubusercontent.com/1JunGu/my-web/main/flclash.js
//
// 使用方式：
// 1. 将本脚本复制到 FlClash 本地新建脚本，替换下方 PRIVATE_NODES 中的 YOUR_... 占位符。
// 2. 开启 FlClash 自带的 WebDAV 同步，即可自动在 macOS / Windows 之间同步这份已填入凭据的脚本。
// 3. 切勿把填好真实密码/密钥的脚本提交回公开 Git 仓库。

function main(config) {
  config = config || {};

  // =========================================================================
  // 1. 私有节点配置区（复制到 FlClash 本地后替换 YOUR_... 占位符）
  //    未替换占位符（仍含 YOUR_）的节点会被自动跳过，不会导致内核报错。
  // =========================================================================
  var PRIVATE_NODES = {
    // 复旦图书馆代理（加入「🏫 学校」策略组，不会泄露到普通策略组）
    fudan: {
      name: "复旦大学",
      type: "http",
      server: "libproxy.fudan.edu.cn",
      port: 8080,
      username: "YOUR_FUDAN_USERNAME",
      password: "YOUR_FUDAN_PASSWORD",
      "skip-cert-verify": true,
    },

    // Oracle Always Free 等自建节点列表（加入「🛰️ 自建」策略组，支持追加多个节点）
    selfHosted: [
      {
        name: "Osaka-VLESS-REALITY",
        type: "vless",
        server: "YOUR_VPS_HOST",
        port: 443,
        uuid: "YOUR_UUID",
        network: "tcp",
        flow: "xtls-rprx-vision",
        tls: true,
        servername: "YOUR_REALITY_SERVERNAME",
        "client-fingerprint": "chrome",
        "reality-opts": {
          "public-key": "YOUR_REALITY_PUBLIC_KEY",
          "short-id": "YOUR_REALITY_SHORT_ID",
          "support-x25519mlkem768": true,
        },
      },
    ],
  };

  // =========================================================================
  // 2. 通用配置区（日常增删规则/IP 只需要改这里）
  // =========================================================================
  var CONFIG = {
    // 共用规则集直链前缀
    rulesBaseUrl: "https://raw.githubusercontent.com/1JunGu/my-web/main/rules",

    // 策略组名称与校内出口域名
    schoolGroupName: "🏫 学校",
    schoolDomains: ["caixin.com"],
    selfHostedGroupName: "🛰️ 自建",

    // 复旦校园网 DNS：全域名跟随当前物理网卡 system DNS（避免校外打不开普通复旦网站），
    // 仅对明确需要校内解析的域名指定校内 DNS（带 #DIRECT 防止订阅开启 respect-rules 时误走代理）
    fudanCampusDns: ["udp://61.129.42.6:53#DIRECT"],
    fudanInternalDomains: ["cfff.fudan.edu.cn"],

    // HPC SSH 防断连（写入 tun.route-exclude-address，内核重启不断开 SSH）
    hpcSshHosts: [
      { domain: "eshell111.hpccube.com", port: 65082 },
    ],
    hpcExcludeAddresses: [
      "114.214.212.188/32",
      "222.195.74.63/32",
      "40.0.1.78/32",
      "40.0.1.60/32",
      "60.245.128.10/32",
      "10.158.205.230/32",
    ],

    // 懒猫微服（桌面端纯直连打洞，不走代理端口）
    lazycatDns: ["udp://[fc03:1136:3800::1]:53"],
    lazycatProcesses: ["懒猫微服", "lzc-core.darwin", "lzc-core.exe"],
    lazycatDomains: ["heiyu.space", "lazycat.cloud", "lazycatmicroserver.com"],
    lazycatExcludeAddresses: [
      "6.6.6.6/32",
      "2000::6666/128",
      "fc03:1136:3800::/40",
      "10.0.0.0/8",
      "172.16.0.0/12",
      "169.254.0.0/16",
      "192.168.0.0/16",
      "127.0.0.0/8",
      "fd00::/8",
      "fe80::/10",
      "::1/128",
    ],

    // 桌面端官方 Tailscale 共存（避免与 TUN 冲突）
    tailscaleExcludeAddresses: [
      "100.64.0.0/10",
      "fd7a:115c:a1e0::/48",
    ],

    // OneDrive 桌面客户端进程名（Windows + macOS）
    onedriveProcesses: [
      "OneDrive.exe",
      "OneDriveStandaloneUpdater.exe",
      "FileCoAuth.exe",
      "OneDrive",
      "OneDrive File Provider",
    ],

    // Grok Bot 桌面端（独立「🤖 Grok Bot」策略组 + TUN 模式下本机转发直连白名单）
    // - 代理域名走独立手动策略组，固定单个稳定节点，避免自动测速切节点导致转发隧道频繁离线
    // - 留空 grokBotPreferredProxies 时：若已配置自建节点则默认首选「🛰️ 自建」，否则在 FlClash 面板手动固定一个稳定节点
    // - 直连域名在保留 TUN 时同步写入 fake-ip-filter（返回真实公网 IP，避免 refused_private / not_allowlisted）、
    //   nameserver-policy（走本地/国内直连 DNS）与置顶 DIRECT 规则（确保出口留在本地网络）
    grokBotGroupName: "🤖 Grok Bot",
    grokBotPreferredProxies: [],
    grokBotDirectDns: ["system", "udp://223.5.5.5:53#DIRECT"],
    grokBotProxyDomainSuffixes: [
      "cursorvm.com",
      "cursor.sh",
      "cursor-cdn.com",
      "cursorapi.com",
      "cursor.com",
      "spacexsi.com",
      "grokbot.com",
      "grok.com",
      "grokusercontent.com",
      "x.ai",
    ],
    grokBotProxyExactDomains: [
      "agent-stores.s3.us-east-1.amazonaws.com",
      "agent-stores.s3.amazonaws.com",
      "anysphere-binaries.s3.us-east-1.amazonaws.com",
    ],
    grokBotDirectDomainSuffixes: [
      "taobao.com",
      "tmall.com",
      "alicdn.com",
      "mmstat.com",
      "jd.com",
      "360buyimg.com",
      "360buy.com",
      "cip.cc",
    ],
    grokBotDirectExactDomains: [
      "myip.ipip.net",
    ],
  };

  // =========================================================================
  // 3. 工具函数（幂等合并，重复执行不会产生脏数据）
  // =========================================================================
  function prependUnique(oldList, newList) {
    var base = Array.isArray(oldList) ? oldList : [];
    var seen = {};
    var out = [];
    var i;
    var item;
    for (i = 0; i < newList.length; i++) {
      item = newList[i];
      if (seen[item]) continue;
      seen[item] = true;
      out.push(item);
    }
    for (i = 0; i < base.length; i++) {
      item = base[i];
      if (seen[item]) continue;
      seen[item] = true;
      out.push(item);
    }
    return out;
  }

  function appendUnique(oldList, items) {
    var out = Array.isArray(oldList) ? oldList.slice() : [];
    var i;
    for (i = 0; i < items.length; i++) {
      if (out.indexOf(items[i]) === -1) out.push(items[i]);
    }
    return out;
  }

  function ensureObject(parent, key) {
    var val = parent[key];
    if (!val || typeof val !== "object" || Array.isArray(val)) {
      val = {};
      parent[key] = val;
    }
    return val;
  }

  function hasPlaceholder(val) {
    if (typeof val === "string") {
      return val.indexOf("YOUR_") === 0;
    }
    if (Array.isArray(val)) {
      var i;
      for (i = 0; i < val.length; i++) {
        if (hasPlaceholder(val[i])) return true;
      }
      return false;
    }
    if (val && typeof val === "object") {
      var keys = Object.keys(val);
      var k;
      for (k = 0; k < keys.length; k++) {
        if (hasPlaceholder(val[keys[k]])) return true;
      }
    }
    return false;
  }

  function upsertProxy(proxy) {
    var proxies = Array.isArray(config.proxies) ? config.proxies : [];
    var next = [];
    var found = false;
    var i;
    for (i = 0; i < proxies.length; i++) {
      if (proxies[i] && proxies[i].name === proxy.name) {
        if (!found) next.push(proxy);
        found = true;
        continue;
      }
      next.push(proxies[i]);
    }
    if (!found) next.push(proxy);
    config.proxies = next;
  }

  function addRealIpFilter(blacklistEntries, ruleEntries) {
    var dns = ensureObject(config, "dns");
    var mode = dns["fake-ip-filter-mode"] || "blacklist";
    if (!dns["fake-ip-filter-mode"]) {
      dns["fake-ip-filter-mode"] = "blacklist";
    }
    if (mode === "whitelist") return;
    dns["fake-ip-filter"] = prependUnique(
      dns["fake-ip-filter"],
      mode === "rule" ? ruleEntries : blacklistEntries
    );
  }

  function upsertRuleProvider(name, filename) {
    var providers = ensureObject(config, "rule-providers");
    providers[name] = {
      type: "http",
      behavior: "classical",
      format: "yaml",
      interval: 3600,
      url: CONFIG.rulesBaseUrl + "/" + filename,
      path: "./ruleset/" + filename,
    };
  }

  function prependGroups(groups) {
    var names = {};
    var i;
    for (i = 0; i < groups.length; i++) {
      names[groups[i].name] = true;
    }
    var existing = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
    var rest = [];
    for (i = 0; i < existing.length; i++) {
      if (!existing[i] || names[existing[i].name]) continue;
      rest.push(existing[i]);
    }
    config["proxy-groups"] = groups.concat(rest);
  }

  function isBuiltinActionOnly(proxies) {
    var builtins = {
      DIRECT: true,
      REJECT: true,
      "REJECT-DROP": true,
      PASS: true,
    };
    var i;
    for (i = 0; i < proxies.length; i++) {
      if (!builtins[proxies[i]]) return false;
    }
    return true;
  }

  function isInfoDummyProxy(proxy) {
    if (!proxy || !proxy.name) return true;
    if (
      proxy.server === "127.0.0.1" ||
      proxy.server === "0.0.0.0" ||
      proxy.server === "::1"
    ) {
      return true;
    }
    return /剩余|流量|到期|过期|重置|官网|套餐|群组|频道|通知|更新|维护|客服|expire|traffic|reset/i.test(
      proxy.name
    );
  }

  // =========================================================================
  // 4. DNS、Sniffer 与 TUN 旁路（懒猫打洞 / Tailscale / HPC / 复旦 / Grok Bot）
  // =========================================================================
  var dns = ensureObject(config, "dns");
  dns.enable = true;
  dns.ipv6 = true;
  dns["direct-nameserver-follow-policy"] = true;

  var existingPolicy = ensureObject(dns, "nameserver-policy");
  var nextPolicy = {};

  var realIpBlacklist = [];
  var realIpRules = [];
  var snifferSkipDomains = [];
  var i;

  // 复旦纯校内域名（如 cfff.fudan.edu.cn）：必须置顶于 +.fudan.edu.cn 与订阅原有 geosite:cn 之前，
  // 单独走校内 DNS + real-ip，不波及其他 fudan.edu.cn
  for (i = 0; i < CONFIG.fudanInternalDomains.length; i++) {
    var internalDomain = CONFIG.fudanInternalDomains[i];
    nextPolicy[internalDomain] = CONFIG.fudanCampusDns.slice();
    nextPolicy["+." + internalDomain] = CONFIG.fudanCampusDns.slice();
    realIpBlacklist.push(internalDomain);
    realIpBlacklist.push("+." + internalDomain);
    realIpRules.push("DOMAIN-SUFFIX," + internalDomain + ",real-ip");
    snifferSkipDomains.push(internalDomain);
    snifferSkipDomains.push("+." + internalDomain);
  }

  nextPolicy["+.fudan.edu.cn"] = ["system"];
  nextPolicy["+.heiyu.space"] = CONFIG.lazycatDns.slice();

  // Grok Bot 经本机转发的国内电商与 IP 探测域名：
  // 保留 TUN + Fake-IP 模式的同时，对这些域名返回真实公网 IP（避免触发 refused_private / not_allowlisted），
  // 并置顶使用本地/国内直连 DNS 解析，不加入 sniffer.skip-domain 以便 TUN 入站按域名稳定命中 DIRECT。
  for (i = 0; i < CONFIG.grokBotDirectDomainSuffixes.length; i++) {
    var grokDirectSuffix = CONFIG.grokBotDirectDomainSuffixes[i];
    nextPolicy["+." + grokDirectSuffix] = CONFIG.grokBotDirectDns.slice();
    realIpBlacklist.push("+." + grokDirectSuffix);
    realIpRules.push("DOMAIN-SUFFIX," + grokDirectSuffix + ",real-ip");
  }
  for (i = 0; i < CONFIG.grokBotDirectExactDomains.length; i++) {
    var grokDirectExact = CONFIG.grokBotDirectExactDomains[i];
    nextPolicy[grokDirectExact] = CONFIG.grokBotDirectDns.slice();
    realIpBlacklist.push(grokDirectExact);
    realIpRules.push("DOMAIN," + grokDirectExact + ",real-ip");
  }

  // 保留订阅原有 nameserver-policy，但排在自定义精准策略之后，避免被 geosite:cn 等宽泛规则截胡
  var existingPolicyKeys = Object.keys(existingPolicy);
  for (i = 0; i < existingPolicyKeys.length; i++) {
    var policyKey = existingPolicyKeys[i];
    if (!Object.prototype.hasOwnProperty.call(nextPolicy, policyKey)) {
      nextPolicy[policyKey] = existingPolicy[policyKey];
    }
  }
  dns["nameserver-policy"] = nextPolicy;

  // 懒猫域名：绕过 fake-ip 与 sniffer
  for (i = 0; i < CONFIG.lazycatDomains.length; i++) {
    var lzcDomain = CONFIG.lazycatDomains[i];
    realIpBlacklist.push("+." + lzcDomain);
    realIpRules.push("DOMAIN-SUFFIX," + lzcDomain + ",real-ip");
    snifferSkipDomains.push("+." + lzcDomain);
  }

  // Tailscale MagicDNS：绕过 fake-ip 与 sniffer
  realIpBlacklist.push("+.ts.net");
  realIpRules.push("DOMAIN-SUFFIX,ts.net,real-ip");
  snifferSkipDomains.push("+.ts.net");

  // HPC SSH 域名：绕过 fake-ip 与 sniffer
  for (i = 0; i < CONFIG.hpcSshHosts.length; i++) {
    var sshDomain = CONFIG.hpcSshHosts[i].domain;
    realIpBlacklist.push(sshDomain);
    realIpRules.push("DOMAIN," + sshDomain + ",real-ip");
    snifferSkipDomains.push(sshDomain);
  }

  addRealIpFilter(realIpBlacklist, realIpRules);

  var skipAddresses = CONFIG.lazycatExcludeAddresses
    .concat(CONFIG.tailscaleExcludeAddresses)
    .concat(CONFIG.hpcExcludeAddresses);

  var sniffer = ensureObject(config, "sniffer");
  sniffer["skip-domain"] = appendUnique(sniffer["skip-domain"], snifferSkipDomains);
  sniffer["skip-src-address"] = appendUnique(sniffer["skip-src-address"], skipAddresses);
  sniffer["skip-dst-address"] = appendUnique(sniffer["skip-dst-address"], skipAddresses);

  var tun = ensureObject(config, "tun");
  tun["route-exclude-address"] = prependUnique(
    tun["route-exclude-address"],
    skipAddresses.concat(["224.0.0.0/4"])
  );

  // =========================================================================
  // 5. 私有节点注入与策略组（🏫 学校 / 🛰️ 自建 / 🤖 Grok Bot）
  // =========================================================================
  var fudanProxyName =
    PRIVATE_NODES.fudan && PRIVATE_NODES.fudan.name
      ? PRIVATE_NODES.fudan.name
      : "";
  var schoolProxies = [];
  if (PRIVATE_NODES.fudan && !hasPlaceholder(PRIVATE_NODES.fudan)) {
    upsertProxy(PRIVATE_NODES.fudan);
    schoolProxies.push(PRIVATE_NODES.fudan.name);
  }
  schoolProxies.push("DIRECT");

  var selfHostedNodeNames = {};
  var selfHostedProxies = [];
  if (Array.isArray(PRIVATE_NODES.selfHosted)) {
    for (i = 0; i < PRIVATE_NODES.selfHosted.length; i++) {
      var node = PRIVATE_NODES.selfHosted[i];
      if (!node || hasPlaceholder(node)) continue;
      upsertProxy(node);
      selfHostedProxies.push(node.name);
      selfHostedNodeNames[node.name] = true;
    }
  }
  selfHostedProxies.push("DIRECT");
  var hasSelfHosted = selfHostedProxies.length > 1;

  // 收集订阅里的真实单节点（排除复旦节点、自建节点与流量/到期提示伪节点），
  // 供「🤖 Grok Bot」手动固定单个稳定节点，避免自动测速组切节点导致转发隧道频繁离线。
  var allProxies = Array.isArray(config.proxies) ? config.proxies : [];
  var allSubProxies = [];
  var filteredSubProxies = [];
  var subProxySet = {};
  for (i = 0; i < allProxies.length; i++) {
    var p = allProxies[i];
    if (!p || !p.name) continue;
    if (p.name === fudanProxyName || selfHostedNodeNames[p.name]) continue;
    if (subProxySet[p.name]) continue;
    subProxySet[p.name] = true;
    allSubProxies.push(p.name);
    if (!isInfoDummyProxy(p)) {
      filteredSubProxies.push(p.name);
    }
  }
  var candidateSubProxies =
    filteredSubProxies.length > 0 ? filteredSubProxies : allSubProxies;

  var grokBotProxies = [];
  var grokBotPreferred = Array.isArray(CONFIG.grokBotPreferredProxies)
    ? CONFIG.grokBotPreferredProxies
    : [];
  for (i = 0; i < grokBotPreferred.length; i++) {
    var pref = grokBotPreferred[i];
    if (
      (pref === CONFIG.selfHostedGroupName && hasSelfHosted) ||
      subProxySet[pref] ||
      selfHostedNodeNames[pref]
    ) {
      grokBotProxies.push(pref);
    }
  }
  if (hasSelfHosted) {
    grokBotProxies = appendUnique(
      grokBotProxies,
      [CONFIG.selfHostedGroupName].concat(candidateSubProxies)
    );
  } else {
    grokBotProxies = appendUnique(
      grokBotProxies,
      candidateSubProxies.concat([CONFIG.selfHostedGroupName])
    );
  }

  var grokBotGroup = {
    name: CONFIG.grokBotGroupName,
    type: "select",
    proxies: grokBotProxies,
  };
  var existingProviders = config["proxy-providers"];
  if (
    candidateSubProxies.length === 0 &&
    existingProviders &&
    typeof existingProviders === "object" &&
    !Array.isArray(existingProviders)
  ) {
    var providerNames = Object.keys(existingProviders);
    if (providerNames.length > 0) {
      grokBotGroup.use = providerNames;
    }
  }

  prependGroups([
    {
      name: CONFIG.schoolGroupName,
      type: "select",
      proxies: schoolProxies,
    },
    {
      name: CONFIG.selfHostedGroupName,
      type: "select",
      proxies: selfHostedProxies,
    },
    grokBotGroup,
  ]);

  // 将「🛰️ 自建」注入订阅里所有普通 select 策略组：
  // 跳过自定义组、带 filter/include-all/use 的自动过滤组，以及纯直连/拦截组，
  // 避免破坏正则过滤或把「复旦大学」泄露到普通场景组。
  var groups = config["proxy-groups"];
  for (i = 0; i < groups.length; i++) {
    var g = groups[i];
    if (!g || g.type !== "select") continue;
    if (
      g.name === CONFIG.schoolGroupName ||
      g.name === CONFIG.selfHostedGroupName ||
      g.name === CONFIG.grokBotGroupName
    ) {
      continue;
    }
    if (
      g.filter ||
      g["exclude-filter"] ||
      g["include-all"] ||
      g["include-all-proxies"] ||
      g["include-all-providers"] ||
      (Array.isArray(g.use) && g.use.length > 0)
    ) {
      continue;
    }
    if (!Array.isArray(g.proxies) || g.proxies.length === 0) continue;
    if (isBuiltinActionOnly(g.proxies)) continue;
    if (g.proxies.indexOf(CONFIG.selfHostedGroupName) === -1) {
      g.proxies = g.proxies.concat([CONFIG.selfHostedGroupName]);
    }
  }

  // =========================================================================
  // 6. 共用规则集与置顶分流规则（从上到下即最终匹配顺序）
  // =========================================================================
  upsertRuleProvider("onedrive-domain", "onedrive-domain.yaml");
  upsertRuleProvider("academic-direct", "academic-direct.yaml");

  var customRules = [];

  // (1) HPC SSH 直连
  for (i = 0; i < CONFIG.hpcSshHosts.length; i++) {
    customRules.push(
      "AND,((DOMAIN," +
        CONFIG.hpcSshHosts[i].domain +
        "),(DST-PORT," +
        CONFIG.hpcSshHosts[i].port +
        ")),DIRECT"
    );
  }

  // (2) 懒猫微服纯直连打洞
  for (i = 0; i < CONFIG.lazycatProcesses.length; i++) {
    customRules.push("PROCESS-NAME," + CONFIG.lazycatProcesses[i] + ",DIRECT");
  }
  for (i = 0; i < CONFIG.lazycatDomains.length; i++) {
    customRules.push("DOMAIN-SUFFIX," + CONFIG.lazycatDomains[i] + ",DIRECT");
  }
  customRules.push("IP-CIDR6,fc03:1136:3800::/40,DIRECT,no-resolve");
  customRules.push("IP-CIDR,6.6.6.6/32,DIRECT,no-resolve");
  customRules.push("IP-CIDR6,2000::6666/128,DIRECT,no-resolve");

  // (3) 桌面端官方 Tailscale 直连
  customRules.push("DOMAIN-SUFFIX,ts.net,DIRECT");
  customRules.push("IP-CIDR,100.64.0.0/10,DIRECT,no-resolve");
  customRules.push("IP-CIDR6,fd7a:115c:a1e0::/48,DIRECT,no-resolve");

  // (4) 复旦校内平台直连 & 需校内出口的域名走「🏫 学校」
  for (i = 0; i < CONFIG.fudanInternalDomains.length; i++) {
    customRules.push("DOMAIN-SUFFIX," + CONFIG.fudanInternalDomains[i] + ",DIRECT");
  }
  for (i = 0; i < CONFIG.schoolDomains.length; i++) {
    customRules.push(
      "DOMAIN-SUFFIX," + CONFIG.schoolDomains[i] + "," + CONFIG.schoolGroupName
    );
  }

  // (5) OneDrive 同步直连（进程 + 域名规则集）
  for (i = 0; i < CONFIG.onedriveProcesses.length; i++) {
    customRules.push("PROCESS-NAME," + CONFIG.onedriveProcesses[i] + ",DIRECT");
  }
  customRules.push("RULE-SET,onedrive-domain,DIRECT");

  // (6) 学术期刊直连（域名规则集）
  customRules.push("RULE-SET,academic-direct,DIRECT");

  // (7) Grok Bot 专属分流：
  // 经本机转发的电商与 IP 探测站直连；Grok Bot 云端控制面与隧道域名独立走「🤖 Grok Bot」，
  // 不按 PROCESS-NAME 分流，避免云端隧道与本机转发的目标站点流量互相干扰。
  for (i = 0; i < CONFIG.grokBotDirectDomainSuffixes.length; i++) {
    customRules.push(
      "DOMAIN-SUFFIX," + CONFIG.grokBotDirectDomainSuffixes[i] + ",DIRECT"
    );
  }
  for (i = 0; i < CONFIG.grokBotDirectExactDomains.length; i++) {
    customRules.push(
      "DOMAIN," + CONFIG.grokBotDirectExactDomains[i] + ",DIRECT"
    );
  }
  for (i = 0; i < CONFIG.grokBotProxyDomainSuffixes.length; i++) {
    customRules.push(
      "DOMAIN-SUFFIX," +
        CONFIG.grokBotProxyDomainSuffixes[i] +
        "," +
        CONFIG.grokBotGroupName
    );
  }
  for (i = 0; i < CONFIG.grokBotProxyExactDomains.length; i++) {
    customRules.push(
      "DOMAIN," +
        CONFIG.grokBotProxyExactDomains[i] +
        "," +
        CONFIG.grokBotGroupName
    );
  }

  config.rules = prependUnique(config.rules, customRules);

  return config;
}
