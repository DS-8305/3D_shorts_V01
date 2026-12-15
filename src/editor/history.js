// A gesture keeps only its initial checkpoint. Each snapshot is detached
// from the mutable form, including nested camera keys and audio settings.
export function createHistory(initial,limit=100) {
  const past=[],future=[];
  let current=structuredClone(initial),group;
  function finish(){ group=undefined; }
  function push(next,tag) {
    if (JSON.stringify(next)===JSON.stringify(current)) return;
    if (!tag || tag!==group) {
      past.push(current);
      if (past.length>limit) past.shift();
    }
    group=tag;
    future.length=0;
    current=structuredClone(next);
  }
  function move(from,to) {
    finish();
    if (!from.length) return;
    to.push(current);
    current=from.pop();
  }
  return {
    get current(){return structuredClone(current);},
    get canUndo(){return past.length>0;},
    get canRedo(){return future.length>0;},
    push,finish,undo:()=>move(past,future),redo:()=>move(future,past),
  };
}
