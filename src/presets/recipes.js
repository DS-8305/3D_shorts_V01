// Only timing, aspect and art direction are changed. Overrides stay recoverable.
export const recipes = [
  { id:'reveal', name:'세로 공개', duration:5, aspect:'9:16', style:'minimal', background:'gradient' },
  { id:'intro', name:'제품 소개', duration:15, aspect:'16:9', style:'luxury', background:'black' },
  { id:'demo', name:'상세 시연', duration:30, aspect:'16:9', style:'future', background:'gradient' },
];

export function applyRecipe(project, recipeId) {
  const recipe=recipes.find(r=>r.id===recipeId);
  if (!recipe) throw new RangeError('등록되지 않은 광고 레시피입니다.');
  const next=structuredClone(project);
  const { duration,aspect,style,background }=recipe;
  Object.assign(next.direction,{duration,style,background});
  next.output.aspect=aspect;
  return next;
}
