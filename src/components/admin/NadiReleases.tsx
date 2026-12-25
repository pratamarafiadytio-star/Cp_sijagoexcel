import { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, Rocket } from 'lucide-react';
import { getStoredAdminToken } from '../../services/siteApi';

type Release = {version:string;build:number;revision:string;variants?:Record<string,{size_bytes:number;sha256:string}>;size_bytes:number;sha256:string;changelog:string[]};
const api = 'https://nadi.daysheet.id/api/admin/releases';

type Catalog = {active:Release|null;items:Release[];latestBuild:number|null};

function publishable(catalog:Catalog|null) {
 if(!catalog || !catalog.latestBuild || catalog.latestBuild <= (catalog.active?.build ?? 0))return null;
 return catalog.items.find(file=>file.build===catalog.latestBuild) ?? null;
}

function label(file:Release){
 return 'v'+file.version+' · build '+file.build;
}

export default function NadiReleases({onExpired}:{onExpired:()=>void}){
 const [catalog,setCatalog]=useState<Catalog|null>(null);
 const active=catalog?.active;
 const latest=publishable(catalog);
 const archive=catalog?.items.filter(file=>file.build!==latest?.build) ?? [];
 const syncing=useRef(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 async function download(file:Release,abi=""){
  const target=abi?file.variants?.[abi]:file;
  if(!target)return;
  if(busy)return;
  setBusy(true);
  setMessage('Menyiapkan APK '+(abi||'universal')+'…');
  try {
   const res=await fetch(api+'/'+file.build+'?revision='+encodeURIComponent(file.revision)+'&abi='+encodeURIComponent(abi),{headers:{Authorization:'Bearer '+getStoredAdminToken()},redirect:'error'});
   if(res.status===401){onExpired();return}
   if(!res.ok)throw Error('Gagal mengunduh kandidat. Tarik ulang dari Cloudflare R2.');
   const data=await res.blob();
   const hash=await crypto.subtle.digest('SHA-256',await data.arrayBuffer());
   if(data.size!==target.size_bytes||Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')!==target.sha256)throw Error('Verifikasi APK gagal.');
   const link=document.createElement('a');
   link.href=URL.createObjectURL(data);
   link.download='Nadi-'+file.version+'-vc'+file.build+(abi?'-'+abi:'')+'.apk';
   link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
   setMessage('APK terverifikasi. Cek folder Unduhan.');
  }catch(err){setMessage(err instanceof Error?err.message:'Unduhan gagal.')}
  finally{setBusy(false)}
 }
 async function loadCatalog():Promise<Catalog>{
  const res=await fetch(api,{headers:{Authorization:'Bearer '+getStoredAdminToken()},cache:'no-store',redirect:'error'});
  if(res.status===401){onExpired();throw Error('Masuk kembali untuk melanjutkan.')}
  const data=await res.json();
  if(!res.ok)throw Error(data.error||'Gagal memuat rilis.');
  setCatalog(data);
  return data;
 }
 async function sync(publish=false){
  if(busy||syncing.current)return;
  syncing.current=true;
  setBusy(true);
  setMessage(publish?'Memeriksa kandidat terbaru…':'Menarik rilis Cloudflare R2…');
  try{
   const fresh=await loadCatalog();
   const target=publishable(fresh);
   if(!publish){
    setMessage(target?'Hanya kandidat terbaru yang bisa dirilis.':!fresh.items.length?'Belum ada kandidat yang tersedia.':!fresh.latestBuild?'Kandidat terbaru tidak valid. Periksa unggahan R2.':'Tidak ada pembaruan yang perlu dirilis.');
    return;
   }
   // Never silently switch the version the admin clicked.
   if(!target||target.build!==latest?.build||target.revision!==latest.revision||target.sha256!==latest.sha256){
    setMessage('Katalog berubah. Periksa versi dan nomor build terbaru sebelum merilis.');
    return;
   }
   const previous=fresh.active?'Versi aktif '+label(fresh.active)+'\n':'';
   if(!window.confirm(previous+'Rilis Nadi '+label(target)+' ke situs dan semua pengguna Android?')){
    setMessage('Rilis dibatalkan.');
    return;
   }
   setMessage('Memeriksa ulang APK di Cloudflare R2…');
   const {build,sha256,revision}=target;
   const res=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+getStoredAdminToken(),'Content-Type':'application/json'},body:JSON.stringify({build,sha256,revision}),redirect:'error'});
   if(res.status===401){onExpired();return}
   const data=await res.json();
   if(res.status===409){
    await loadCatalog();
    setMessage((data.error||'Kandidat berubah.')+' Katalog sudah dimuat ulang.');
    return;
   }
   if(!res.ok)throw Error(data.error||'Gagal merilis kandidat.');
   setCatalog({...fresh,active:data.active});
   setMessage('Nadi '+label(data.active)+' sudah aktif.');
  }catch(err){
   setCatalog(null);
   setMessage(err instanceof Error?err.message:'Periksa koneksi dan coba lagi.');
  }finally{
   syncing.current=false;
   setBusy(false);
  }
 }
 useEffect(()=>{void sync()},[]);

 function card(file:Release){
  const canPublish=file.build===latest?.build;
  return <article key={file.build} className={'space-y-4 rounded-2xl border bg-white p-5 text-slate-800 '+(canPublish?'border-rose-300':'border-slate-200')}>
   <div className="flex flex-wrap items-center gap-2">
    <h4 className="font-bold">Nadi {label(file)}</h4>
    <span className={'rounded-full px-3 py-1 text-xs font-semibold '+(canPublish?'bg-rose-100 text-rose-800':'bg-slate-100 text-slate-700')}>
     {canPublish?'Terbaru':active?.build===file.build?'Aktif':'Arsip'}
    </span>
   </div>
   <ul className="list-disc pl-5 text-sm">{file.changelog.map((s,i)=><li key={i}>{s}</li>)}</ul>
   <div className="flex flex-wrap gap-2">
    {Object.entries(file.variants||{}).map(([abi,v])=><button type="button" title="Unduh APK untuk uji" disabled={busy} onClick={()=>download(file,abi)} className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs hover:bg-rose-100" key={abi}><Download size={14}/>{abi} · {(v.size_bytes/1048576).toFixed(1)} MiB</button>)}
   </div>
   <p className="break-all font-mono text-xs text-slate-500">SHA-256 {file.sha256}</p>
   <div className="flex flex-wrap gap-3 text-sm font-bold">
    <button type="button" disabled={busy} className="inline-flex items-center gap-2 rounded-xl border px-4 py-3" onClick={()=>download(file)}><Download size={16}/>Unduh universal untuk uji · {(file.size_bytes/1048576).toFixed(1)} MiB</button>
    {canPublish&&<button type="button" className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-4 py-3 text-white disabled:opacity-50" disabled={busy} onClick={()=>sync(true)}><Rocket size={16}/>Rilis {label(file)}</button>}
   </div>
  </article>;
 }

 return <section className="space-y-5">
  <div className="rounded-3xl bg-slate-900 p-6 text-white">
   <p className="text-xs font-bold uppercase tracking-widest text-rose-200">Nadi · Android</p>
   <h2 className="mt-2 text-2xl font-bold">{active?'Aktif '+label(active):catalog?'Belum ada rilis aktif':busy?'Memuat rilis…':'Status rilis belum tersedia'}</h2>
   <a className="mt-3 inline-block text-sm text-rose-200 underline" href="https://nadi.daysheet.id/" target="_blank" rel="noreferrer">Buka situs unduhan</a>
  </div>
  <div className="flex flex-wrap items-center justify-between gap-3">
   <h3 className="text-lg font-bold">Kandidat terbaru</h3>
   <button type="button" disabled={busy} onClick={()=>sync()} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><RefreshCw size={16}/>Tarik dari Cloudflare R2</button>
  </div>
  <p role="status" className="text-sm text-slate-600">{message}</p>
  {latest&&card(latest)}
  {archive.length>0&&<details>
   <summary className="cursor-pointer text-sm font-bold text-slate-700">Unduhan lain ({archive.length}) · hanya untuk uji</summary>
   <div className="mt-3 space-y-4">{archive.map(card)}</div>
  </details>}
 </section>;
}
