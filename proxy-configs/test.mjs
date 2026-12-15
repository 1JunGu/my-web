import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import assert from "node:assert/strict";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..");
const baseUrl = readFileSync(join(here, "base-url.txt"), "utf8").trim();
const script = readFileSync(join(here, "flclash/dist/flclash.js"), "utf8");
const siteScript = readFileSync(join(repoRoot, "site/flclash.js"), "utf8");

assert.equal(script, siteScript);
assert.equal(script.includes("__BASE_URL__"), false);
assert.match(script, new RegExp(`^function main\\(config\\) \\{`, "m"));
assert.match(script, new RegExp(baseUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

function run(config) {
  const sandbox = {};
  vm.runInNewContext(`${script}\nthis.__main = main;`, sandbox);
  return sandbox.__main(config);
}

function group(config, name) {
  return config["proxy-groups"].find((item) => item.name === name);
}

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

const subscriptionGroup = {
  name: "节点选择",
  type: "select",
  proxies: ["GLaDOS-1"],
};
const subscriptionSnapshot = structuredClone(subscriptionGroup);
const config = run({
  dns: {
    "nameserver-policy": { "+.example.com": ["1.1.1.1"] },
  },
  tun: { "route-exclude-address": ["1.1.1.1/32"] },
  rules: ["MATCH,PROXY"],
  proxies: [{ name: "GLaDOS-1", type: "ss" }],
  "proxy-groups": [
    subscriptionGroup,
    {
      name: "🔗 链式-入口选择",
      type: "select",
      proxies: ["Osaka-VLESS-REALITY"],
      "include-all": true,
      filter: "(?i)GLaDOS",
    },
  ],
});

assert.equal(config.dns.enable, true);
assert.equal(config.dns.ipv6, true);
assert.equal(config.dns["fake-ip-filter-mode"], "blacklist");
assert.ok(config.dns["fake-ip-filter"].includes("+.heiyu.space"));
assert.ok(config.dns["fake-ip-filter"].includes("eshell111.hpccube.com"));
assert.deepEqual(copy(config.dns["nameserver-policy"]["+.example.com"]), ["1.1.1.1"]);
assert.deepEqual(copy(config.dns["nameserver-policy"]["+.fudan.edu.cn"]), ["61.129.42.6"]);
assert.deepEqual(copy(config.dns["nameserver-policy"]["+.heiyu.space"]), [
  "udp://[fc03:1136:3800::1]:53",
]);
assert.ok(config.tun["route-exclude-address"].includes("6.6.6.6/32"));
assert.ok(config.tun["route-exclude-address"].includes("114.214.212.188/32"));
assert.ok(config.tun["route-exclude-address"].includes("1.1.1.1/32"));
assert.equal(config.rules.at(-1), "MATCH,PROXY");
assert.equal(config.rules[0], "DOMAIN-SUFFIX,caixin.com,🏫 学校");
assert.ok(config.rules.includes("PROCESS-NAME,OneDrive.exe,DIRECT"));
assert.ok(config.rules.includes("RULE-SET,academic-direct,DIRECT"));
assert.ok(config.rules.includes("RULE-SET,onedrive-domain,DIRECT"));
assert.ok(
  config.rules.includes("AND,((DOMAIN,eshell111.hpccube.com),(DST-PORT,65082)),DIRECT"),
);
assert.equal(
  config.rules.indexOf("DOMAIN-SUFFIX,heiyu.space,懒猫微服策略") <
    config.rules.indexOf("RULE-SET,lazycat-common,DIRECT"),
  true,
);

assert.equal(config["proxy-providers"].private.type, "file");
assert.equal(config["proxy-providers"].private.path, "./private-proxies.yaml");
assert.equal(
  config["rule-providers"]["academic-direct"].url,
  `${baseUrl}/rules/academic-direct.yaml`,
);
assert.equal(config["rule-providers"]["academic-direct"].proxy, "DIRECT");
assert.deepEqual(copy(config.proxies.map((item) => item.name)), ["GLaDOS-1", "懒猫微服"]);
assert.equal(
  config.proxies.some((item) => item.password || item.uuid || item["reality-opts"]),
  false,
);

const chain = group(config, "🔗 链式-入口选择");
assert.equal(chain["include-all"], true);
assert.equal(chain.filter, "(?i)GLaDOS");
assert.equal(Object.hasOwn(chain, "proxies"), false);
assert.equal(Object.hasOwn(chain, "use"), false);
const residential = group(config, "🚀 启用-住宅IP模式");
assert.equal(residential["include-all-proxies"], true);
assert.equal(Object.hasOwn(residential, "proxies"), false);
const school = group(config, "🏫 学校");
assert.deepEqual(copy(school.use), ["private"]);
assert.equal(school.filter, "^复旦大学$");
assert.deepEqual(copy(school.proxies), ["DIRECT"]);
const custom = group(config, "🛰️ 自建");
assert.equal(custom.filter, "(?i)osaka|reality");
const preserved = group(config, "节点选择");
assert.deepEqual(copy(preserved), subscriptionSnapshot);

const again = run(config);
assert.equal(again.rules.filter((rule) => rule === "DOMAIN-SUFFIX,caixin.com,🏫 学校").length, 1);
assert.equal(again.proxies.filter((item) => item.name === "懒猫微服").length, 1);

const ruled = run({
  dns: { "fake-ip-filter-mode": "rule", "fake-ip-filter": ["DOMAIN,keep.example,real-ip"] },
  rules: [],
  proxies: [],
  "proxy-groups": [],
});
assert.ok(ruled.dns["fake-ip-filter"].includes("DOMAIN-SUFFIX,heiyu.space,real-ip"));
assert.ok(ruled.dns["fake-ip-filter"].includes("DOMAIN,eshell111.hpccube.com,real-ip"));
assert.equal(ruled.dns["fake-ip-filter"].includes("+.heiyu.space"), false);
assert.ok(ruled.dns["fake-ip-filter"].includes("DOMAIN,keep.example,real-ip"));

const whitelisted = run({
  dns: { "fake-ip-filter-mode": "whitelist", "fake-ip-filter": ["+.keep.example"] },
  rules: [],
  proxies: [],
  "proxy-groups": [],
});
assert.deepEqual(copy(whitelisted.dns["fake-ip-filter"]), ["+.keep.example"]);

const publicText = [
  script,
  ...readdirSync(join(here, "flclash/modules")).map((name) =>
    readFileSync(join(here, "flclash/modules", name), "utf8"),
  ),
  readFileSync(join(repoRoot, "site/stash/fudan.stoverride"), "utf8"),
  readFileSync(join(repoRoot, "site/stash/tailscale.stoverride"), "utf8"),
  readFileSync(join(repoRoot, "site/stash/direct-common.stoverride"), "utf8"),
  readFileSync(join(repoRoot, "site/stash/lazycat.stoverride"), "utf8"),
].join("\n");
assert.equal(/reality-opts|public-key|auth-key\s*:/.test(publicText), false);
assert.equal(/\bpassword\s*:/.test(script), false);
assert.equal(/\buuid\s*:/.test(script), false);
assert.match(readFileSync(join(repoRoot, "site/stash/fudan.stoverride"), "utf8"), /'\$\{args\.username\}'/);
assert.match(readFileSync(join(repoRoot, "site/stash/fudan.stoverride"), "utf8"), /'\$\{args\.password\}'/);
assert.match(readFileSync(join(repoRoot, "site/stash/tailscale.stoverride"), "utf8"), /type: tailscale/);
assert.equal(
  readFileSync(join(repoRoot, "site/stash/direct-common.stoverride"), "utf8").includes(
    `${baseUrl}/rules/academic-direct.yaml`,
  ),
  true,
);
assert.match(
  readFileSync(join(here, "private/private-proxies.example.yaml"), "utf8"),
  /YOUR_FUDAN_PASSWORD/,
);
assert.match(
  readFileSync(join(here, "private/private-proxies.example.yaml"), "utf8"),
  /YOUR_UUID/,
);
assert.match(
  readFileSync(join(here, "stash/private-nodes.example.stoverride"), "utf8"),
  /YOUR_REALITY_PUBLIC_KEY/,
);
for (const name of readdirSync(join(here, "rules"))) {
  const text = readFileSync(join(here, "rules", name), "utf8");
  assert.match(text, /^payload:\n/m);
  const payload = text.split("\n").filter((line) => line.startsWith("  - "));
  assert.ok(payload.length > 0, name);
  for (const line of payload) {
    assert.equal(line.includes("DIRECT"), false, line);
    assert.match(line, /^  - [A-Z0-9-]+,/);
  }
}
assert.match(readFileSync(join(repoRoot, "site/index.html"), "utf8"), /flclash\.js/);

console.log("ok");
