"""Reject obvious credential material without printing rejected contents."""
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[1]
paths = subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"], cwd=root).decode().split("\0")
patterns = [rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----", rb"\bAKIA[0-9A-Z]{16}\b", rb"\bgithub_pat_[A-Za-z0-9_]{30,}", rb"\bgh[pousr]_[A-Za-z0-9]{30,}", rb"\bpolar_oat_[A-Za-z0-9_-]{24,}"]
for name in sorted(set(paths)):
    path = root / name
    if not name or not path.is_file() or path.suffix in {".nupkg", ".dll", ".png", ".jpg", ".webp"}:
        continue
    content = path.read_bytes()
    if any(re.search(pattern, content) for pattern in patterns):
        raise SystemExit("Potential credential material in " + name + "; value suppressed")
print("No matched private key or credential material in repository sources.")
