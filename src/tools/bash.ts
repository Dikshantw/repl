//BashToolResult, BashTool, schema

interface BashToolResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}
async function bashTool(command: string): Promise<BashToolResult> {
  const proc = Bun.spawn(["sh", "-c", command], {
    cwd: "./",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    proc.stdout.text(),
    proc.stderr.text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode };
}

export { bashTool };
