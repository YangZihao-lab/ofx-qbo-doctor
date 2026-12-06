# OFX QBO Doctor

Offline, zero-dependency checks for QBO/OFX files and bank CSV columns.

Investigating QuickBooks **OL-222** or **“unable to verify financial institution”**? Start with the file's structure and explicit column conventions. This tool reads a local file and reports findings; it does not upload files, rewrite transactions, connect to a bank, or claim that QuickBooks will accept an import.

## Browser checker and guides

Open the [local QBO/OFX checker](https://yangzihao-lab.github.io/ofx-qbo-doctor/) without installing Node. The file is read on your device; no bank-file upload, account, analytics or browser storage is used. It runs the same MIT diagnostic core as the CLI, with the same limited scope and an 8 MiB / UTF-8 input limit. The browser version checks QBO/OFX, not CSV.

- [OL-222 troubleshooting](https://yangzihao-lab.github.io/ofx-qbo-doctor/ol-222/)
- [Institution verification and INTU.BID guidance](https://yangzihao-lab.github.io/ofx-qbo-doctor/financial-institution-intu-bid/)
- [Local file handling and privacy](https://yangzihao-lab.github.io/ofx-qbo-doctor/privacy/)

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

To rebuild the static documentation, run `node scripts/build-pages.mjs` and `node --test`. The builder creates the four HTML pages, sitemap, and exact browser copies of the MIT diagnostic core and fictional example. Edit the page content in `scripts/build-pages.mjs`; browser UI/worker styles and code live in `docs/assets/`. The source Markdown guides remain available. GitHub Pages publishes `main` → `/docs` with `.nojekyll`; it requires no package install or third-party build action.

QuickBooks is an Intuit trademark; Xero is a trademark of its respective owner. This independent tool is not affiliated with, certified by or endorsed by either provider.

## Optional free online diagnostics

For supported CSV, the first Excel worksheet, or text-layer PDF statements, **[StatementProof](https://ledger.aplune.com/?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)** offers free local diagnostic reports, supported QBO syntax repair, and CSV samples of up to 15 verified rows:

- [CSV / Excel diagnostics](https://ledger.aplune.com/csv-to-qbo?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)
- [Text-layer PDF diagnostics](https://ledger.aplune.com/pdf-to-qbo?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)
- [QBO diagnostics and supported repair](https://ledger.aplune.com/qbo-validator?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor)

For processor exports, the separate workspace has [Stripe payout CSV](https://ledger.aplune.com/stripe-payout-to-qbo?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor) and [PayPal CSV](https://ledger.aplune.com/paypal-csv-to-qbo?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor) diagnostics, plus [Stripe fee checks](https://ledger.aplune.com/stripe-fee-reconciliation-quickbooks?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor) and [PayPal gross-to-net checks](https://ledger.aplune.com/paypal-gross-to-net-xero?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor). These declared-input comparisons use the bank amount you explicitly enter; they are separate from independent statement-balance verification. This offline CLI and its browser checker do not reconcile processor payouts.

The web release limits files to 3 MB, PDFs to 100 pages and one explicitly selected source account. Scans/OCR and unknown layouts are not promised. Insufficient independent anchors remain unverified; a valid file shape alone is not reconciliation evidence.

**The separate StatementProof workspace has opened dedicated Stripe checkout for its $19, 30-day Pro Export Pass (no automatic renewal).** The Firm monthly plan is not available for self-service purchase. A live purchase, pass activation and full-file download have not been independently verified by this project. See [current pricing and availability](https://ledger.aplune.com/pricing?utm_source=github&utm_medium=readme&utm_campaign=ofx_qbo_doctor) before choosing a workflow. Neither these checks nor the offline CLI certify native QuickBooks/Xero imports, universal bank coverage or a payment conversion. The CLI itself does not process Excel or PDFs.

License: [MIT](LICENSE). The online workspace has its own availability and terms.
