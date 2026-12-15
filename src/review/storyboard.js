import { makeStoryboard } from '../direction/storyboard.js';
import { jump, withPreview } from './transport.js';

const el=id=>document.getElementById(id);

export function attachStoryboard() {
  const dialog=el('boardDialog');
  const list=el('boardRows');
  el('closeBoard').onclick=()=>dialog.close();
  dialog.onclose=()=>list.replaceChildren();
  el('openBoard').onclick=()=>{
    withPreview((studio,source)=>{
      const { film, profile }=studio;
      const rows=makeStoryboard(film,profile);
      const tall=profile.height>profile.width;
      dialog.classList.toggle('tall',tall);
      el('boardMeta').textContent=profile.duration+'초 · '+rows.length+'컷 · '+profile.fps+' fps';
      el('boardNote').textContent=studio.issues.map(i=>i.reason).join(' ') || '장면을 누르면 해당 프레임으로 이동합니다.';
      studio.resize(480,480);
      list.replaceChildren();
      for (const [i,row] of rows.entries()) {
        const section=document.createElement('section');
        const info=document.createElement('div');
        const title=document.createElement('strong');
        title.textContent=String(i+1).padStart(2,'0')+'   '+row.label;
        const note=document.createElement('span');
        note.textContent=row.target+' · '+row.moveLabel+' · '+row.actionLabel;
        info.append(title,note);
        section.append(info);
        for (const [index,frame] of row.frames.entries()) {
          studio.drawFrame(frame);
          const canvas=document.createElement('canvas');
          canvas.width=source.width;
          canvas.height=source.height;
          canvas.getContext('2d').drawImage(source,0,0);
          const button=document.createElement('button');
          const caption=['시작','중간','끝'][index]+'  #'+frame;
          button.append(canvas,caption);
          button.setAttribute('aria-label',row.label+' '+caption);
          button.onclick=()=>{ dialog.close(); jump(frame); };
          section.append(button);
        }
        list.append(section);
      }
    });
    dialog.showModal();
    dialog.scrollTop=0;
  };
}
