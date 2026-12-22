document.querySelector('#print-document')?.addEventListener('click',()=>window.print());
document.querySelector('#paper-size')?.addEventListener('change',event=>{const url=new URL(location.href);url.searchParams.set('paper',event.target.value);location.href=url.href;});
