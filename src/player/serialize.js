function json(data) {
  return JSON.stringify(data).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
}

export function fillPlayer(template,project,worker) {
  return template.replace('/*DATA*/',()=>json({project,worker}));
}
