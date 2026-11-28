(() => {
  const OWNER='clive-ng', REPO='web', BRANCH='feature/full-site-online-cms';
  const $=id=>document.getElementById(id);
  const frame=$('pageFrame'), tokenField=$('token'), pageSelect=$('pageSelect');
  let token=sessionStorage.getItem('cliveng_cms_token')||'';
  let selected=null, dirty=false, previewMode=false, uploadedImages=[];
  tokenField.value=token;
  const say=(message)=>{const n=$('notice');n.textContent=message;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),3200)};
  const state=(message)=>$('saveState').textContent=message;
  const api=async(path,options={})=>{
    const response=await fetch('https://api.github.com/repos/'+OWNER+'/'+REPO+'/contents/'+path+'?ref='+BRANCH,{
      ...options,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(options.headers||{})}
    });
    const data=await response.json();
    if(!response.ok)throw new Error(data.message||'GitHub request failed');
    return data;
  };
  function enableEditor(on){['textEditor','imageEditor','fontSize','textColour','backgroundColour','spacing'].forEach(id=>$(id).disabled=!on);$('applyContent').disabled=!on;$('applyStyle').disabled=!on;}
  function clearSelection(){selected=null;$('selectionLabel').textContent='Nothing selected';$('textEditor').value='';$('imageEditor').value='';enableEditor(false);}
  function bindFrame(){
    try{
      const win=frame.contentWindow;
      const doc=frame.contentDocument;
      if(!win||!doc||!doc.documentElement)throw new Error('Page preview unavailable');
      win.addEventListener('pointerdown',event=>{
        if(previewMode)return;
        const origin=event.target && event.target.nodeType===win.Node.TEXT_NODE ? event.target.parentElement : event.target;
        const target=origin && origin.closest ? origin.closest('img, h1, h2, h3, h4, h5, p, a, li, blockquote, figcaption, span') : null;
        if(!target||target===doc.body||target===doc.documentElement||target.closest('script,style,nav,button,header,footer'))return;
        event.preventDefault();
        if(selected)selected.style.outline=selected.dataset.cmsOriginalOutline||'';
        selected=target;
        if(!selected.dataset.cmsOriginalOutline)selected.dataset.cmsOriginalOutline=selected.style.outline||'';
        selected.style.outline='2px solid #ff6b00';
        $('selectionLabel').textContent=target.tagName.toLowerCase()+(target.className&&typeof target.className==='string'?'.'+target.className.trim().split(/\\s+/).join('.'):'');
        $('textEditor').value=target.tagName==='IMG'?'':target.innerText;
        $('imageEditor').value=target.tagName==='IMG'?target.getAttribute('src')||'':'';
        $('fontSize').value=target.style.fontSize||'';
        $('textColour').value=target.style.color||'';
        $('backgroundColour').value=target.style.backgroundColor||'';
        $('spacing').value=target.style.marginBottom||'';
        enableEditor(true);
        $('textEditor').disabled=target.tagName==='IMG';
        $('imageEditor').disabled=target.tagName!=='IMG';
        $('editMode').textContent='Editing '+target.tagName.toLowerCase();
        state('Element selected');
      },true);
      state('Preview ready. Click text or an image to select it.');
    }catch(e){state('Preview could not be connected');say('The preview must be opened from clive.ng on the same domain as the CMS. '+e.message);}
  }
  function loadPage(){clearSelection();dirty=false;$('saveBtn').disabled=true;state('Loading preview');frame.src='/'+pageSelect.value+'?cms-preview='+Date.now();}
  frame.addEventListener('load',()=>{bindFrame();state(token?'Connected':'Preview loaded')});
  $('connectBtn').addEventListener('click',async()=>{
    token=tokenField.value.trim();if(!token){say('Enter a GitHub token first.');return}
    state('Checking GitHub access');
    try{const r=await fetch('https://api.github.com/repos/'+OWNER+'/'+REPO,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});if(!r.ok)throw new Error('Token cannot access clive-ng/web');sessionStorage.setItem('cliveng_cms_token',token);state('GitHub connected');$('saveBtn').disabled=!dirty;say('GitHub connection successful.');}
    catch(e){state('Not connected');say(e.message)}
  });
  $('applyContent').addEventListener('click',()=>{if(!selected)return;if(selected.tagName==='IMG'){selected.setAttribute('src',$('imageEditor').value.trim());selected.removeAttribute('srcset');selected.removeAttribute('sizes')}else selected.innerText=$('textEditor').value;markDirty();});
  $('applyStyle').addEventListener('click',()=>{if(!selected)return;[['fontSize','fontSize'],['textColour','color'],['backgroundColour','backgroundColor'],['spacing','marginBottom']].forEach(([id,prop])=>{const v=$(id).value.trim();if(v)selected.style[prop]=v;});markDirty();});
  function markDirty(){dirty=true;$('saveBtn').disabled=!token;state('Unsaved changes');}
  $('previewBtn').addEventListener('click',()=>{previewMode=!previewMode;$('previewBtn').textContent=previewMode?'Return to editing':'Preview';$('editMode').textContent=previewMode?'Preview mode':'Select an item to edit';clearSelection();});
  $('saveBtn').addEventListener('click',async()=>{
    if(!token){say('Connect to GitHub before saving.');return}
    if(!dirty){say('There are no changes to save.');return}
    try{
      state('Preparing GitHub save');
      const path=pageSelect.value;
      const current=await api(path);
      const html='<!DOCTYPE html>\n'+frame.contentDocument.documentElement.outerHTML;
      const encoded=btoa(unescape(encodeURIComponent(html)));
      await api(path,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Update '+path+' using visual CMS',content:encoded,sha:current.sha,branch:BRANCH})});
      dirty=false;$('saveBtn').disabled=true;state('Draft saved to branch');say('Saved to the development branch. The live website has not changed.');
    }catch(e){state('Save failed');say(e.message)}
  });
  $('uploadImages').addEventListener('click',async()=>{
    const files=Array.from($('imageFiles').files||[]);
    if(!token){say('Connect to GitHub before uploading.');return}
    if(!files.length){say('Choose one or more images first.');return}
    uploadedImages=[];$('uploadImages').disabled=true;
    try{
      for(const file of files){
        if(!file.type.startsWith('image/'))throw new Error(file.name+' is not an image.');
        if(file.size>5*1024*1024)throw new Error(file.name+' is over 5 MB. Please resize it first.');
        const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('Could not read '+file.name));reader.readAsDataURL(file)});
        const safeName=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'');
        const path='images/'+Date.now()+'-'+safeName;
        const response=await fetch('https://api.github.com/repos/'+OWNER+'/'+REPO+'/contents/'+path,{method:'PUT',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify({message:'Upload image '+safeName,content:base64,branch:BRANCH})});
        const data=await response.json();if(!response.ok)throw new Error(data.message||'Image upload failed');
        uploadedImages.push({src:path,name:file.name});
      }
      say(uploadedImages.length+' image(s) uploaded. You can now insert them into the page.');state('Images uploaded to development branch');
    }catch(e){say(e.message);state('Upload failed')}
    finally{$('uploadImages').disabled=false}
  });
  $('insertGrid').addEventListener('click',()=>{
    if(!uploadedImages.length){say('Upload some images first.');return}
    const doc=frame.contentDocument;if(!doc)return;
    const grid=doc.createElement('div');grid.className='cms-image-grid';
    const cols=Math.max(2,Math.min(4,Number($('gridColumns').value)||3));
    const gap=Math.max(0,Math.min(80,Number($('gridGap').value)||0));
    grid.style.display='grid';grid.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';grid.style.gap=gap+'px';grid.style.margin='24px 0';
    uploadedImages.forEach(item=>{const image=doc.createElement('img');image.src=item.src;image.alt=item.name;image.loading='lazy';image.style.width='100%';image.style.height='auto';image.style.display='block';grid.appendChild(image)});
    let anchor=selected;
    if(anchor&&anchor.tagName==='IMG')anchor=anchor.closest('a')||anchor;
    if(anchor&&anchor.parentElement)anchor.insertAdjacentElement('afterend',grid);
    else{const slide=doc.querySelector('.slide:not(#first-clone):not(#last-clone) .slide-content')||doc.querySelector('.slide:not(#first-clone):not(#last-clone)');if(!slide){say('Could not find a slide or insertion point.');return}slide.appendChild(grid)}
    selected=grid;grid.style.outline='2px solid #ff6b00';markDirty();say('Image grid inserted. Save draft to keep it.');
  });
  pageSelect.addEventListener('change',loadPage);
  loadPage();
})();