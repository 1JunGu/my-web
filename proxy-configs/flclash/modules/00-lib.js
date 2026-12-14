var PRIVATE_PROXIES_PATH = "./private-proxies.yaml";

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

function prependRules(config, rules) {
  config.rules = prependUnique(config.rules, rules);
}

function addRealIpFilter(config, blacklistEntries, ruleEntries) {
  config.dns = config.dns || {};
  var mode = config.dns["fake-ip-filter-mode"] || "blacklist";
  if (!config.dns["fake-ip-filter-mode"]) {
    config.dns["fake-ip-filter-mode"] = "blacklist";
  }
  if (mode === "whitelist") return;
  config.dns["fake-ip-filter"] = prependUnique(
    config.dns["fake-ip-filter"],
    mode === "rule" ? ruleEntries : blacklistEntries
  );
}

function dnsPolicy(config) {
  config.dns = config.dns || {};
  var policy = config.dns["nameserver-policy"];
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    policy = {};
  }
  config.dns["nameserver-policy"] = policy;
  return policy;
}

function upsertRuleProvider(config, name, filename) {
  if (
    !config["rule-providers"] ||
    typeof config["rule-providers"] !== "object" ||
    Array.isArray(config["rule-providers"])
  ) {
    config["rule-providers"] = {};
  }
  config["rule-providers"][name] = {
    type: "http",
    behavior: "classical",
    format: "yaml",
    interval: 86400,
    proxy: "DIRECT",
    url: "__BASE_URL__/rules/" + filename,
    path: "./ruleset/" + filename,
  };
}

function ensurePrivateProvider(config) {
  if (
    !config["proxy-providers"] ||
    typeof config["proxy-providers"] !== "object" ||
    Array.isArray(config["proxy-providers"])
  ) {
    config["proxy-providers"] = {};
  }
  config["proxy-providers"].private = {
    type: "file",
    path: PRIVATE_PROXIES_PATH,
    interval: 86400,
    "health-check": {
      enable: true,
      url: "https://www.gstatic.com/generate_204",
      interval: 300,
    },
  };
}

function upsertProxy(config, proxy) {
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

function prependGroups(config, groups) {
  var names = {};
  var i;
  for (i = 0; i < groups.length; i++) names[groups[i].name] = true;
  var existing = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  var rest = [];
  for (i = 0; i < existing.length; i++) {
    if (!existing[i] || names[existing[i].name]) continue;
    rest.push(existing[i]);
  }
  config["proxy-groups"] = groups.concat(rest);
}
