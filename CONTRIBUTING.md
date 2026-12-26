# Contributing

Thanks for helping improve PDF-redact-local.

## Development

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
```

Please keep the core guarantee intact: exported PDFs must be freshly rasterized with redactions burned into the page bitmap. Overlay-only redaction is not acceptable.

## Pull requests

1. Fork the repository and create a focused branch.
2. Add or update Vitest coverage for coordinate mapping, pattern detection, or export behavior when those areas change.
3. Run `npm test` and `npm run build` before opening the pull request.
4. Describe the user-facing change and any privacy or redaction implications.

## Reporting bugs

Include the browser, a description of the PDF (not the confidential file itself), and the steps to reproduce. Do not attach documents that contain personal or financial data.
