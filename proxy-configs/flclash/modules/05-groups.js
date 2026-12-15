// 只维护这几个显式策略组。不要把自建节点写进每一个 select：
// 给带 include-all 和 filter 的组补上 proxies 后，正则过滤会失效。
// 需要某个订阅组也列出私有节点时，把组名写进 privateUseGroups。
var privateUseGroups = [];

ensurePrivateProvider(config);
prependGroups(config, [
  {
    name: "🔗 链式-入口选择",
    type: "select",
    "include-all": true,
    filter: "(?i)GLaDOS",
  },
  {
    name: "🚀 启用-住宅IP模式",
    type: "select",
    "include-all-proxies": true,
    filter: "西雅图住宅IP",
  },
  {
    name: "🛰️ 自建",
    type: "select",
    proxies: ["DIRECT"],
    use: ["private"],
    filter: "(?i)osaka|reality",
    "empty-fallback": "DIRECT",
  },
]);

var groupIndex;
var groups = config["proxy-groups"];
for (groupIndex = 0; groupIndex < groups.length; groupIndex++) {
  if (privateUseGroups.indexOf(groups[groupIndex].name) === -1) continue;
  var providerUse = Array.isArray(groups[groupIndex].use)
    ? groups[groupIndex].use.slice()
    : [];
  if (providerUse.indexOf("private") === -1) providerUse.push("private");
  groups[groupIndex].use = providerUse;
}
