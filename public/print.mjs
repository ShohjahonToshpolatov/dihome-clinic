document.querySelector('#print-document')?.addEventListener('click',()=>window.print());
document.querySelector('#paper-size')?.addEventListener('change',event=>{const url=new URL(location.href);url.searchParams.set('paper',event.target.value);location.href=url.href;});

const thermal=document.querySelector('.receipt-document');
if(thermal){try{const saved=localStorage.getItem('dihome.receipt.paper');if(['58','80'].includes(saved)&&saved!==document.body.dataset.paper&&!sessionStorage.getItem('dihome.paper.once')){sessionStorage.setItem('dihome.paper.once','1');const url=new URL(location.href);url.searchParams.set('paper',saved);location.replace(url.href);}else sessionStorage.removeItem('dihome.paper.once');}catch{}}
document.querySelector('#paper-size')?.addEventListener('change',event=>{if(thermal)try{localStorage.setItem('dihome.receipt.paper',event.target.value);sessionStorage.setItem('dihome.paper.once','1');}catch{}});
