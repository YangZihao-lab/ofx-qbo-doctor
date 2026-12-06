for(const details of document.querySelectorAll('.mobile-nav'))details.addEventListener('keydown',event=>{if(event.key==='Escape'){details.open=false;details.querySelector('summary').focus();}});
