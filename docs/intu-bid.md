# INTU.BID quick reference

This is a **field reference**, not a bank-number catalog.

| Field | Context | How to use it |
| --- | --- | --- |
| ORG | FI in the sign-on response | Compare against the genuine bank export and product-specific directory. |
| FID | FI in the sign-on response | Institution identifier; do not replace it with an account/routing number. |
| INTU.BID | Intuit extension in a QBO export | Local checks establish presence and digit shape only, not current institution eligibility. |
| BANKID | Bank account context | Bank identifier associated with that account; not interchangeable with INTU.BID. |
| ACCTID | Account context | Private account identifier. Keep out of public issues. |
| FIDIR.txt | Installed/product-specific institution list | Follow the exact Intuit product/version/country instructions. A Quicken or old Mac list is not automatically the right Desktop list. |

Run node bin/doctor.mjs bid-reference for an offline version.

[Intuit's current Mac OL-222 guide](https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/error-ol-222-downloading-web-connect-file-approved/L1zUJMypf_US_en_US) links version-specific lists. Its current 2023 link resolves to https://ofx-prod-filist.intuit.com/qbm3300/data/fidir.txt. That is a **Mac-2023-specific reference**, not a universal bank list or recommendation for a supported current version. The article was readable on 2026-12-06; the linked text download could not be independently retrieved in this audit.

[Intuit's 2017 training supplement](https://prod.intuittrainingplatform.com/filestore/ModuleFiles/156/QBO%20Adv%202017%20Module4%20Advanced%20banking%20topics.pdf) is historical banking background, not evidence of today's bank membership. The table above is this tool's field reference, not a reproduced current Intuit bank directory.

No vendor list is copied into this repository. No synthetic fixture identifier should be used in real books.
