/* Offline OSM street layer for Leaflet 1.9.x. All city map data are local script chunks.
 * Data © OpenStreetMap contributors (ODbL 1.0); Iran PBF extract by Geofabrik 2026-12-29.
 * Script expects assets/citymaps/manifest.js to be loaded first.
 * installCityLayers(map) -> {refresh, setEnabled, getStatus, destroy}.
 */
(function(){'use strict';
 const DEG=Math.PI/180, MIN_ZOOM=10.5, DATA_SCALE=100000;
 window.installCityLayers=function installCityLayers(map){
  const manifest=window.ATLAS_CITYMAPS;
  if(!manifest||!Array.isArray(manifest.cities)||!manifest.cities.length)throw Error('Missing local city-map manifest');
  const pane=map.createPane('atlas-citymaps');pane.style.zIndex='410';pane.style.pointerEvents='none';pane.setAttribute('aria-hidden','true');
  const canvas=document.createElement('canvas');canvas.style.position='absolute';canvas.style.pointerEvents='none';canvas.style.display='none';canvas.setAttribute('aria-hidden','true');canvas.className='atlas-city-canvas leaflet-zoom-animated';pane.appendChild(canvas);
  const c=canvas.getContext('2d',{alpha:true});
  const cached=new Map(),loading=new Map(),failed=new Set();let enabled=true,active=[],renderPending=0,zooming=false;let seq=0,changed=false;
  const supported=typeof DecompressionStream==='function'&&typeof Response==='function'&&typeof Blob==='function';
  const fallback=document.createElement('div');fallback.setAttribute('role','status');fallback.dir='rtl';Object.assign(fallback.style,{position:'absolute',display:'none',top:'50px',left:'50%',transform:'translateX(-50%)',background:'rgba(255,255,255,.95)',color:'#385a54',border:'1px solid #c8d6cf',borderRadius:'8px',padding:'8px 14px',font:'12px Atlas, Tahoma,sans-serif',whiteSpace:'normal',width:'min(85%,420px)',boxShadow:'0 2px 6px #0001',textAlign:'center'});pane.appendChild(fallback);
  const byId=new Map(manifest.cities.map(x=>[x.id,x]));
  const detailById=new Map(manifest.cities.filter(x=>x.detail).map(x=>[x.detail.id,{...x.detail,city:x.city}]))
  async function unpack(raw){if(typeof raw!=='string')return raw;if(!supported)throw Error('Compressed offline maps unsupported in this browser');const binary=atob(raw);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}
  function merc(lat,lng){const sin=Math.sin(lat*DEG);return [(lng+180)/360*256,(.5-Math.log((1+sin)/(1-sin))/(4*Math.PI))*256]}
  function ring(a){if(!Array.isArray(a)||a.length<4||a.length%2)return null;let lat=a[0],lng=a[1],out=new Float64Array(a.length),x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;for(let i=0;i<a.length;i+=2){if(i){lat+=a[i];lng+=a[i+1]}const [x,y]=merc(lat/DATA_SCALE,lng/DATA_SCALE);out[i]=x;out[i+1]=y;x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y)}return {points:out,bounds:[x1,y1,x2,y2]}}
  function decode(raw){const layers=Array.from({length:9},()=>[]);for(const r of (raw.roads||[])){const k=r[0];if(!Number.isInteger(k)||k<0||k>8)continue;const geometry=ring(r[3]);if(!geometry)continue;const holes=(r[4]||[]).map(ring).filter(Boolean);let fp=[r[1],r[3].length,r[3][0],r[3][1],r[3][r[3].length-2],r[3][r[3].length-1]].join('|');layers[k].push({id:r[1],name:String(r[2]||''),fp,points:geometry.points,bounds:geometry.bounds,holes})}return {layers,labels:(raw.labels||[]).map(x=>{const [wX,wY]=merc(x[2]/DATA_SCALE,x[3]/DATA_SCALE);return {kind:x[0],name:String(x[1]||''),x:wX,y:wY}})}}
  function load(e){if(cached.has(e.id))return Promise.resolve(cached.get(e.id));if(failed.has(e.id))return Promise.resolve(null);if(loading.has(e.id))return loading.get(e.id);const script=document.createElement('script');script.async=true;script.src=e.file;let p=new Promise(resolve=>{script.onload=async()=>{try{const packed=window.ATLAS_CITYDATA&&window.ATLAS_CITYDATA[e.id];const raw=packed?await unpack(packed):null;if(!raw||raw.id!==e.id)throw Error('Missing city payload '+e.id);const data=decode(raw);cached.set(e.id,data);if(window.ATLAS_CITYDATA)delete window.ATLAS_CITYDATA[e.id];resolve(data)}catch(error){failed.add(e.id);console.warn(error);resolve(null)}finally{loading.delete(e.id);script.remove()}};script.onerror=()=>{failed.add(e.id);loading.delete(e.id);script.remove();console.warn('Offline city-map chunk unavailable:',e.id);resolve(null)};document.head.appendChild(script)});loading.set(e.id,p);return p}
  function status(){return {enabled,zoom:map.getZoom(),supported,active:active.map(id=>({id,city:(byId.get(id)||detailById.get(id))?.city,loaded:cached.has(id),loading:loading.has(id),failed:failed.has(id)})),dataDate:manifest.data_date,offline:true,minZoom:MIN_ZOOM}}
  function notify(){const s=status();const pos=map.containerPointToLayerPoint([map.getSize().x/2,50]);fallback.style.left=pos.x+'px';fallback.style.top=pos.y+'px';fallback.style.display=enabled&&map.getZoom()>=MIN_ZOOM&&(!supported||s.active.some(x=>x.failed))?'block':'none';if(!supported)fallback.textContent='مرورگر شما نقشه‌های آفلاین فشرده را پشتیبانی نمی‌کند. نقشه استان و نشانگر شرکت‌ها همچنان فعال است.';else if(s.active.some(x=>x.failed))fallback.textContent='بخشی از نقشه شهری در دسترس نیست؛ فایل‌های آفلاین را بررسی کنید.';const signature=JSON.stringify(s.active.map(x=>[x.id,x.loaded,x.failed,x.loading]))+'|'+s.enabled+'|'+s.zoom;if(changed!==signature){changed=signature;map.fire('atlas-citymap-status',s)}}
  function refresh(){const generation=++seq;if(!enabled||map.getZoom()<MIN_ZOOM){active=[];canvas.style.display='none';notify();return}const view=map.getBounds(),center=map.getCenter(),z=map.getZoom();
   if(!supported&&manifest.encoding==='gzip-base64-js'){active=[];notify();return}const hits=manifest.cities.filter(e=>L.latLngBounds(e.bounds).intersects(view));hits.sort((a,b)=>map.distance(center,a.center)-map.distance(center,b.center));active=hits.slice(0,z<11.5?4:10).flatMap(e=>e.detail&&z>=e.detail.min_zoom?[e.id,e.detail.id]:[e.id]);notify();scheduleRender();
   // Load nearest first (the remaining chunks queue as idle promises); avoid a burst on a low-end phone.
   (async()=>{for(const id of active.slice()){if(generation!==seq)break;const e=byId.get(id)||detailById.get(id);if(e&&!cached.has(id)){await load(e);if(generation===seq){notify();scheduleRender()}}}
    if(generation===seq){const keep=new Set(active);const spare=[...cached.keys()].filter(x=>!keep.has(x));while(cached.size>Math.max(7,active.length+2)&&spare.length)cached.delete(spare.shift());notify();scheduleRender()}
   })();
  }
  function scheduleRender(){if(renderPending)return;renderPending=requestAnimationFrame(()=>{renderPending=0;render()})}
  function render(){if(!enabled||zooming||map.getZoom()<MIN_ZOOM||!active.length){canvas.style.display='none';return}const data=active.map(id=>cached.get(id)).filter(Boolean);if(!data.length){canvas.style.display='none';return}
   const z=map.getZoom(),size=map.getSize(),p0=map.containerPointToLayerPoint([0,0]);if(size.x<20||size.y<20){canvas.style.display='none';return}
   L.DomUtil.setPosition(canvas,p0);fallback.style.top=(p0.y+50)+'px';fallback.style.left=(p0.x+size.x/2)+'px';const dpr=Math.min(window.devicePixelRatio||1,2),W=size.x,H=size.y;const pixelW=Math.ceil(W*dpr),pixelH=Math.ceil(H*dpr);
   if(canvas.width!==pixelW||canvas.height!==pixelH){canvas.width=pixelW;canvas.height=pixelH;canvas.style.width=W+'px';canvas.style.height=H+'px'}canvas.style.display='block';c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
   const scale=Math.pow(2,z),pix=map.getPixelBounds().min,margin=30,lowX=(pix.x-margin)/scale,lowY=(pix.y-margin)/scale,highX=(pix.x+W+margin)/scale,highY=(pix.y+H+margin)/scale;
   const inView=b=>b[0]<=highX&&b[2]>=lowX&&b[1]<=highY&&b[3]>=lowY;const px=x=>x*scale-pix.x,py=y=>y*scale-pix.y;
   function trace(points,close){if(!points||points.length<4)return;c.moveTo(px(points[0]),py(points[1]));for(let i=2;i<points.length;i+=2)c.lineTo(px(points[i]),py(points[i+1]));if(close)c.closePath()}
   function visible(k){let seen=new Set(),aa=[];for(const d of data)for(const f of d.layers[k])if(inView(f.bounds)&&!seen.has(f.fp)){seen.add(f.fp);aa.push(f)}return aa}
   // Landuse below all streets. Fill actual OSM polygons, do not draw fictitious land blocks.
   const fills=[[8,'#eae6d9aa'],[7,'#c8dcba'],[6,'#a5ced2']];for(const [k,color] of fills){if(z<11.25&&k===8)continue;c.fillStyle=color;for(const f of visible(k)){c.beginPath();trace(f.points,true);for(const h of f.holes)trace(h.points,true);c.fill('evenodd')}}
   c.lineCap='round';c.lineJoin='round';function stroke(fs,color,width,dash=[]){if(!fs.length)return;c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();for(const f of fs)trace(f.points,false);c.stroke();c.setLineDash([])}
   const factor=Math.max(.55,Math.min(1.6,(z-10)*.24));stroke(visible(4),'#79b8cb',1.25*factor);if(z>=11.4)stroke(visible(5),'#788c88',.8*factor,[4,3]);if(z>=13.75)stroke(visible(3),'#aaa99a',Math.max(.5,.8*factor),[3,3]);
   // Road casings + cores improve readability at higher zoom. White-ish local streets over warm city land use.
   const types=[{id:2,min:11.5,outer:'#c9c4b8',inner:'#fbf9f1',w:Math.max(.75,2.1*factor)},{id:1,min:MIN_ZOOM,outer:'#d0b38b',inner:'#f9e3b8',w:Math.max(1.3,3.0*factor)},{id:0,min:MIN_ZOOM,outer:'#ba8f56',inner:'#efc88a',w:Math.max(1.7,3.8*factor)}];const named=[];
   for(const t of types){if(z<t.min)continue;const fs=visible(t.id);if(z>=12.4||t.id!==2)stroke(fs,t.outer,t.w+Math.max(.45,.7*factor));stroke(fs,t.inner,t.w);if(z>=13.25&&(t.id<2||z>=15.25))named.push(...fs.filter(f=>f.name))}
   const used=new Set();const grid=(x,y)=>Math.floor(x/85)+','+Math.floor(y/25);function label(name,x,y,strong=false){if(!name||x<35||x>W-35||y<18||y>H-18)return;const q=grid(x,y);if(used.has(q))return;used.add(q);c.font=(strong?'bold ':'')+(strong?13:11)+'px Atlas, Tahoma, sans-serif';c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.lineWidth=3.0;c.strokeStyle='rgba(255,255,255,.92)';c.strokeText(name,x,y,145);c.fillStyle=strong?'#305b55':'#5f6157';c.fillText(name,x,y,145)}
   // District and settlement labels are given priority over repeated street labels.
   for(const d of data)for(const l of d.labels){if(z<12.5&&['suburb','neighbourhood','quarter','hamlet'].includes(l.kind))continue;if(z<14.5&&['neighbourhood','quarter'].includes(l.kind))continue;label(l.name,px(l.x),py(l.y),['city','town','suburb'].includes(l.kind))}
   // Representative visible segments only, never geometric labels outside the current viewport.
   for(const f of named){const p=f.points;let best=null,bestDist=0;for(let i=2;i<p.length;i+=2){let x1=px(p[i-2]),y1=py(p[i-1]),x2=px(p[i]),y2=py(p[i+1]),mx=(x1+x2)/2,my=(y1+y2)/2;if(mx<30||mx>W-30||my<18||my>H-18)continue;let d=(x2-x1)**2+(y2-y1)**2;if(d>bestDist){bestDist=d;best=[mx,my]}}if(best&&bestDist>=120)label(f.name,best[0],best[1]);}
  }
  function zoomStart(){zooming=true;canvas.style.display='none'}function zoomEnd(){zooming=false;refresh()}function moveEnd(){refresh()}function onMove(){scheduleRender()}function resized(){scheduleRender()}
  map.on('zoomstart',zoomStart).on('zoomend',zoomEnd).on('moveend',moveEnd).on('move',onMove).on('resize',resized);
  if(document.fonts?.ready)document.fonts.ready.then(scheduleRender).catch(()=>{});
  refresh();return {refresh,setEnabled(v){enabled=Boolean(v);refresh()},getStatus:status,destroy(){seq++;enabled=false;map.off('zoomstart',zoomStart).off('zoomend',zoomEnd).off('moveend',moveEnd).off('move',onMove).off('resize',resized);canvas.remove();fallback.remove();if(renderPending)cancelAnimationFrame(renderPending);cached.clear()}};
 };
})();
