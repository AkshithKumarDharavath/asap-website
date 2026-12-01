# Architecture decision: static public pages with a separate editing system

**Status:** Proposed external backup architecture, implemented only as a local development foundation.

## Decision

Use a small TypeScript renderer and Node built-ins to generate public HTML and local assets at build time. Teachers should be able to read the published pages without a live CMS, database, or JavaScript application shell. Keep the editing service separate and use an explicit public content contract when integrating it.

Reviewed public metadata lives in JSON. The offline Content Studio provides guided editing, preview, and downloadable bundles; a maintainer validates, imports, builds, and deploys them. It does not provide online authentication or direct publishing. A future approved CMS can replace this workflow while preserving the public content contract.

## Why this fits the project

ASAP publishes opportunities, program information, and teaching resources. Most visitors need reliable reading and clear links. Building those pages before publication reduces the services required when a visitor opens them. It also gives the team portable output that can be restored on another approved static host.

The public build is implemented and tested, while hosting and adoption remain separate steps. Static generation does not fix every 502 or establish ASU approval. The official site's incident still needs its hosting owner's diagnosis. ASU's supported route remains a separate institutional decision.

## Boundaries

| System | Responsibility |
| --- | --- |
| CMS, to integrate | Authenticate staff; store drafts and revisions; enforce permissions; approve changes |
| Content boundary | Validate shape and links; reject invalid records; include only permitted public fields |
| Build and release process | Generate a complete release, verify it, and keep the last healthy release on failure |
| Static serving host, to select | HTTPS, routing, suitable security headers, deployment rollback, access and operating ownership |
| Availability/freshness monitoring, to configure | Check expected pages, content age, deadline rebuilds, and failures; notify a named responder |
| Standby release | Preserve generated pages and local assets with hashes and a recovery note |

## Tradeoffs that need an operator

Build and import operations share an exclusive content lock, preventing mixed dataset snapshots. Edits need a successful build and deployment. A static page will not update itself when an opportunity expires. Schedule rebuilds at deadlines, monitor missed runs, and invalidate caches on release. A public deadline remains visible if publication is delayed.

The static host, DNS, network, deployment account, and external forms can fail. Availability of built files does not establish availability of applications or email signup. A second deployment on the same shared provider may share its failure modes.

Private draft data must never enter public HTML, JSON, search indexes, documents, logs, or backup archives. Content validation is one boundary; CMS access control and a pre-release output review remain necessary.

## Before production use

Select the supported or approved hosting route, publish and verify the generated release, test the site with educators and staff, verify accessible documents and interfaces, exercise recovery with future maintainers, and assign operating ownership. Record measured results instead of assuming the architecture meets an uptime or recovery target.

## References

- [GitHub Pages static hosting](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [ASU platform transition guidance](https://tech.asu.edu/briefs/Acquia-Migration-2026)
