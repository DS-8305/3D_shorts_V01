import { coating } from '../packaging/material.js';

export const finishes={
  matte:{polish:.008,trim:'#dfcfe0'},
  gloss:{polish:.54,trim:'#fbebfa'},
  metal:{polish:.23,trim:'#ba8857'},
};

export function jarMaterials(context,options,side,top,shoulder) {
  const {polish,trim}=finishes[options.finish];
  const paint=coating(context,options.color,polish);
  const label=coating(context,options.color,polish,side,shoulder);
  const lid=coating(context,options.color,polish,top);
  lid.defines.PLANAR=1;
  if (options.finish==='matte') {
    for (const m of [paint,label,lid]) m.defines.SATIN=1;
  }
  const cream=coating(context,'#fff0d4',.13);
  cream.defines.CREAM=1;
  return {paint,label,lid,cream,band:coating(context,trim,options.finish==='metal' ? .98 : polish)};
}
