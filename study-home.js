(()=>{
  const tabs=[...document.querySelectorAll('[role="tab"]')];
  function showChapter(chapter){
    const current=tabs.some(tab=>tab.dataset.chapter===chapter)?chapter:'home';
    for(const tab of tabs){
      const selected=tab.dataset.chapter===current;
      tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
      const panel=document.getElementById(tab.getAttribute('aria-controls'));
      const opening=selected && panel.hidden;
      panel.hidden=!selected;
      const frame=panel.querySelector('iframe');
      if(selected && frame){
        if(!frame.getAttribute('src')) frame.src=frame.dataset.src;
        else if(opening) frame.contentWindow?.dispatchEvent(new Event('study-note-open'));
      }
    }
    const selected=current==='home'?tabs[1].dataset.chapter:current;
    document.getElementById('open-quiz').href='/quiz.html?chapter='+selected;
    document.getElementById('open-multi').href='/multi.html?chapter='+selected;
    const card=document.querySelector('.chapter-card .primary[href="#'+selected+'"]').closest('.chapter-card');
    document.getElementById('open-textbook').href=card.querySelector('a[href^="/textbook.html"]').href;
  }
  let transition=0;
  async function activate(tab,updateHash=true){
    const ticket=++transition,frame=document.querySelector('.chapter-panel:not([hidden]) iframe');
    if(frame?.contentWindow?.noteInputSafety)await frame.contentWindow.noteInputSafety.settle();
    if(ticket!==transition)return;
    showChapter(tab.dataset.chapter);
    if(updateHash)history.replaceState(null,'',tab.dataset.chapter==='home'?location.pathname+location.search:'#'+tab.dataset.chapter);
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>activate(tab));
    tab.addEventListener('keydown',event=>{
      let next;
      if(event.key==='ArrowRight')next=tabs[(index+1)%tabs.length];
      else if(event.key==='ArrowLeft')next=tabs[(index+tabs.length-1)%tabs.length];
      else if(event.key==='Home')next=tabs[0];
      else if(event.key==='End')next=tabs[tabs.length-1];
      if(!next)return;event.preventDefault();activate(next);next.focus();
    });
  });
  window.addEventListener('hashchange',()=>activate(tabs.find(tab=>tab.dataset.chapter===location.hash.slice(1))||tabs[0],false));
  document.querySelectorAll('a[href^="/quiz.html"],a[href^="/multi.html"]').forEach(link=>link.addEventListener('click',async event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const controller=document.querySelector('.chapter-panel:not([hidden]) iframe')?.contentWindow?.noteInputSafety;
    if(!controller)return;
    event.preventDefault();await controller.settle();location.assign(link.href);
  }));
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.key.toLowerCase()!=='c'||event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.keyCode===229||event.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
    const controller=document.querySelector('.chapter-panel:not([hidden]) iframe')?.contentWindow?.noteInputSafety;
    if(controller){event.preventDefault();controller.reveal();}
  });
  showChapter(location.hash.slice(1));
})();
