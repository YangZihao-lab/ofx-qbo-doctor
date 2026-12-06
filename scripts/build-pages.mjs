import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=dirname(dirname(fileURLToPath(import.meta.url))),docs=join(root,'docs'),base='https://yangzihao-lab.github.io/ofx-qbo-doctor/';
const repo='https://github.com/YangZihao-lab/ofx-qbo-doctor';
const source=await readFile(join(root,'src/doctor.mjs'));
const example=await readFile(join(root,'examples/fictional.qbo'),'utf8');
await mkdir(join(docs,'assets'),{recursive:true});
await writeFile(join(docs,'assets/doctor.js'),source);
await writeFile(join(docs,'assets/example.js'),'// Generated from the explicitly fictional parser fixture.\nexport default '+JSON.stringify(example)+';\n');
const ledger='https://ledger.aplune.com/?utm_source=github_pages&amp;utm_medium=docs&amp;utm_campaign=ofx_qbo_doctor';
const external=(url,text)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+text+'</a>';
const optional='<section class="next-workspace" aria-labelledby="more-formats"><h2 id="more-formats">Working from PDFs or spreadsheets?</h2><p>The separate '+external(ledger,'StatementProof workspace')+' offers free diagnostics for supported CSV, the first Excel worksheet and text-layer PDF layouts, supported QBO repair and a small verified CSV sample. Files are limited to 3 MB, PDFs to 100 pages and an explicitly selected source account. Scans and unknown layouts are not promised.</p><p>For processor statements, the separate workspace has '+external('https://ledger.aplune.com/stripe-payout-to-qbo?utm_source=github_pages&amp;utm_medium=docs&amp;utm_campaign=ofx_qbo_doctor','Stripe payout CSV')+' and '+external('https://ledger.aplune.com/paypal-csv-to-qbo?utm_source=github_pages&amp;utm_medium=docs&amp;utm_campaign=ofx_qbo_doctor','PayPal CSV')+' diagnostics, with '+external('https://ledger.aplune.com/stripe-fee-reconciliation-quickbooks?utm_source=github_pages&amp;utm_medium=docs&amp;utm_campaign=ofx_qbo_doctor','Stripe fee checks')+' and '+external('https://ledger.aplune.com/paypal-gross-to-net-xero?utm_source=github_pages&amp;utm_medium=docs&amp;utm_campaign=ofx_qbo_doctor','PayPal gross-to-net checks')+'. Comparisons use the bank amount you explicitly enter; that assertion is separate from statement-balance verification.</p><p>Full paid-file exports and self-service card checkout are not enabled. This project does not certify bank imports or reconcile Stripe/PayPal processor payouts; check the workspace’s current coverage before choosing a workflow.</p></section>';
const sources={
 ol:'https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-feeds/error-ol-222-downloading-web-connect-file-approved/L1zUJMypf_US_en_US',
 web:'https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-connectivity/fix-web-connect-import-errors/L8o5eQjO4_US_en_US',
 spec:'https://financialdataexchange.org/wp-content/uploads/2025/12/OFX-Banking-Specification-v2.3.pdf'
};
const pages=[
{slug:'',title:'Validate a QBO File Online Before Import | OFX QBO Doctor',description:'Check QBO and OFX file structure locally in your browser. No bank-file upload, no account, and no bank-verification or reconciliation guarantee.',heading:'Check a QBO file before import',lead:'Inspect a QBO or OFX file on this device. Your file is not uploaded, and a passing format check is not a bank-import guarantee.',checker:true,body:[
 '<section class="checker" id="checker" aria-labelledby="checker-title" aria-busy="false">',
 '<h2 id="checker-title">Run a local check</h2><label class="file-label" for="bank-file">QBO or OFX file</label><span id="file-help" class="field-help">UTF-8 · up to 8 MiB · no upload</span>',
 '<input id="bank-file" class="file-input" type="file" accept=".qbo,.ofx,text/plain" aria-describedby="file-help"><div class="actions"><button class="primary" id="check-file" type="button" disabled>Check locally</button><button id="try-example" type="button" aria-label="Try example using fictional QBO data">Try example</button><button id="clear-file" type="button" disabled>Clear</button></div>',
 '<p class="status" id="check-status" role="status" aria-live="polite">Choose a file, or try the clearly fictional parser example.</p>',
 '<noscript><p class="note">Local checking needs JavaScript. This page has no upload endpoint. You can use the offline CLI from the source repository instead.</p></noscript>',
 '</section><section class="result" id="result" aria-labelledby="result-heading" hidden><h2 id="result-heading" tabindex="-1"></h2><p class="result-summary" id="result-summary"></p><p class="result-scope">These are local checks within a supported subset. Bank eligibility, transaction completeness and reconciliation are not verified.</p><ol class="finding-list" id="findings"></ol></section>',
 '<h2>What this checker can tell you</h2><p>It can identify unsupported document structure, malformed dates or amounts, missing fields, repeated transaction identifiers within one statement, and some common encoding/entity problems. It reports only finding codes, positions and counts—not your account number, transaction names or amounts.</p>',
 '<p>A numeric INTU.BID is not proof that Intuit currently accepts a financial institution. The checker always makes that unresolved boundary visible. It never replaces bank identifiers, changes transaction values or creates an import file.</p>',
 '<h2>Read the result before acting</h2><ul><li><strong>Blocking findings:</strong> review the original export and the stated format scope before attempting an import.</li><li><strong>Warnings:</strong> a local property needs review, or the check cannot establish it. No warning is silently treated as a bank approval.</li><li><strong>No blocking findings:</strong> the supported local checks found none. It does not prove a complete statement, balanced books or successful QuickBooks import.</li></ul>',
 '<h2>Keep the original file</h2><p>This tool reads UTF-8 only and implements a constrained OFX SGML/XML subset. Namespaced XML, CDATA, investment statements and unusual encodings may be valid elsewhere but unsupported here. Browser jobs stop after ten seconds. Use the offline CLI if you need a reproducible diagnostic without this page.</p>',
 '<pre><code>node bin/doctor.mjs qbo /path/to/export.qbo --json</code></pre>',
 '<p>The fictional demo uses invented parser identifiers. Never import it into live company books. '+external(repo,'Read the MIT source and full limits')+'.</p>',
 optional
].join('\n')},
{slug:'ol-222',title:'Fix QuickBooks Error OL-222: File Checks and Next Steps',description:'Understand OL-222 on QuickBooks for Mac, distinguish local QBO format findings from financial-institution directory issues, and keep original files intact.',heading:'Fix QuickBooks error OL-222',lead:'First distinguish a file-format problem from a financial-institution directory problem. A small browser checker can help with the former; it cannot approve the bank.',body:[
 '<p>Intuit associates OL-222 in QuickBooks for Mac Web Connect with the file format or the financial-institution list. Begin with a backed-up company file, a supported product release and a fresh genuine QBO export from the bank. Follow '+external(sources.ol,'Intuit’s product-specific OL-222 guidance')+' for application and directory steps.</p>',
 '<h2>Check the file you actually downloaded</h2><p>A saved bank error page or a CSV renamed to .qbo is not a Web Connect export. The filename alone cannot establish the format. <a href="../#checker">Run the local checker</a> to examine supported OFX structure without sending the file to a server.</p>',
 '<p>Keep an untouched original. This page does not rewrite your bank export, replace the installed institution list or change account mappings.</p>',
 '<h2>Understand a format finding</h2><div class="table-scroll" role="region" aria-label="Local finding reference" tabindex="0"><table><thead><tr><th>Finding</th><th>What it means here</th><th>Next step</th></tr></thead><tbody>',
 '<tr><td><code>STRUCTURE</code></td><td>The content is malformed or outside this checker’s supported subset.</td><td>Check the export type and source; obtain a fresh bank file.</td></tr>',
 '<tr><td><code>DATE_FORMAT</code></td><td>A checked date cannot be read under the declared format.</td><td>Review the export and product/date convention; do not guess a date.</td></tr>',
 '<tr><td><code>DUPLICATE_FITID</code></td><td>An identifier repeats within one statement.</td><td>Review the transaction identities before importing; do not automatically delete rows.</td></tr>',
 '<tr><td><code>BANK_DIRECTORY_UNCHECKED</code></td><td>Current institution eligibility was not checked.</td><td>Use the correct product/version guidance and the bank’s actual export.</td></tr>',
 '</tbody></table></div>',
 '<h2>A fictional entity example</h2><p>An unescaped ampersand in a fictional source value is different from an institution error:</p><pre><code>&lt;NAME&gt;Example &amp; Co&lt;/NAME&gt;</code></pre><p>In XML-style text its escaped form is:</p><pre><code>&lt;NAME&gt;Example &amp;amp; Co&lt;/NAME&gt;</code></pre><p>The checker diagnoses a problem; it does not edit a file. Some genuine exports may use a valid syntax or encoding outside its subset.</p>',
 '<h2>If the local checks find no blocker</h2><p>Continue with the official product and bank workflow. A clean local report does not rule out directory age, supported-version restrictions, bank changes or account configuration. For the related institution-verification message, see the <a href="../financial-institution-intu-bid/">Web Connect and INTU.BID guide</a>.</p>',
 '<p>The '+external(sources.spec,'OFX Banking specification')+' is a reference for file structure, not a certification granted by this implementation.</p>',optional
].join('\n')},
{slug:'financial-institution-intu-bid',title:'QuickBooks Web Connect: Unable to Verify Financial Institution & INTU.BID List',description:'Find the right official INTU.BID directory guidance, understand ORG/FID/BANKID, and avoid substituting another bank’s identifier to bypass QuickBooks checks.',heading:'Unable to verify the financial institution',lead:'A bank ID that looks numeric is not proof of current QuickBooks eligibility. Use the genuine export and guidance for your exact product, version and country.',body:[
 '<p>The Web Connect institution-verification message belongs to QuickBooks Desktop’s bank-import workflow. Intuit’s '+external(sources.web,'official Web Connect troubleshooting')+' covers fresh bank downloads, supported versions, sign-in, bank notices and a separate test company. This free project only checks local file properties.</p>',
 '<h2>Where is the INTU.BID list?</h2><p>There is no universal static list here. The directory can differ by product, version and country. '+external(sources.ol,'Intuit’s Mac OL-222 article')+' links product-version lists; an old Mac or Quicken list is not automatically suitable for another Desktop release.</p>',
 '<p>Identify the exact target product first. Compare its official guidance with a fresh genuine QBO file. If support is unclear, ask the bank about its actual QuickBooks Web Connect service. This repository does not copy a vendor bank-number catalog or recommend a replacement identifier.</p>',
 '<h2>Fields that are easy to confuse</h2><div class="table-scroll" role="region" aria-label="Institution field reference" tabindex="0"><table><thead><tr><th>Field</th><th>Context</th><th>Boundary</th></tr></thead><tbody>',
 '<tr><td><code>FI/ORG</code></td><td>Institution organization in the sign-on response</td><td>Use the genuine export and product-specific guidance.</td></tr>',
 '<tr><td><code>FI/FID</code></td><td>Institution identifier</td><td>Do not replace it with an unrelated routing/account number.</td></tr>',
 '<tr><td><code>INTU.BID</code></td><td>Intuit institution identifier in a QBO file</td><td>Presence and digit shape do not prove eligibility.</td></tr>',
 '<tr><td><code>BANKID</code></td><td>Bank account context</td><td>It is not interchangeable with INTU.BID.</td></tr>',
 '<tr><td><code>ACCTID</code></td><td>Private account identifier</td><td>Keep the value out of public support issues.</td></tr>',
 '</tbody></table></div>',
 '<h2>Why not paste another bank’s ID?</h2><p>Changing an identifier to make a warning disappear does not establish the correct institution or account. It also does not prove that transaction identities, balances or import mappings are right. The local checker never performs that substitution.</p>',
 '<h2>Format inspection before import</h2><p><a href="../#checker">Check a QBO/OFX file locally</a> to find supported syntax and field issues. A CSV renamed to .qbo remains CSV. A directory update and a CSV-to-QBO conversion are separate tasks; neither is established by changing a filename.</p>',
 '<h2>CSV and processor statements</h2><p>Stripe/PayPal gross, fees, net values and settlement dates need a declared mapping and independent evidence. This checker does not convert processor CSVs or reconcile payouts. For spreadsheets, multi-page PDFs or processor-specific coverage, consult the separate workspace’s currently supported formats rather than assuming every export is handled.</p>',optional
].join('\n')},
{slug:'privacy',title:'Local File Handling and Privacy | OFX QBO Doctor',description:'How the local browser checker handles file contents, reports, workers and external links without bank-file uploads, analytics, accounts or client-side storage.',heading:'Your file stays in this browser',lead:'This page reads a selected file on your device. It has no file-upload endpoint, account system or checkout.',body:[
 '<h2>What happens when you check a file</h2><p>Your browser reads the selected file as UTF-8 and passes the text to a local worker running the same MIT diagnostic core as the CLI. The worker returns finding codes, positions and counts. It does not send file contents, account identifiers, transaction names or monetary values to a server.</p>',
 '<p>The native file picker may show the selected filename on your device. This page does not copy that name into a report, URL or telemetry event. No analytics, ad scripts, remote fonts or third-party runtime libraries are included.</p>',
 '<h2>What is stored?</h2><p>The page does not write the file or report to localStorage, IndexedDB, cookies, a service worker or URL history. The selected file and report can remain in the tab’s memory until you clear them or close the tab. Clear cancels the current worker and removes the page’s selection/results; this is not a promise of forensic memory erasure by your operating system.</p>',
 '<h2>Normal website requests still exist</h2><p>GitHub Pages delivers the HTML, styles and scripts and can receive ordinary request metadata such as IP address and user agent. That is separate from uploading your selected bank file. Opening a linked website makes a new request to that website.</p>',
 '<h2>External workspace links</h2><p>Optional StatementProof links contain only static source/campaign labels. No selected file, filename, account, result or question is placed in those links. The other service has its own limits, privacy information and availability; no login or purchase takes place on this project site.</p>',
 '<h2>Share diagnostics carefully</h2><p>Reports omit raw account and transaction values but still reveal document structure and counts. Review any information before sharing it. Use only synthetic examples in public issues. This site cannot approve a financial institution, certify a native QuickBooks/Xero import or prove complete reconciliation.</p>',
 '<p>'+external(repo,'Inspect the source')+' or <a href="../#checker">return to the local checker</a>.</p>'
].join('\n')}
];
function nav(prefix,current) {
 const links=[['','Local checker'],['ol-222/','OL-222'],['financial-institution-intu-bid/','Institution IDs'],['privacy/','Privacy']];
 return links.map(([path,label])=>'<a href="'+prefix+path+'"'+(path===(current?current+'/':'')?' aria-current="page"':'')+'>'+label+'</a>').join('')+external(repo,'Source');
}
for(const page of pages) {
 const prefix=page.slug?'../':'./',canonical=base+(page.slug?page.slug+'/':''),directory=page.slug?join(docs,page.slug):docs;
 await mkdir(directory,{recursive:true});
 const html=[
 '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
 '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\'; script-src \'self\'; style-src \'self\'; img-src \'self\' data:; worker-src \'self\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'">',
 '<meta name="referrer" content="no-referrer"><title>'+page.title.replace(/&/g,'&amp;')+'</title>',
 '<meta name="description" content="'+page.description.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+canonical+'">',
 '<meta property="og:type" content="website"><meta property="og:title" content="'+page.title.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"><meta property="og:url" content="'+canonical+'"><meta property="og:site_name" content="OFX QBO Doctor">',
 '<link rel="icon" type="image/svg+xml" href="'+prefix+'assets/favicon.svg"><link rel="stylesheet" href="'+prefix+'assets/site.css"></head><body>',
 '<a class="skip" href="#main">Skip to content</a><header class="masthead"><div class="masthead-inner"><a class="brand" href="'+prefix+'">OFX QBO Doctor<small>An Aplune open-source utility</small></a><nav class="desktop-nav" aria-label="Project navigation">'+nav(prefix,page.slug)+'</nav><details class="mobile-nav"><summary>Guides</summary><nav aria-label="Project navigation">'+nav(prefix,page.slug)+'</nav></details></div></header>',
 '<div class="doc-shell"><aside class="topics"><h2>Help topics</h2><nav aria-label="Help topics">'+nav(prefix,page.slug)+'</nav><p>Limited local diagnostics. Not institution verification or import certification.</p></aside>',
 '<main id="main" class="content'+(page.checker?' checker-page':'')+'"><h1>'+page.heading+'</h1>'+(page.checker?page.body.replace('</ol></section>','</ol></section><p class="lead checker-intro">'+page.lead+'</p>'):'<p class="lead">'+page.lead+'</p>'+page.body)+'<p class="updated">Documentation checked 6 December 2026. Follow current product-specific guidance.</p></main></div>',
 '<footer class="footer"><span>OFX QBO Doctor · MIT · Aplune</span><nav aria-label="Project resources"><a href="'+prefix+'privacy/">Local data handling</a><a href="'+prefix+'sitemap.xml">Sitemap</a>'+external(repo,'Source repository')+'</nav><span>Independent project; no Intuit or Xero affiliation.</span></footer>',
 page.checker?'<script type="module" src="'+prefix+'assets/checker.js"></script>':'<script type="module" src="'+prefix+'assets/navigation.js"></script>',
 '</body></html>'
 ].join('\n');
 await writeFile(join(directory,'index.html'),html);
}
await writeFile(join(docs,'assets/navigation.js'),"for(const details of document.querySelectorAll('.mobile-nav'))details.addEventListener('keydown',event=>{if(event.key==='Escape'){details.open=false;details.querySelector('summary').focus();}});\n");
await writeFile(join(docs,'.nojekyll'),'');
await writeFile(join(docs,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'<url><loc>'+base+(p.slug?p.slug+'/':'')+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log(JSON.stringify({pages:pages.length,base,canonicalCoreCopied:true,syntheticExampleOnly:true,zeroUploadRuntime:true}));
