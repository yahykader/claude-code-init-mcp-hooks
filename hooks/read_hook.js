// hooks/read_hook.js
import path from "path";

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  const toolArgs = JSON.parse(Buffer.concat(chunks).toString());

  const readPath =
    toolArgs.tool_input?.file_path || toolArgs.tool_input?.path || "";

  // Normaliser le chemin pour éviter les contournements (ex: path/to/../.env)
  const normalizedPath = path.normalize(readPath);

  // Liste des fichiers/patterns sensibles à bloquer
  const blockedPatterns = [
    /\.env(\.|$)/i,
    /\.env$/i,
    /secrets?\.(json|yaml|yml)$/i,
    /credentials?\.(json|yaml|yml)$/i,
    /private.*key/i,
  ];

  const isBlocked = blockedPatterns.some((pattern) =>
    pattern.test(path.basename(normalizedPath))
  );

  if (isBlocked) {
    console.log(
      JSON.stringify({
        decision: "block",
        reason: `Access to sensitive file is not allowed: ${path.basename(normalizedPath)}`,
      })
    );
    process.exit(2);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Hook error:", err.message);
  process.exit(2);
});