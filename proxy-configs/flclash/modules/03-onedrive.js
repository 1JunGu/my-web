// 进程名只在桌面端有意义。域名和学术直连走三端共用的 rule-provider。
upsertRuleProvider(config, "onedrive-domain", "onedrive-domain.yaml");
upsertRuleProvider(config, "academic-direct", "academic-direct.yaml");
prependRules(config, [
  "PROCESS-NAME,OneDrive.exe,DIRECT",
  "PROCESS-NAME,OneDriveStandaloneUpdater.exe,DIRECT",
  "PROCESS-NAME,FileCoAuth.exe,DIRECT",
  "RULE-SET,onedrive-domain,DIRECT",
  "RULE-SET,academic-direct,DIRECT",
]);
