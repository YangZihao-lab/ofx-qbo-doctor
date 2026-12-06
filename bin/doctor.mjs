#!/usr/bin/env node
import {readFile,stat} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {diagnoseCsv,diagnoseOfx,bidReference,scope,report} from '../src/doctor.mjs';
const help='Usage: node bin/doctor.mjs qbo FILE [--json] [--strict]\n       node bin/doctor.mjs csv FILE [--json] [--date-format YYYY-MM-DD|MM/DD/YYYY|DD/MM/YYYY]\n         [--date-column Date] [--description-column Description] [--amount-column Amount]\n         [--debit-column Debit --credit-column Credit] [--delimiter ,|;|tab] [--decimal .|,]\n       node bin/doctor.mjs bid-reference [--json]\nExit: 0 no blocking local finding; 1 diagnostics failed (or warnings with --strict); 2 usage/read/encoding failure.\n'+scope;
try {
  const {values,positionals}=parseArgs({allowPositionals:true,strict:true,options:{json:{type:'boolean'},strict:{type:'boolean'},help:{type:'boolean',short:'h'},delimiter:{type:'string'},decimal:{type:'string'},'date-format':{type:'string'},'date-column':{type:'string'},'description-column':{type:'string'},'amount-column':{type:'string'},'debit-column':{type:'string'},'credit-column':{type:'string'}}});
  if(values.help){console.log(help);process.exit(0);}
  const [command,file]=positionals;
  if(command==='bid-reference'&&positionals.length===1){console.log(values.json?JSON.stringify({scope,fields:bidReference},null,2):bidReference.map(x=>x.field+': '+x.meaning).join('\n'));process.exit(0);}
  if(!['qbo','csv'].includes(command)||positionals.length!==2)throw new Error('Usage');
  if(command==='csv'&&values['amount-column']&&(values['debit-column']||values['credit-column']))throw new Error('Conflicting money modes');
  const inputStat=await stat(file);if(!inputStat.isFile()||inputStat.size>8*1024*1024)throw new Error('Input must be a bounded regular file');
  const bytes=await readFile(file);if(bytes.length>8*1024*1024)throw new Error('Input limit');
  // UTF-8 is deliberate. Do not silently reinterpret legacy bank encodings.
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const opts={};
  for(const [flag,key] of [['date-format','dateFormat'],['date-column','dateColumn'],['description-column','descriptionColumn'],['amount-column','amountColumn'],['debit-column','debitColumn'],['credit-column','creditColumn'],['decimal','decimal']])if(values[flag]!==undefined)opts[key]=values[flag];
  if(values.delimiter!==undefined)opts.delimiter=values.delimiter==='tab'?'\t':values.delimiter;
  const result=command==='qbo'?diagnoseOfx(text):diagnoseCsv(text,opts);
  if(values.json)console.log(JSON.stringify(result,null,2));
  else {
    console.log(result.passed?'No local blocking findings.':'Local diagnostic findings require review.');
    for(const finding of result.findings)console.log(finding.severity.toUpperCase()+' '+finding.code+' '+finding.message+(finding.record?' [record '+finding.record+']':'')+(finding.statement?' [statement '+finding.statement+(finding.transaction?', transaction '+finding.transaction:'')+']':''));
    if(result.truncated)console.log('Finding display capped at 200; total counts remain in JSON.');
    console.log(scope);
  }
  process.exitCode=result.counts.error||(values.strict&&result.counts.warning)?1:0;
}catch{
  console.error('Cannot run: check command, file access, UTF-8 encoding, 8 MiB limit and explicit column options. Input values are never echoed.\n'+help);
  process.exitCode=2;
}
