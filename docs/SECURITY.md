# Security boundaries and implementation work

The independent review site serves reviewed public metadata. It has no staff login, application backend, credential store, or local submission handling. Lesson submissions are handled by the existing published Google Form; the contact page prepares an email-app draft. Public HTML is not an authorization boundary.

## Present in this foundation

- Content validation and explicit public field selection.
- Publication filtering to exclude drafts from public lists.
- Template interpolation instead of raw HTML insertion for content values.
- Local public styles/scripts, self-hosted photos/logos, and no runtime CMS request for reading generated pages.
- An exact published Google Forms iframe is allowed only on the lesson submission page. Other external script/image/frame runtime dependencies are rejected by the build inspection; source links remain external.
- Source text, dates, taxonomy labels, and attributes are escaped, with metadata whitelisting at the build and offline-editor boundaries.
- A standby export restricted to build output, with symlink rejection and integrity records.
- A preview label, noindex metadata, and robots exclusion. Search exclusion is not authentication.

## Required for the actual service

Integrate approved staff authentication and MFA, server-enforced editor/publisher permissions, safe rich-text and upload handling, request validation, publishing audit records, and access removal when staff leave. Keep private application and consent records outside the public project.

The host must provide HTTPS and a reviewed security-header configuration. Test a Content Security Policy against the actual compiled output, including any scripts added later, before enforcing it. Confirm appropriate cache rules and keep authenticated or private data out of public caches.

The public website build has no third-party packages. The post-deployment browser job installs a pinned Playwright version only in its temporary verification runner. Maintain Node, review any dependencies added later, preserve the lockfile, scan for secrets, and use least-privilege institutional release credentials. Document incident response and recovery ownership.

This document records boundaries and work to complete; it is not a security certification.

GitHub workflow actions are pinned to the commit SHAs resolved from their official release tags on December 1, 2026. Review and update these pins through a checked change as action releases evolve. The repository workflows have run remotely; source-specific build, deployment, HTTPS, browser, and visual-review evidence is recorded in docs/VERIFICATION.md.
