/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "禁止模組循環依賴，避免初始化順序與打包異常。",
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: "no-firebase",
      severity: "error",
      comment: "Firebase 已全面退場，禁止任何模組再引回 firebase 或 firebase-admin。",
      from: {},
      to: {
        path: "^node_modules/(firebase|firebase-admin)(/|$)",
      },
    },
    {
      name: "hooks-in-hooks-dir",
      severity: "error",
      comment: "所有自訂 React Hooks（use*.ts/tsx）必須統一放在 src/hooks/ 或元件子目錄。",
      from: {},
      to: {
        path: "^src/(lib|utils)/use[A-Z][^/]*\\.(ts|tsx)$",
      },
    },
  ],
  options: {
    doNotFollow: {
      path: "node_modules",
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: "tsconfig.json",
    },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      mainFields: ["types", "typings", "main", "module"],
    },
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
};
