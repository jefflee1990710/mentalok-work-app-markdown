/** @module workmarkdown/automation — only a unique live document may receive a request. */
function run({operation,input,state,runId}) {
  const now = Date.now();
  let views = (state?.views || []).filter(v=>v.until > now && v.token);
  // Renewing after a lapse starts a new lease, even for the same document.
  const previous = views.length === 1 ? views[0].token : null;
  let request = previous && state?.request?.token === previous && state.request.expires > now ? state.request : null;
  let response = previous && state?.response?.output?.token === previous && state.response.until > now ? state.response : null;
  const reply = output => ({output,state:{views,request,response}});
  const invalid = {status:'invalid'};
  const inactive = {status:'inactive'};
  const internal = operation === 'register' || operation === 'leave';
  if (internal) {
    const token = input?.token;
    if (typeof token !== 'string' || !token || token.length > 128) return reply(invalid);
    views = views.filter(v=>v.token !== token);
    if (operation === 'register') views.push({token,until:now+5000});
  }
  const token = views.length === 1 ? views[0].token : null;
  // Invalidate pending work immediately on ambiguity or document replacement.
  if (!token || request?.token !== token) request = null;
  if (!token || response?.output.token !== token) response = null;
  if (operation === 'leave') return reply({status:'ok'});
  if (operation === 'register') return reply(token === input.token ? {status:'owner',token,request,until:views[0].until} : inactive);
  if (operation === 'finish') {
    if (!token || !request || input?.id !== request.id || input.token !== token || !input.result?.status) return reply({status:'expired'});
    response = {id:request.id,until:now+30000,output:{...input.result,token}};
    request = null;
    return reply({status:'ok'});
  }
  if (!['read','search','outline','edit','section','insert_section','replace_section','items','cell','check','result'].includes(operation) || typeof input !== 'string' || input.length > 4096) return reply(invalid);
  if (!token) return reply(inactive);
  if (input === '') return reply({status:'active',token});
  let args;
  try { args = JSON.parse(input); } catch { return reply(invalid); }
  if (args?.token !== token) return reply(inactive);
  if (operation === 'result') {
    if (request && request.id === args.id) return reply({status:'pending',token,id:request.id});
    if (!response || response.id !== args.id) return reply({status:'expired'});
    const output = response.output;
    response = null;
    return reply(output);
  }
  // Give the host's 100 ms polling loop time to observe the previous response.
  if (request || (response && response.until-now > 29500)) return reply({status:'busy'});
  request = {token,operation,args,id:runId,expires:now+10000};
  return reply({status:'pending',awaitEditor:runId,id:runId,token});
}
