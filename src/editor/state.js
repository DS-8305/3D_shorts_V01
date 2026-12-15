import { parseProject } from '../project/schema.js';
import { createHistory } from './history.js';

export function createEditorState(initial) {
  const history=createHistory(initial);
  return {
    get current(){return history.current;},
    get canUndo(){return history.canUndo;},
    get canRedo(){return history.canRedo;},
    undo:history.undo,redo:history.redo,finish:history.finish,
    apply(next,group) {
      const value=parseProject(next);
      if (Array.isArray(value)) return value;
      history.push(value,group);
      return [];
    },
  };
}
