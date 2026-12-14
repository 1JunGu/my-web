// 本机 SSH / HPC 固定地址。DIRECT 规则拦不住已经进 TUN 的流量，
// 所以这些地址同时写进 route-exclude-address。
var sshHosts = [{ domain: "eshell111.hpccube.com", port: 65082 }];
var excludeSSHAddresses = [
  "114.214.212.188/32",
  "222.195.74.63/32",
  "40.0.1.78/32",
  "40.0.1.60/32",
  "60.245.128.10/32",
  "10.158.205.230/32",
];

var sshBlacklist = [];
var sshRuleFilters = [];
var sshDomainSkips = [];
var sshRules = [];
var sshIndex;
for (sshIndex = 0; sshIndex < sshHosts.length; sshIndex++) {
  sshBlacklist.push(sshHosts[sshIndex].domain);
  sshRuleFilters.push("DOMAIN," + sshHosts[sshIndex].domain + ",real-ip");
  sshDomainSkips.push(sshHosts[sshIndex].domain);
  sshRules.push(
    "AND,((DOMAIN," +
      sshHosts[sshIndex].domain +
      "),(DST-PORT," +
      sshHosts[sshIndex].port +
      ")),DIRECT",
  );
}
addRealIpFilter(config, sshBlacklist, sshRuleFilters);
config.sniffer = config.sniffer || {};
config.sniffer["skip-domain"] = appendUnique(
  config.sniffer["skip-domain"],
  sshDomainSkips
);
config.tun = config.tun || {};
config.tun["route-exclude-address"] = prependUnique(
  config.tun["route-exclude-address"],
  excludeSSHAddresses
);
prependRules(config, sshRules);
