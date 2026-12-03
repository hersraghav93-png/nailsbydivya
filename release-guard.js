/* Production-config review previews must never operate against live commerce. */
(function(){
 if(window.NBD_RELEASE?.production&&!['nailsbydivya.store','www.nailsbydivya.store'].includes(location.hostname)){
  window.NBD_RELEASE_PREVIEW=true;
  const original=window.fetch.bind(window),live='nails-ai-backend.onrender.com';
  window.fetch=function(input,options){const url=new URL(typeof input==='string'?input:input.url,document.baseURI);if(url.hostname===live)return Promise.reject(Error('Live commerce is disabled on the release preview'));return original(input,options);};
  if(navigator.sendBeacon){const beacon=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=(url,data)=>new URL(url,document.baseURI).hostname===live?false:beacon(url,data);}
  document.addEventListener('DOMContentLoaded',()=>{const button=document.getElementById('product-check-price');if(button){button.disabled=true;button.textContent='Shopping disabled in release preview';}});
 }
})();
