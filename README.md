# OFX QBO Doctor

Offline, zero-dependency checks for QBO/OFX files and bank CSV columns.

Investigating QuickBooks **OL-222** or **“unable to verify financial institution”**? Start with the file's structure and explicit column conventions. This tool reads a local file and reports findings; it does not upload files, rewrite transactions, connect to a bank, or claim that QuickBooks will accept an import.

## Run

Requires **Node.js 24 or later**. No installation, account, API key, or package download is needed.

~~~sh
node bin/doctor.mjs qbo examples/fictional.qbo
node bin/doctor.mjs csv examples/fictional.csv --json
node bin/doctor.mjs bid-reference
node --test
~~~

The files in examples/ are deliberately fictional parser fixtures. Their identifiers are **not bank-directory recommendations** and the files must not be imported into live books.

For your own local file:

~~~sh
node bin/doctor.mjs qbo /path/to/export.qbo --json
node bin/doctor.mjs csv /path/to/export.csv --date-format DD/MM/YYYY
node bin/doctor.mjs csv /path/to/export.csv \
  --debit-column Debit --credit-column Credit
node bin/doctor.mjs csv /path/to/export.csv \
  --delimiter ';' --decimal ',' --date-format DD/MM/YYYY
~~~

Headers default to Date, Description, Amount. Match different headers with --date-column, --description-column and --amount-column. Header matching trims whitespace and ignores case. Separate debit/credit mode requires **one filled nonnegative money cell and one empty cell** in each record. The tool deliberately does not infer which column means money in, or reverse signs for credit cards.

Dates default to YYYY-MM-DD. Slash dates require an explicit MM/DD/YYYY or DD/MM/YYYY choice. Money uses exact BigInt minor units with a **two-decimal policy**; grouping separators, currency symbols, parentheses and exponent notation are rejected rather than guessed.

## What it checks

- Conventional OFX 1 SGML and a constrained XML form: root/container closure, unsupported entities, sign-on status, statement/account fields and transaction dates.
- Missing/repeated transaction amounts or FITIDs; FITID collisions are checked **within a statement**, not across unrelated accounts.
- INTU.BID presence/shape, long NAME fields, closing-balance field syntax and the limits of local bank-ID checks.
- CSV quoting, record widths, empty/duplicate headers, column-role collisions, calendar dates and amount syntax.
- Identical complete CSV records receive a review warning; no automatic deduplication occurs.

The diagnostic output includes finding codes and record positions, **not account identifiers, transaction narratives or monetary values**. Reports may still reveal record counts and document structure; review them before sharing.

## Exit codes and JSON

| Exit | Meaning |
| --- | --- |
| 0 | No blocking finding in this tool's supported local checks. **Not an import guarantee.** |
| 1 | Blocking findings; with --strict, warnings also cause exit 1. |
| 2 | Usage, file access, unsupported encoding or input-size failure. |

--json produces schemaVersion, format, scope, counts, summary and findings. passed means only that local error findings are absent; it does not mean bank verification or reconciliation passed.

Every QBO/OFX report includes BANK_DIRECTORY_UNCHECKED. A genuine bank export still depends on the current institution directory, supported product version and the destination application's configuration. With --strict, that deliberately unresolved check is nonzero.

## Supported subset and limits

UTF-8 input only, including ASCII-only legacy exports and an optional BOM. High-byte legacy encodings are rejected; obtain the correct UTF-8 export or use a separately verified conversion instead of silently relabeling bytes. Input limit: 8 MiB; money tokens are capped at 70 characters. CSV: comma, semicolon or tab, up to 50,001 records including the header and 256 columns. OFX: 100,000 elements and 64 levels. Finding display is capped at 200, but total error counts continue.

This is not a complete OFX XSD/schema validator. XML namespaces/attributes, DTDs, custom entities, CDATA, investment statements, PDF/OCR and locale-specific money beyond the stated policy are outside its coverage. The SGML smoke fixture targets VERSION:102; other versions are flagged for review. A format-scope error can mean a valid file is unsupported by this small diagnostic.

No opening/closing/line-balance reconciliation is performed. Checking BALAMT syntax is **not** evidence that rows are complete or totals agree.

## Error guides and institution fields

See [troubleshooting](docs/troubleshooting.md), the [INTU.BID field reference](docs/intu-bid.md), and the [primary sources](docs/sources.md).

OL-222 and institution verification have several possible causes. **Do not copy another bank's INTU.BID to bypass verification.** This project does not bundle a bank-ID list, modify an Intuit directory or endorse any replacement identifier.

## Contribute

Use fictional fixtures in issues and pull requests. Do not attach bank statements, account numbers, private directories or support logs. Add a minimal synthetic case and run node --test. This standalone MIT tool has no imports from StatementProof's commercial engine.

QuickBooks is an Intuit trademark; Xero is a trademark of its respective owner. This independent tool is not affiliated with, certified by or endorsed by either provider.

## Check a whole statement online

Need to inspect a spreadsheet or a multipage statement instead of a QBO file? **[StatementProof](https://ledger.aplune.com/?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)** currently offers full-file local diagnosis for CSV, the first Excel worksheet, and supported text-layer PDF layouts:

- [CSV / Excel workspace](https://ledger.aplune.com/csv-to-qbo?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)
- [Text-layer PDF workspace](https://ledger.aplune.com/pdf-to-qbo?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)
- [QBO diagnostic and supported syntax repair](https://ledger.aplune.com/qbo-validator?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)

The first web release limits files to 3 MB, PDFs to 100 pages and one selected account. Scans/OCR and unknown layouts are not promised. A verified result requires sufficient independent anchors; unsupported or unverified results are not presented as reconciled.

Complete diagnosis, supported QBO syntax repair and a CSV sample of up to 15 verified rows are free. **Full paid-file export and self-service card checkout are not enabled yet.** The unlock flow currently collects email interest; it is not a purchase or proof of payment. See [current pricing and availability](https://ledger.aplune.com/pricing?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor) before choosing a workflow. Native QuickBooks/Xero import compatibility is not certified by these local checks. The CLI in this repository does not process Excel or PDFs.

License: [MIT](LICENSE). The online workspace has its own availability and terms.
