// 复旦 DNS 和「学校」策略组。账号密码不在这个文件里，
// 由 Mihomo 家目录中的 private-proxies.yaml 通过 proxy-provider 注入。
ensurePrivateProvider(config);
dnsPolicy(config)["+.fudan.edu.cn"] = ["61.129.42.6"];
prependGroups(config, [
  {
    name: "🏫 学校",
    type: "select",
    proxies: ["DIRECT"],
    use: ["private"],
    filter: "^复旦大学$",
    "default-selected": "复旦大学",
    "empty-fallback": "DIRECT",
  },
]);
prependRules(config, ["DOMAIN-SUFFIX,caixin.com,🏫 学校"]);
