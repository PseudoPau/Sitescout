"""Build a source download from an explicit allowlist; never package local secrets."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import os
root = Path(__file__).resolve().parent.parent
out = root / "demo/public/sitescout-source.zip"
folders = ["src", "skills", "docs", "tests", "examples", "demo", "scripts", ".github"]
files = ["README.md", "AGENTS.md", ".env.example", ".gitignore", ".vercelignore", "package.json", "package-lock.json", "next.config.ts", "tsconfig.json", "eslint.config.mjs", "postcss.config.mjs", "vercel.json"]
paths = [root / f for f in files if (root / f).is_file()]
for folder in folders:
    for current, dirs, names in os.walk(root / folder):
        dirs[:] = [d for d in dirs if d not in {"node_modules", ".next", "out", ".git", "__pycache__"}]
        paths += [Path(current)/n for n in names if not n.startswith(".env") and n not in {"next-env.d.ts", "sitescout-source.zip"} and not n.endswith((".tsbuildinfo", ".pyc"))]
out.parent.mkdir(parents=True, exist_ok=True)
# Match actual local credential values without printing them. Exclude placeholders.
secrets = []
local_env = root / ".env.local"
if local_env.exists():
    for line in local_env.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            value = value.strip().strip("\"'")
            if any(marker in key.upper() for marker in ("KEY", "TOKEN", "SECRET", "JSCODE")) and len(value) >= 8:
                secrets.append(value.encode())
for path in paths:
    data = path.read_bytes()
    if any(secret in data for secret in secrets):
        raise SystemExit(f"Local credential detected; packaging stopped: {path.relative_to(root)}")
with ZipFile(out, "w", ZIP_DEFLATED) as archive:
    for path in sorted(paths):
        archive.write(path, "SiteScout/" + path.relative_to(root).as_posix())
with ZipFile(out) as archive:
    assert all(".env.local" not in name and "node_modules/" not in name for name in archive.namelist())
print(f"Source download: {len(paths)} files, {out.stat().st_size // 1024} KiB (no local env or build artifacts)")
