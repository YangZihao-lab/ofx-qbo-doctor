import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {diagnoseCsv,diagnoseOfx,parseCsv,parseMoney} from '../src/doctor.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const qbo=await readFile(new URL('../examples/fictional.qbo',import.meta.url),'utf8');
const csv=await readFile(new URL('../examples/fictional.csv',import.meta.url),'utf8');
const has=(r,code)=>r.findings.some(x=>x.code===code);
test('fictional SGML has no local errors and still warns that bank eligibility is unchecked',()=>{
 const r=diagnoseOfx(qbo);assert.equal(r.counts.error,0);assert.equal(r.summary.transactions,2);assert(has(r,'BANK_DIRECTORY_UNCHECKED'));
});
test('well-formed XML subset keeps the same transaction identity',()=>{
 const xml='<?xml version="1.0"?><?OFX OFXHEADER="200" VERSION="220"?>'+qbo.slice(qbo.indexOf('<OFX>')).replace(/<([A-Z][\w.]*)>([^<]+)(?=<)/g,'<$1>$2</$1>');
 const r=diagnoseOfx(xml);assert.equal(r.counts.error,0);assert.equal(r.summary.syntax,'XML-subset');assert.equal(r.summary.transactions,2);
});
test('duplicate FITID in one statement is blocking',()=>assert(has(diagnoseOfx(qbo.replace('fictional-002','fictional-001')),'DUPLICATE_FITID')));
test('the same FITIDs in a separate statement are not duplicate imports by themselves',()=>{
 const statement=qbo.match(/<STMTTRNRS>[\s\S]*?<\/STMTTRNRS>/)[0];
 const r=diagnoseOfx(qbo.replace('</BANKMSGSRSV1>',statement+'</BANKMSGSRSV1>'));assert.equal(r.counts.error,0);assert.equal(r.summary.statements,2);
});
test('bad calendar date and ambiguous monetary precision are diagnosed',()=>{
 assert(has(diagnoseOfx(qbo.replace('20260102120000','20260230120000')),'DATE_FORMAT'));
 assert(has(diagnoseOfx(qbo.replace('<TRNAMT>25.00','<TRNAMT>25.001')),'AMOUNT_FORMAT'));
});
test('a missing or duplicate required transaction amount cannot pass',()=>{
 assert(has(diagnoseOfx(qbo.replace('<TRNAMT>25.00','')),'MISSING_FIELD'));
 assert(has(diagnoseOfx(qbo.replace('<TRNAMT>25.00','<TRNAMT>25.00<TRNAMT>25.00')),'DUPLICATE_FIELD'));
});
test('unclosed containers and mismatched closing tags fail structurally',()=>{
 assert(has(diagnoseOfx(qbo.replace('</BANKTRANLIST>','')),'STRUCTURE'));
 assert(has(diagnoseOfx(qbo.replace('</OFX>','</BROKEN>')),'STRUCTURE'));
});
test('HTML and renamed CSV are not accepted as QBO',()=>{
 assert(has(diagnoseOfx('<html><body>Download unavailable</body></html>'),'STRUCTURE'));
 assert(has(diagnoseOfx(csv),'STRUCTURE'));
});
test('unescaped ampersands fail; standard escaped text is parsed without leaking it',()=>{
 assert(has(diagnoseOfx(qbo.replace('Fictional deposit','Client & Co')),'STRUCTURE'));
 const r=diagnoseOfx(qbo.replace('Fictional deposit','Client &amp; Co'));assert.equal(r.counts.error,0);assert(!JSON.stringify(r).includes('Client'));
});
test('DTD/XXE, CDATA and unexpected tag attributes are not processed',()=>{
 for(const text of ['<!DOCTYPE OFX [<!ENTITY x SYSTEM "file:///etc/passwd">]>'+qbo,qbo.replace('Fictional deposit','<![CDATA[private]]>'),qbo.replace('<OFX>','<OFX unexpected="yes">')])assert(has(diagnoseOfx(text),'STRUCTURE'));
});
test('a provider error and malformed INTU.BID remain distinct findings',()=>{
 assert(has(diagnoseOfx(qbo.replace('<CODE>0','<CODE>2000')),'PROVIDER_STATUS'));
 assert(has(diagnoseOfx(qbo.replace('<INTU.BID>999999','<INTU.BID>not-a-number')),'BID_FORMAT'));
});
test('no account identifiers, FITIDs, names or monetary values appear in the report',()=>{
 const r=JSON.stringify(diagnoseOfx(qbo));for(const secret of ['FICTIONAL-NOT-A-BANK-ACCOUNT','fictional-001','Fictional deposit','25.00'])assert(!r.includes(secret));
});
test('integer minor units are exact above the safe Number range',()=>{
 assert.equal(parseMoney('9007199254740993.01'),900719925474099301n);assert.equal(parseMoney('-0.01'),-1n);assert.equal(parseMoney('12,3',','),1230n);
 for(const value of ['1,000.00','1e3','NaN','Infinity','$12','(12.00)','0.001'])assert.throws(()=>parseMoney(value));
});
test('CSV handles BOM, CRLF, commas, doubled quotes and quoted newlines',()=>{
 const input='\uFEFFDate,Description,Amount\r\n2024-02-29,"A, ""B""\nline",-0.01\r\n';
 assert.equal(diagnoseCsv(input).counts.error,0);assert.equal(parseCsv(input)[1][1],'A, "B"\nline');
});
test('CSV quoted and unquoted malformed fields are rejected',()=>{
 for(const text of ['Date,Description,Amount\n2026-01-01,"oops,1','Date,Description,Amount\n2026-01-01,"ok"x,1','Date,Description,Amount\n2026-01-01,un"quoted,1'])assert(has(diagnoseCsv(text),'CSV_SYNTAX'));
});
test('three-column CSV and explicit four-column CSV are independently checked',()=>{
 assert.equal(diagnoseCsv(csv).counts.error,0);
 const r=diagnoseCsv('Date,Description,Debit,Credit\n2026-01-02,Expense,2.50,\n2026-01-03,Deposit,,5.00',{debitColumn:'Debit',creditColumn:'Credit'});
 assert.equal(r.counts.error,0);assert.equal(r.summary.moneyMode,'separate-columns-no-direction-inference');
});
test('split columns reject both-filled, both-empty and negative values without reversing signs',()=>{
 for(const pair of ['2,3',',','-2,','0,3'])assert(has(diagnoseCsv('Date,Description,Debit,Credit\n2026-01-01,Example,'+pair,{debitColumn:'Debit',creditColumn:'Credit'}),'AMOUNT_FORMAT'));
});
test('locale requires explicit date, delimiter and decimal conventions',()=>{
 const text='Date;Description;Amount\n31/12/2026;Fictional expense;-2,50';
 assert.equal(diagnoseCsv(text,{delimiter:';',dateFormat:'DD/MM/YYYY',decimal:','}).counts.error,0);
 assert(has(diagnoseCsv('Date,Description,Amount\n01/02/2026,Ambiguous,1'),'DATE_FORMAT'));
 assert(has(diagnoseCsv('Date,Description,Amount\n2023-02-29,Invalid,1'),'DATE_FORMAT'));
});
test('duplicate headers, missing columns, conflicting roles and row widths fail',()=>{
 assert(has(diagnoseCsv('Date,Description,Amount,amount\n2026-01-01,A,1,1'),'DUPLICATE_HEADER'));
 assert(has(diagnoseCsv('Date,Description,Value\n2026-01-01,A,1'),'MISSING_COLUMN'));
 assert(has(diagnoseCsv(csv,{amountColumn:'Date'}),'COLUMN_ROLE_COLLISION'));
 assert(has(diagnoseCsv('Date,Description,Amount\n2026-01-01,A,1,extra'),'COLUMN_COUNT'));
});
test('identical full rows warn rather than deleting legitimate transactions',()=>{
 const r=diagnoseCsv(csv+csv.split('\n')[1]+'\n');assert.equal(r.counts.error,0);assert(has(r,'IDENTICAL_RECORD'));
});
test('the finding display is bounded but failures are never hidden as success',()=>{
 const r=diagnoseCsv('Date,Description,Amount\n'+Array.from({length:300},()=>',,bad').join('\n'));
 assert.equal(r.findings.length,200);assert(r.truncated);assert(r.counts.error>=300);assert.equal(r.passed,false);
});
test('CLI defaults, strict mode, JSON and private read failures have distinct exit behavior',()=>{
 const run=(args)=>spawnSync(process.execPath,['bin/doctor.mjs',...args],{cwd:root,encoding:'utf8'});
 const q=run(['qbo','examples/fictional.qbo','--json']);assert.equal(q.status,0);assert.equal(JSON.parse(q.stdout).summary.transactions,2);
 assert.equal(run(['qbo','examples/fictional.qbo','--strict']).status,1);
 assert.equal(run(['csv','examples/fictional.csv','--json']).status,0);
 const bad=run(['csv','PRIVATE-CUSTOMER-SECRET.csv']);assert.equal(bad.status,2);assert(!bad.stderr.includes('PRIVATE-CUSTOMER-SECRET'));
 assert.equal(run(['bid-reference','--json']).status,0);
 assert.equal(run(['csv','examples/fictional.csv','--unknown']).status,2);
});
test('the CLI never rewrites its input fixture',async()=>{
 const before=await readFile(new URL('../examples/fictional.qbo',import.meta.url));
 spawnSync(process.execPath,['bin/doctor.mjs','qbo','examples/fictional.qbo'],{cwd:root});
 assert.deepEqual(await readFile(new URL('../examples/fictional.qbo',import.meta.url)),before);
});

