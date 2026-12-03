/* Session-level public landing attribution. No identifiers, query strings or private URLs. */
(function(){
 const known=['google.com','google.co.in','bing.com','chatgpt.com','chat.openai.com','copilot.microsoft.com','perplexity.ai'];
 try {
  let host='';try{host=new URL(document.referrer).hostname.replace(/^www\./,'');}catch{}
  const source=new URLSearchParams(location.search).get('utm_source');if(!known.includes(host)&&known.includes(source))host=source;
  const publicRoute=/^\/(?:$|products\/[a-z0-9-]+\/?$|guides\/(?:[a-z0-9-]+\/)?$|collections\/[a-z0-9-]+\/$|about\/$|lookbook\/$|(?:press-on-nails-india|nail-extensions|nail-art)\.html$)/;
  if(!publicRoute.test(location.pathname))return;
  const key='NBD_PUBLIC_LANDING';let value;
  try{value=JSON.parse(sessionStorage.getItem(key));}catch{}
  if(!value||!known.concat('direct_or_other').includes(value.source_host)||typeof value.landing_path!=='string'||value.landing_path.length>160||!publicRoute.test(value.landing_path)){
   value={source_host:known.includes(host)?host:'direct_or_other',landing_path:location.pathname};sessionStorage.setItem(key,JSON.stringify(value));
  }
  window.NBD_ATTRIBUTION={source_host:value.source_host,landing_path:value.landing_path};
 }catch{}
})();
