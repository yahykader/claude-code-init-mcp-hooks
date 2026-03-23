// hooks/tsc.js
import * as ts from "typescript";
import * as path from "path";

async function readInput() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}

function runTypeCheck(configPath) {
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error) {
    console.error(
      ts.formatDiagnostic(configFile.error, {
        getCanonicalFileName: (x) => x,
        getCurrentDirectory: ts.sys.getCurrentDirectory,
        getNewLine: () => ts.sys.newLine,
      })
    );
    return null;
  }

  const parseConfigHost = {
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    getCurrentDirectory: ts.sys.getCurrentDirectory,
    onUnRecoverableConfigFileDiagnostic: () => {},
  };

  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    parseConfigHost,
    path.dirname(configPath)
  );

  const compilerOptions = {
    ...parsed.options,
    noEmit: true,
  };

  const program = ts.createProgram(parsed.fileNames, compilerOptions);
  const allDiagnostics = ts.getPreEmitDiagnostics(program);

  if (allDiagnostics.length > 0) {
    const formatHost = {
      getCanonicalFileName: (p) => p,
      getCurrentDirectory: ts.sys.getCurrentDirectory,
      getNewLine: () => ts.sys.newLine,
    };
    return ts.formatDiagnostics(allDiagnostics, formatHost);
  }

  return null;
}

async function main() {
  const input = await readInput();
  const file = input.tool_response?.filePath || input.tool_input?.file_path;

  // Only check TypeScript files
  if (!file || !/\.(ts|tsx)$/.test(file)) {
    process.exit(0);
  }

  // Verify tsconfig exists
  const tsconfigPath = "./tsconfig.json";
  if (!ts.sys.fileExists(tsconfigPath)) {
    process.exit(0);
  }

  const errors = runTypeCheck(tsconfigPath);
  if (errors) {
    console.error(errors);
    process.exit(2);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("tsc hook error:", err.message);
  process.exit(2);
});