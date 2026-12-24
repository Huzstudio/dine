"""Verify the reviewed binary bootstrap feed before dependency restore."""
from pathlib import Path
import hashlib
import json

root = Path(__file__).resolve().parents[1]
feed = root / "vendor/nuget"
manifest = json.loads((root / "vendor/manifest.json").read_text())
packages = manifest["packages"]
if {path.name for path in feed.iterdir()} != set(packages):
    raise SystemExit("Unexpected bootstrap feed contents")
for filename, expected in packages.items():
    actual = hashlib.sha512((feed / filename).read_bytes()).hexdigest()
    if actual != expected:
        raise SystemExit("Bootstrap package digest differs from the reviewed manifest")
print("Reviewed bootstrap package digests verified.")
