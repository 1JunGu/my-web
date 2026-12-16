// FlClash (macOS / Windows) 统一覆写脚本 — 零构建、所见即所得
// 仓库地址：https://github.com/1JunGu/my-web
// 订阅链接：https://raw.githubusercontent.com/1JunGu/my-web/main/flclash.js
//
// 敏感节点（复旦代理账号密码、Oracle Always Free 自建节点）不写在此文件中，
// 由每台电脑 Mihomo 家目录下的 ./private-proxies.yaml（WebDAV 同步）通过 proxy-provider 注入。

function main(config) {
  config = config || {};

  // =========================================================================
  // 1. 可编辑配置区（日常增删规则/IP 只需要改这里）
  // =========================================================================
  var CONFIG = {
    // 共用规则集直链前缀
    rulesBaseUrl: "https://raw.githubusercontent.com/1JunGu/my-web/main/rules",

    // 本地私有节点文件路径（相对于 Mihomo 家目录；若家目录对不上可改为绝对路径）
    privateProxiesPath: "./private-proxies.yaml",

    // 策略组名称与正则匹配
    schoolGroupName: "🏫 学校",
    schoolProxyFilter: "^复旦大学$",
    schoolDomains: ["caixin.com"],

    selfHostedGroupName: "🛰️ 自建",
    selfHostedProxyFilter: "(?i)osaka|reality|oracle",

    // 复旦校园网 DNS：全域名跟随当前物理网卡 system DNS（避免校外打不开普通复旦网站），
    // 仅对明确需要校内解析的域名指定校内 DNS
    fudanCampusDns: ["61.129.42.6"],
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
  };

  // =========================================================================
  // 2. 工具函数（幂等合并，重复执行不会产生脏数据）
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
      interval: 86400,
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

  // =========================================================================
  // 3. DNS、Sniffer 与 TUN 旁路（懒猫打洞 / Tailscale / HPC / 复旦）
  // =========================================================================
  var dns = ensureObject(config, "dns");
  dns.enable = true;
  dns.ipv6 = true;
  dns["direct-nameserver-follow-policy"] = true;

  var policy = ensureObject(dns, "nameserver-policy");
  policy["+.heiyu.space"] = CONFIG.lazycatDns.slice();
  policy["+.fudan.edu.cn"] = ["system"];

  var realIpBlacklist = [];
  var realIpRules = [];
  var snifferSkipDomains = [];
  var i;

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

  // 复旦纯校内域名（如 cfff.fudan.edu.cn）：单独走校内 DNS + real-ip，不波及其他 fudan.edu.cn
  for (i = 0; i < CONFIG.fudanInternalDomains.length; i++) {
    var internalDomain = CONFIG.fudanInternalDomains[i];
    policy[internalDomain] = CONFIG.fudanCampusDns.slice();
    policy["+." + internalDomain] = CONFIG.fudanCampusDns.slice();
    realIpBlacklist.push(internalDomain);
    realIpBlacklist.push("+." + internalDomain);
    realIpRules.push("DOMAIN-SUFFIX," + internalDomain + ",real-ip");
    snifferSkipDomains.push(internalDomain);
    snifferSkipDomains.push("+." + internalDomain);
  }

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
  // 4. 私有节点 Provider 与策略组（🏫 学校 / 🛰️ 自建）
  // =========================================================================
  var proxyProviders = ensureObject(config, "proxy-providers");
  proxyProviders.private = {
    type: "file",
    path: CONFIG.privateProxiesPath,
    interval: 86400,
    "health-check": {
      enable: true,
      url: "https://www.gstatic.com/generate_204",
      interval: 300,
    },
  };

  prependGroups([
    {
      name: CONFIG.schoolGroupName,
      type: "select",
      proxies: ["DIRECT"],
      use: ["private"],
      filter: CONFIG.schoolProxyFilter,
      "default-selected": "复旦大学",
      "empty-fallback": "DIRECT",
    },
    {
      name: CONFIG.selfHostedGroupName,
      type: "select",
      proxies: ["DIRECT"],
      use: ["private"],
      filter: CONFIG.selfHostedProxyFilter,
      "empty-fallback": "DIRECT",
    },
  ]);

  // 将「🛰️ 自建」注入订阅里所有普通 select 策略组：
  // 跳过自定义组、带 filter/include-all/use 的自动过滤组，以及纯直连/拦截组，
  // 避免破坏正则过滤或把「复旦大学」泄露到普通场景组。
  var groups = config["proxy-groups"];
  for (i = 0; i < groups.length; i++) {
    var g = groups[i];
    if (!g || g.type !== "select") continue;
    if (g.name === CONFIG.schoolGroupName || g.name === CONFIG.selfHostedGroupName) continue;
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
  // 5. 共用规则集与置顶分流规则（从上到下即最终匹配顺序）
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

  config.rules = prependUnique(config.rules, customRules);

  return config;
}