test('missing SGML headers and sign-on status cannot pass',()=>{
 assert(has(diagnoseOfx(qbo.replace('OFXHEADER:100','OFXHEADER:999')),'SGML_HEADER'));
 assert(has(diagnoseOfx(qbo.replace('VERSION:102','')),'SGML_VERSION'));
 assert(has(diagnoseOfx(qbo.replace('<STATUS><CODE>0<SEVERITY>INFO</STATUS>','')),'SIGNON_STATUS'));
});
test('malformed closing balance remains a diagnostic rather than a proof',()=>{
 assert(has(diagnoseOfx(qbo.replace('<BALAMT>20.50','<BALAMT>not-money')),'BALANCE_FORMAT'));
});

test('NUL and forbidden C0 controls cannot be hidden inside OFX or CSV text',()=>{
 for(const ch of ['\0','\u0001','\u000b','\u001f']){
  assert(has(diagnoseOfx(qbo.replace('Fictional deposit','Fictional'+ch+'deposit')),'STRUCTURE'));
  assert(has(diagnoseCsv(csv.replace('Fictional deposit','Fictional'+ch+'deposit')),'CSV_SYNTAX'));
 }
});
test('an extremely long monetary token is rejected without a giant BigInt conversion',()=>assert.throws(()=>parseMoney('9'.repeat(1000))));

test('multi-account diagnostic positions follow source order',()=>{
 const statement=qbo.match(/<STMTTRNRS>[\s\S]*?<\/STMTTRNRS>/)[0];
 const invalid=statement.replace('<TRNAMT>25.00','<TRNAMT>bad');
 const r=diagnoseOfx(qbo.replace('</BANKMSGSRSV1>',invalid+'</BANKMSGSRSV1>'));
 assert.equal(r.findings.find(f=>f.code==='AMOUNT_FORMAT').statement,2);
});

test('numeric references cannot hide illegal XML controls',()=>{
 for(const entity of ['&#0;','&#1;','&#11;','&#31;','&#x1f;','&#65534;','&#65535;'])assert(has(diagnoseOfx(qbo.replace('Fictional deposit',entity)),'STRUCTURE'));
 assert.equal(diagnoseOfx(qbo.replace('Fictional deposit','Example &#9; text')).counts.error,0);
});
