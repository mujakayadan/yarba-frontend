# Contributing

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm run dev
```

Use a development Google client ID and never commit populated environment files.

## Quality checks

```bash
pnpm run check
pnpm run build
pnpm test
```

Pull requests should target `dev`, follow Conventional Commits, and include focused tests for behavior changes plus documentation updates for configuration or user-facing workflow changes.

## Community and security

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md);
do not open a public issue for security-sensitive findings.

Contributions are accepted under the repository's
[Elastic License 2.0](LICENSE).
