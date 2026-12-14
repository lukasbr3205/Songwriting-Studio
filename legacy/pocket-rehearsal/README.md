# Pocket Rehearsal · Site v3

This offline reference contains all 145 tracked files exported from the original Vinext Site, including its app, UI components, assets, lockfile, Worker, configuration, tests and original build instructions. The copy replaces the profile, private Page and chat identifiers, live URL and Site ID with placeholders. No Git history, local state, runtime credentials, recordings or user projects are included.

Extract into a separate directory with `tar -xzf site-v3.tar.gz -C /path/to/empty-directory`. See the extracted README and package scripts for the original development environment (Node 22.13+, npm run install:ci, npm run dev, npm run build). Some scripts expect a Sites runtime. Links to private resources and hosted services are intentionally inactive. Do not deploy over the original. The studio build never reads this archive.

The legacy app has a four-beat loop engine, capo-aware shapes, guide tones, picked patterns, voice takes, review integrations and GarageBand export. The current studio uses one validated project timeline with arbitrary chord durations. Keep local practice features independent of external review services.
