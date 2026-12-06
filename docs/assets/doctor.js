/** SPDX-License-Identifier: MIT. No network, input rewriting, or external dependencies. */
export const scope = 'Local diagnostics only. Not bank verification, an import guarantee, or reconciliation proof.';
const aggregates = new Set('OFX SIGNONMSGSRSV1 SONRS STATUS FI BANKMSGSRSV1 STMTTRNRS STMTRS BANKACCTFROM BANKTRANLIST STMTTRN LEDGERBAL AVAILBAL CREDITCARDMSGSRSV1 CCSTMTTRNRS CCSTMTRS CCACCTFROM BANKACCTTO CCACCTTO'.split(' '));
const leaves = new Set('CODE SEVERITY MESSAGE DTSERVER LANGUAGE ORG FID INTU.BID TRNUID CURDEF BANKID BRANCHID ACCTID ACCTTYPE DTSTART DTEND TRNTYPE DTPOSTED DTUSER DTAVAIL TRNAMT FITID CHECKNUM REFNUM NAME MEMO BALAMT DTASOF'.split(' '));
const supportedCurrencies = new Set(['USD','GBP','CAD','AUD']);
export function report(format) {
  const output={schemaVersion:1,tool:'ofx-qbo-doctor',format,scope,summary:{},counts:{error:0,warning:0,info:0},findings:[],truncated:false};
  return {output,add(severity,code,message,where={}) {
    output.counts[severity]++;
    if(output.findings.length<200)output.findings.push({severity,code,message,...where});
    else output.truncated=true;
  },finish(){output.passed=output.counts.error===0;return output;}};
}
export function validDate(year,month,day) {
  if(!Number.isInteger(year)||year<1||month<1||month>12||day<1)return false;
  const leap=year%4===0&&(year%100!==0||year%400===0);
  return day<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1];
}
export function parseMoney(value,decimal='.') {
  if(value.trim().length>70)throw new Error('Money field exceeds this diagnostic limit.');
  const escaped=decimal==='.'?'\\.':',';
  const match=new RegExp('^([+-]?)(\\d+)(?:'+escaped+'(\\d{1,2}))?$').exec(value.trim());
  if(!match)throw new Error('Use a plain decimal amount with at most two fractional digits; no grouping or currency symbols.');
  return (match[1]==='-'?-1n:1n)*(BigInt(match[2])*100n+BigInt((match[3]||'').padEnd(2,'0')));
}
function ofxDate(text) {
  const m=/^(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2})(\d{2})(?:\.\d{1,6})?)?(?:\[([+-]?\d{1,2}(?:\.\d+)?):([A-Za-z0-9]{1,12})\])?$/.exec(text);
  return Boolean(m&&validDate(+m[1],+m[2],+m[3])&&(!m[4]||(+m[4]<24&&+m[5]<60&&+m[6]<60))&&(!m[7]||Math.abs(Number(m[7]))<=14));
}
function decodeEntities(text) {
  if(/&(?!(?:amp|lt|gt|apos|quot|#\d+|#x[0-9a-f]+);)/i.test(text))throw new Error('Unescaped or unsupported entity in element text.');
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|apos|quot);/gi,(_,entity)=>{
    const names={amp:'&',lt:'<',gt:'>',apos:"'",quot:'"'};
    if(!entity.startsWith('#'))return names[entity.toLowerCase()];
    const n=entity[1].toLowerCase()==='x'?parseInt(entity.slice(2),16):Number(entity.slice(1));
    if(!n||n>0x10ffff||(n>=0xd800&&n<=0xdfff)||(n<0x20&&![9,10,13].includes(n))||n===0xfffe||n===0xffff)throw new Error('Unsupported character entity.');
    return String.fromCodePoint(n);
  });
}
export function parseOfx(text) {
  if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/.test(text))throw new Error('Illegal control or noncharacter in OFX text.');
  if(/<!DOCTYPE|<!ENTITY|<!\[CDATA\[/i.test(text))throw new Error('DTD, entity declarations and CDATA are outside this diagnostic subset.');
  const start=text.search(/<OFX(?:\s|>)/i);
  if(start<0)throw new Error('No OFX root found; HTML and renamed CSV files are not QBO files.');
  const prefix=text.slice(0,start);
  if(prefix.includes('<')&&!/^(?:\s*<\?(?:xml|OFX)\b[\s\S]*?\?>\s*)+$/i.test(prefix))throw new Error('Unsupported preamble before OFX.');
  const xml=/<\?(?:xml|OFX)\b/i.test(prefix)||!/OFXHEADER\s*:/i.test(prefix);
  const body=text.slice(start).replace(/<!--[\s\S]*?-->/g,'');
  if(body.includes('<!--'))throw new Error('Unterminated comment.');
  const closed=new Set([...body.matchAll(/<\/([A-Za-z][\w.-]*)\s*>/g)].map(m=>m[1].toUpperCase()));
  const document={tag:'#document',children:[],text:''};const stack=[document];let count=0,cursor=0;
  const tokens=/<[^>]*>|[^<]+/g;let m;
  while((m=tokens.exec(body))) {
    if(m.index!==cursor)throw new Error('Unclosed tag.');cursor=tokens.lastIndex;
    const token=m[0];
    if(!token.startsWith('<')) {
      if(stack.length===1&&token.trim())throw new Error('Text outside OFX root.');
      stack.at(-1).text+=decodeEntities(token);continue;
    }
    const tag=/^<(\/?)([A-Za-z][\w.-]*)(\s*\/?)>$/.exec(token);
    if(!tag)throw new Error('Unsupported tag syntax or attributes; this is not a full XML validator.');
    const closing=tag[1]==='/',name=tag[2].toUpperCase();
    if(!xml&&stack.length>1&&!stack.at(-1).aggregate&&!(closing&&stack.at(-1).tag===name))stack.pop();
    if(closing) {
      if(stack.length<2||stack.at(-1).tag!==name)throw new Error('Mismatched aggregate closing tag.');
      stack.pop();continue;
    }
    if(++count>100000||stack.length>=64)throw new Error('Document structural limit exceeded.');
    const node={tag:name,text:'',children:[],aggregate:aggregates.has(name)||(!leaves.has(name)&&closed.has(name))};
    stack.at(-1).children.push(node);
    if(!tag[3].includes('/'))stack.push(node);
  }
  if(cursor!==body.length)throw new Error('Unclosed tag.');
  if(!xml&&stack.length>1&&!stack.at(-1).aggregate)stack.pop();
  if(stack.length!==1||document.children.length!==1||document.children[0].tag!=='OFX')throw new Error('Unclosed or multiple OFX roots.');
  return {root:document.children[0],prefix,xml};
}
function all(node,tag) {const tags=new Set(Array.isArray(tag)?tag:[tag]),found=[],todo=[node];while(todo.length){const n=todo.pop();if(tags.has(n.tag))found.push(n);for(let i=n.children.length-1;i>=0;i--)todo.push(n.children[i]);}return found;}
export function diagnoseOfx(text) {
  const r=report('qbo-ofx');let parsed;
  try{parsed=parseOfx(text);}catch(e){r.add('error','STRUCTURE',e.message);return r.finish();}
  r.output.summary.syntax=parsed.xml?'XML-subset':'OFX-1-SGML';
  if(!parsed.xml) {
    const headers=new Map([...parsed.prefix.matchAll(/^([A-Z]+):([^\r\n]*)/gm)].map(m=>[m[1],m[2].trim()]));
    if(headers.get('OFXHEADER')!=='100'||headers.get('DATA')!=='OFXSGML')r.add('error','SGML_HEADER','OFX 1 needs OFXHEADER:100 and DATA:OFXSGML.');
    if(!headers.get('VERSION'))r.add('error','SGML_VERSION','OFX version header is missing.');
    else if(headers.get('VERSION')!=='102')r.add('warning','VERSION_SCOPE','The SGML smoke fixture covers VERSION:102; confirm this version against the target product.');
    if(/[^\x00-\x7F]/.test(text)&&headers.get('CHARSET')!=='65001')r.add('warning','ENCODING_SCOPE','UTF-8 input includes non-ASCII text but its legacy header does not declare UTF-8. Confirm encoding with the exporter.');
  }
  const value=(node,tag,where={},required=true)=>{
    const matches=node.children.filter(n=>n.tag===tag);
    if(matches.length>1)r.add('error','DUPLICATE_FIELD','Repeated singleton '+tag+'.',where);
    const result=matches[0]?.text.trim()||'';
    if(required&&!result)r.add('error','MISSING_FIELD','Missing '+tag+'.',where);
    return result;
  };
  const signons=all(parsed.root,'SONRS');
  if(signons.length!==1)r.add('error','SIGNON','Expected one SONRS response.');
  for(const signon of signons)if(signon.children.filter(n=>n.tag==='STATUS').length!==1)r.add('error','SIGNON_STATUS','Expected one STATUS in SONRS.');
  for(const status of all(parsed.root,'STATUS')) {
    const code=value(status,'CODE');
    if(code&&!/^\d+$/.test(code))r.add('error','STATUS_CODE','Status code must be numeric.');
    else if(code&&BigInt(code)!==0n)r.add('error','PROVIDER_STATUS','The file reports a non-success provider status.');
  }
  const bids=all(parsed.root,'INTU.BID');
  r.output.summary.intuBidPresent=Boolean(bids.length&&bids[0].text.trim());
  if(bids.length>1)r.add('error','DUPLICATE_BID','More than one INTU.BID was found.');
  if(!bids.length||!bids[0].text.trim())r.add('warning','BID_MISSING','No INTU.BID found. Generic OFX may omit it; check the genuine QBO export for Desktop Web Connect.');
  else if(!/^\d+$/.test(bids[0].text.trim()))r.add('error','BID_FORMAT','INTU.BID must contain decimal digits.');
  r.add('warning','BANK_DIRECTORY_UNCHECKED','Institution eligibility and the product-specific Intuit directory were not checked. Never substitute another bank ID.');
  const statements=all(parsed.root,['STMTRS','CCSTMTRS']);let transactions=0;
  if(!statements.length)r.add('error','STATEMENT_MISSING','No bank or credit-card statement response found.');
  statements.forEach((statement,i)=>{
    const where={statement:i+1};const currency=value(statement,'CURDEF',where);
    if(currency&&!supportedCurrencies.has(currency))r.add('warning','CURRENCY_SCOPE','The two-decimal policy targets USD, GBP, CAD and AUD; confirm this currency separately.',where);
    const acctTag=statement.tag==='STMTRS'?'BANKACCTFROM':'CCACCTFROM';
    const accounts=statement.children.filter(n=>n.tag===acctTag);
    if(accounts.length!==1)r.add('error','ACCOUNT','Expected one '+acctTag+'.',where);
    if(accounts[0]) {
      value(accounts[0],'ACCTID',where);
      if(acctTag==='BANKACCTFROM'){value(accounts[0],'BANKID',where);value(accounts[0],'ACCTTYPE',where);}
    }
    const lists=statement.children.filter(n=>n.tag==='BANKTRANLIST');
    if(lists.length!==1)r.add('error','TRANSACTION_LIST','Expected one BANKTRANLIST.',where);
    if(!lists[0])return;
    for(const tag of ['DTSTART','DTEND']) {const dt=value(lists[0],tag,where);if(dt&&!ofxDate(dt))r.add('error','DATE_FORMAT','Invalid or unsupported '+tag+' timestamp.',where);}
    const seen=new Set(),items=lists[0].children.filter(n=>n.tag==='STMTTRN');transactions+=items.length;
    if(!items.length)r.add('info','EMPTY_STATEMENT','This statement has no transaction records.',where);
    items.forEach((transaction,j)=>{
      const at={...where,transaction:j+1};const type=value(transaction,'TRNTYPE',at),date=value(transaction,'DTPOSTED',at),amount=value(transaction,'TRNAMT',at),fitid=value(transaction,'FITID',at);
      if(type&&!/^[A-Z]+$/.test(type))r.add('warning','TRANSACTION_TYPE','Unusual transaction type; confirm against the OFX specification.',at);
      if(date&&!ofxDate(date))r.add('error','DATE_FORMAT','Invalid or unsupported DTPOSTED timestamp.',at);
      if(amount)try{parseMoney(amount);}catch{r.add('error','AMOUNT_FORMAT','Unsupported amount: use a plain dot-decimal value with at most two fractional digits.',at);}
      if(fitid){if(seen.has(fitid))r.add('error','DUPLICATE_FITID','Repeated FITID within this statement; verify the export before import.',at);seen.add(fitid);}
      const name=transaction.children.find(n=>n.tag==='NAME')?.text||'';
      if([...name].length>32)r.add('warning','NAME_LENGTH','NAME exceeds 32 characters; check the target product and version.',at);
    });
    if(!statement.children.some(n=>n.tag==='LEDGERBAL'))r.add('warning','LEDGER_BALANCE_MISSING','No LEDGERBAL. This tool does not prove statement completeness or reconciliation.',where);
    for(const balance of statement.children.filter(n=>n.tag==='LEDGERBAL')) {
      const amount=value(balance,'BALAMT',where),date=value(balance,'DTASOF',where);
      if(amount)try{parseMoney(amount);}catch{r.add('error','BALANCE_FORMAT','Unsupported ledger amount under the two-decimal policy.',where);}
      if(date&&!ofxDate(date))r.add('error','DATE_FORMAT','Invalid or unsupported balance DTASOF timestamp.',where);
    }
  });
  r.output.summary.statements=statements.length;r.output.summary.transactions=transactions;
  return r.finish();
}
export function parseCsv(text,delimiter=',') {
  if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text))throw new Error('Illegal control character in CSV text.');
  if(![',',';','\t'].includes(delimiter))throw new Error('Delimiter must be comma, semicolon or tab.');
  const rows=[];let row=[],field='',quoted=false,afterQuote=false;
  const pushField=()=>{row.push(field);field='';afterQuote=false;if(row.length>256)throw new Error('Column limit exceeded.');};
  const pushRow=()=>{rows.push(row);row=[];if(rows.length>50001)throw new Error('Record limit exceeded.');};
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++) {
    const ch=text[i];
    if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;afterQuote=true;}}else field+=ch;continue;}
    if(afterQuote&&ch!==delimiter&&ch!=='\r'&&ch!=='\n')throw new Error('Unexpected character after closing CSV quote.');
    if(ch==='"'){if(field)throw new Error('Quote inside an unquoted CSV field.');quoted=true;}
    else if(ch===delimiter)pushField();
    else if(ch==='\r'||ch==='\n'){pushField();pushRow();if(ch==='\r'&&text[i+1]==='\n')i++;}
    else field+=ch;
  }
  if(quoted)throw new Error('Unclosed CSV quote.');
  if(field||row.length||afterQuote){pushField();pushRow();}
  return rows;
}
function csvDate(text,format) {
  const patterns={'YYYY-MM-DD':/^(\d{4})-(\d{2})-(\d{2})$/,'MM/DD/YYYY':/^(\d{2})\/(\d{2})\/(\d{4})$/,'DD/MM/YYYY':/^(\d{2})\/(\d{2})\/(\d{4})$/};
  const m=patterns[format]?.exec(text);if(!m)return false;
  const [y,month,day]=format==='YYYY-MM-DD'?[+m[1],+m[2],+m[3]]:format==='MM/DD/YYYY'?[+m[3],+m[1],+m[2]]:[+m[3],+m[2],+m[1]];
  return validDate(y,month,day);
}
export function diagnoseCsv(text,options={}) {
  const r=report('csv');const opts={delimiter:',',dateColumn:'Date',descriptionColumn:'Description',amountColumn:'Amount',dateFormat:'YYYY-MM-DD',decimal:'.',...options};
  if(!['YYYY-MM-DD','MM/DD/YYYY','DD/MM/YYYY'].includes(opts.dateFormat)||!['.',','].includes(opts.decimal)){r.add('error','OPTIONS','Unsupported date format or decimal separator.');return r.finish();}
  let rows;try{rows=parseCsv(text,opts.delimiter);}catch(e){r.add('error','CSV_SYNTAX',e.message);return r.finish();}
  if(!rows.length){r.add('error','EMPTY_FILE','CSV has no header.');return r.finish();}
  const header=rows[0].map(s=>s.trim().toLowerCase()),seenHeader=new Set();
  header.forEach((name,i)=>{if(!name)r.add('error','EMPTY_HEADER','Empty column header.',{column:i+1});if(seenHeader.has(name))r.add('error','DUPLICATE_HEADER','Duplicate column header.',{column:i+1});seenHeader.add(name);});
  const column=(label)=>{const i=header.indexOf(label.trim().toLowerCase());if(i<0)r.add('error','MISSING_COLUMN','A configured column is missing. Check column flags; values are not echoed.');return i;};
  const date=column(opts.dateColumn),description=column(opts.descriptionColumn);
  const split=Boolean(opts.debitColumn||opts.creditColumn);
  if(split&&(!opts.debitColumn||!opts.creditColumn)){r.add('error','MONEY_COLUMNS','Provide both debit and credit column names.');return r.finish();}
  const amount=split?-1:column(opts.amountColumn),debit=split?column(opts.debitColumn):-1,credit=split?column(opts.creditColumn):-1;
  if(r.output.counts.error)return r.finish();
  const selected=[date,description,...(split?[debit,credit]:[amount])];
  if(new Set(selected).size!==selected.length){r.add('error','COLUMN_ROLE_COLLISION','Date, description and money roles must use different columns.');return r.finish();}
  let records=0;const seen=new Set();
  rows.slice(1).forEach((row,j)=>{
    const at={record:j+2};if(row.every(s=>!s.trim())){r.add('warning','BLANK_ROW','Blank record skipped.',at);return;}records++;
    if(row.length!==header.length){r.add('error','COLUMN_COUNT','Record width differs from the header.',at);return;}
    if(!csvDate(row[date].trim(),opts.dateFormat))r.add('error','DATE_FORMAT','Date does not match the explicit format or calendar.',at);
    if(!row[description].trim())r.add('warning','EMPTY_DESCRIPTION','Description is empty.',at);
    try {
      if(!split){if(parseMoney(row[amount],opts.decimal)===0n)r.add('warning','ZERO_AMOUNT','Zero amount; review the target upload rules.',at);}
      else {
        const d=row[debit].trim(),c=row[credit].trim();
        if((d!==''&&c!=='')||(!d&&!c))throw new Error();
        if(parseMoney(d||c,opts.decimal)<0n)throw new Error();
        if(parseMoney(d||c,opts.decimal)===0n)r.add('warning','ZERO_AMOUNT','Zero amount; review the target upload rules.',at);
      }
    }catch{r.add('error','AMOUNT_FORMAT','Use one plain decimal amount; split columns require one nonnegative value and one empty cell.',at);}
    const key=JSON.stringify(row);
    if(seen.has(key))r.add('warning','IDENTICAL_RECORD','Identical full record repeated. It may be genuine; review rather than automatically deleting it.',at);
    seen.add(key);
  });
  r.output.summary.records=records;r.output.summary.columns=header.length;r.output.summary.dateFormat=opts.dateFormat;r.output.summary.moneyMode=split?'separate-columns-no-direction-inference':'signed-amount';
  r.add('info','NO_RECONCILIATION','Column checks do not prove completeness, account type, debit/credit mapping, or agreement with an independent balance.');
  return r.finish();
}
export const bidReference=[
  {field:'FI/ORG',meaning:'Financial institution organization identifier; use the genuine export and product-specific Intuit guidance.'},
  {field:'FI/FID',meaning:'Institution identifier in the OFX sign-on response; not interchangeable with a routing number.'},
  {field:'INTU.BID',meaning:'Intuit institution identifier. Format checks cannot establish whether Intuit currently accepts the institution.'},
  {field:'BANKACCTFROM/BANKID',meaning:'Bank identifier for the account context; not a substitute for INTU.BID.'},
  {field:'BANKACCTFROM/ACCTID',meaning:'Private account identifier. Do not paste this value into public support issues.'},
  {field:'FIDIR.txt',meaning:'Use the Intuit directory and instructions for your exact QuickBooks product/version/country. No bank-ID catalog is bundled.'},
];
