// 懒猫微服共存。域名默认走「懒猫微服策略」（第一项是 DIRECT），
// 需要 cat 客户端代理模式时再把策略组改成「懒猫微服」。
var lazycatProxyName = "懒猫微服";
var lazycatGroupName = "懒猫微服策略";
var useLazycatDns = true;

config.dns = config.dns || {};
config.dns.enable = true;
config.dns.ipv6 = true;
addRealIpFilter(
  config,
  ["+.heiyu.space", "+.lazycat.cloud"],
  ["DOMAIN-SUFFIX,heiyu.space,real-ip", "DOMAIN-SUFFIX,lazycat.cloud,real-ip"]
);
if (useLazycatDns) {
  dnsPolicy(config)["+.heiyu.space"] = ["udp://[fc03:1136:3800::1]:53"];
}

config.sniffer = config.sniffer || {};
config.sniffer["skip-domain"] = appendUnique(config.sniffer["skip-domain"], [
  "+.heiyu.space",
  "+.lazycat.cloud"
]);
var lazycatSkipAddresses = [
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
];
var snifferKey;
for (snifferKey = 0; snifferKey < 2; snifferKey++) {
  var snifferField = snifferKey === 0 ? "skip-src-address" : "skip-dst-address";
  config.sniffer[snifferField] = appendUnique(
    config.sniffer[snifferField],
    lazycatSkipAddresses
  );
}

config.tun = config.tun || {};
config.tun["route-exclude-address"] = prependUnique(
  config.tun["route-exclude-address"],
  lazycatSkipAddresses.concat(["224.0.0.0/4"])
);

upsertProxy(config, {
  name: lazycatProxyName,
  type: "http",
  server: "127.0.0.1",
  port: 31085,
});
prependGroups(config, [
  {
    name: lazycatGroupName,
    type: "select",
    proxies: ["DIRECT", lazycatProxyName],
  },
]);

upsertRuleProvider(config, "lazycat-common", "lazycat-common.yaml");
prependRules(config, [
  "PROCESS-NAME,懒猫微服,DIRECT",
  "PROCESS-NAME,lzc-core.darwin,DIRECT",
  "DOMAIN,appstore.api.lazycat.cloud,DIRECT",
  "DOMAIN,dl.lazycat.cloud,DIRECT",
  "DOMAIN-SUFFIX,heiyu.space," + lazycatGroupName,
  "DOMAIN-SUFFIX,lazycat.cloud," + lazycatGroupName,
  "IP-CIDR6,fc03:1136:3800::/40,DIRECT,no-resolve",
  "IP-CIDR,6.6.6.6/32,DIRECT,no-resolve",
  "IP-CIDR6,2000::6666/128,DIRECT,no-resolve",
  "RULE-SET,lazycat-common,DIRECT",
]);
