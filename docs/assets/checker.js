import example from './example.js';
const file=document.querySelector('#bank-file'),check=document.querySelector('#check-file'),demo=document.querySelector('#try-example'),clear=document.querySelector('#clear-file'),status=document.querySelector('#check-status'),result=document.querySelector('#result'),heading=document.querySelector('#result-heading'),summary=document.querySelector('#result-summary'),findings=document.querySelector('#findings');
let selected=null,worker=null,timer=null,runId=0;
function stop(){if(worker){worker.terminate();worker=null;}if(timer){clearTimeout(timer);timer=null;}}
function hide(){result.hidden=true;findings.replaceChildren();}
function say(message,error=false){status.textContent=message;status.dataset.error=String(error);}
function controls(busy=false){check.disabled=busy||!selected;demo.disabled=busy;clear.disabled=!selected&&!busy&&result.hidden;document.querySelector('#checker').setAttribute('aria-busy',String(busy));}
function reset(message){runId++;stop();selected=null;file.value='';hide();say(message);controls();}
function fail(message,id){if(id!==runId)return;stop();hide();say(message,true);controls();}
function display(report,id,isExample=false){
 if(id!==runId)return;stop();hide();
 heading.textContent=report.passed?'No blocking local findings':'Local findings need review';
 const c=report.counts,s=report.summary;
 summary.textContent=(isExample?'Fictional example · ':'')+(Number.isInteger(s.statements)?s.statements+' statement(s) · ':'')+(Number.isInteger(s.transactions)?s.transactions+' transaction(s) · ':'')+c.error+' blocking · '+c.warning+' warning(s) · '+c.info+' note(s)';
 for(const f of report.findings){
  const item=document.createElement('li');item.className='finding';item.dataset.severity=f.severity;
  const label=document.createElement('div');label.className='finding-label';
  const severity=document.createElement('strong');severity.textContent=f.severity;
  const code=document.createElement('code');code.textContent=f.code;label.append(severity,code);item.append(label);
  const text=document.createElement('p');text.textContent=f.message;item.append(text);
  if(f.statement||f.transaction){const where=document.createElement('small');where.textContent='Statement '+f.statement+(f.transaction?' · transaction '+f.transaction:'');item.append(where);}
  findings.append(item);
 }
 if(report.truncated){const text=document.createElement('p');text.textContent='Only the first 200 findings are shown; the counts include the remaining findings.';findings.append(text);}
 result.hidden=false;say(isExample?'Fictional example completed. Do not import demo identifiers into live books.':'Local check completed. File contents were not uploaded.');controls();heading.focus({preventScroll:true});heading.scrollIntoView({block:'nearest'});
}
async function run(useExample=false){
 const id=++runId;stop();hide();say(useExample?'Checking the clearly fictional example locally…':'Reading the selected file on this device…');controls(true);
 try {
  let text=example;
  if(!useExample){if(!selected)return fail('Choose a QBO or OFX file first.',id);if(selected.size>8*1024*1024)return fail('This checker accepts files up to 8 MiB. Keep your original and try a smaller export.',id);text=new TextDecoder('utf-8',{fatal:true}).decode(await selected.arrayBuffer());}
  if(id!==runId)return;
  say(useExample?'Checking a fictional parser example. Do not import it into live books.':'Checking file structure locally…');
  worker=new Worker(new URL('./checker-worker.js',import.meta.url),{type:'module'});
  worker.onmessage=event=>{if(event.data.id!==runId)return;if(!event.data.ok)return fail(event.data.error,id);display(event.data.result,id,useExample);};
  worker.onerror=()=>fail('The local checker could not start. Keep your file and try the offline CLI instead.',id);
  timer=setTimeout(()=>fail('Local checking timed out. Keep your original and try a smaller file or the offline CLI.',id),10000);
  worker.postMessage({id,text});
 }catch{fail('The file could not be read as UTF-8. Keep the original; obtain a correctly encoded export rather than relabeling its bytes.',id);}
}
file.addEventListener('change',()=>{runId++;stop();selected=file.files?.[0]||null;hide();say(selected?'File selected. Choose Check locally when ready.':'No file selected.');controls();});
check.addEventListener('click',()=>run(false));
demo.addEventListener('click',()=>{selected=null;file.value='';run(true);});
clear.addEventListener('click',()=>{reset('Selection and report cleared from this page.');file.focus();});
window.addEventListener('pagehide',()=>{runId++;stop();selected=null;});
for(const details of document.querySelectorAll('.mobile-nav'))details.addEventListener('keydown',event=>{if(event.key==='Escape'){details.open=false;details.querySelector('summary').focus();}});
controls();
