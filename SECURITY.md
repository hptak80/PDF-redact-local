# Security Policy

## Privacy model

PDF-redact-local is designed to run entirely in the browser. The application does not upload PDF bytes, redaction coordinates, or extracted text to a server.

If you deploy a fork, keep it a static site. Adding upload, logging, or analytics endpoints would break the privacy guarantee.

## True redaction

A secure export must rasterize pages and paint redactions into the bitmap before a new PDF is written. Drawing black rectangles over an intact text layer is a vulnerability, not a feature.

Metadata stripping is enabled by default on export.

## Supported versions

Security fixes are applied to the latest `main` branch.

## Reporting a vulnerability

Please open a private GitHub security advisory for this repository, or contact the maintainer through GitHub. Do not file public issues that include exploit details or confidential sample documents.

Include:

- A description of the issue
- The affected export or editor path
- A minimal reproduction that does **not** contain real personal data
