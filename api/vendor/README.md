# Bounded bootstrap package feed

The two published Huzstudio NuGet binaries are consumed without cross-repository source or
project references. `manifest.json` records their originating repository/commit and SHA-512.
`scripts/verify-feed.py` verifies exact inventory and bytes before restore. NuGet package source
mapping keeps Huzstudio packages on this feed; other packages and audit data come from NuGet.org.

This is the existing workspace ADR-0011 bootstrap arrangement, not a new registry or signature
trust chain. Reassess before production deployment and replace with the approved package feed.
