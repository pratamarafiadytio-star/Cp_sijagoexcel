import { useEffect, useState } from 'react';
import { Download, RefreshCw, Rocket } from 'lucide-react';
import { getStoredAdminToken } from '../../services/siteApi';

type Release = {version:string;build:number;revision:string;variants?:Record<string,{size_bytes:number;sha256:string}>;size_bytes:number;sha256:string;changelog:string[]};
const api = 'https://nadi.daysheet.id/api/admin/releases';

export default function NadiReleases({onExpired}:{onExpired:()=>void}){
 const [active,setActive]=useState<Release|null>(null);
 const [items,setItems]=useState<Release[]>([]);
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
 async function sync(file?:Release){
  if(busy)return;
  if(file&&!window.confirm('Rilis Nadi '+file.version+' (build '+file.build+') ke situs dan semua pengguna Android?'))return;
  setBusy(true);
  setMessage(file?'Memeriksa ulang APK di Cloudflare R2…':'Menarik rilis Cloudflare R2…');
  try{
   const res=await fetch(api,{method:file?'POST':'GET',headers:{Authorization:'Bearer '+getStoredAdminToken(),'Content-Type':'application/json'},body:file?JSON.stringify({build:file.build,sha256:file.sha256,revision:file.revision}):undefined,redirect:'error'});
   if(res.status===401){onExpired();return}
   const data=await res.json();
   if(!res.ok)throw Error(data.error||'Gagal memuat rilis.');
   setActive(data.active);
   if(!file)setItems(data.items.filter((entry:Release,i:number,all:Release[])=>i===all.findIndex(candidate=>candidate.version===entry.version)||entry.build===data.active?.build));
   setMessage(file?'Rilis aktif. Aplikasi akan menawarkan pembaruan saat terhubung.':data.items.length?'Katalog Cloudflare R2 sudah diperbarui.':'Belum ada APK yang sesuai. Unggah kandidat melalui skrip rilis Nadi.');
  }catch(err){setMessage(err instanceof Error?err.message:'Periksa koneksi dan coba lagi.')}
  finally{setBusy(false)}
 }
 useEffect(()=>{void sync()},[]);
 return <section className="space-y-5">
  <div className="rounded-3xl bg-slate-900 p-6 text-white">
   <p className="text-xs font-bold uppercase tracking-widest text-rose-200">Nadi · Android</p>
   <h2 className="mt-2 text-2xl font-bold">{active?'Aktif v'+active.version+' · build '+active.build:'Belum ada rilis aktif'}</h2>
   <a className="mt-3 inline-block text-sm text-rose-200 underline" href="https://nadi.daysheet.id/" target="_blank" rel="noreferrer">Buka situs unduhan</a>
  </div>
  <div className="flex flex-wrap items-center justify-between gap-3">
   <h3 className="text-lg font-bold">Kandidat rilis</h3>
   <button disabled={busy} onClick={()=>sync()} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><RefreshCw size={16}/>Tarik dari Cloudflare R2</button>
  </div>
  <p role="status" className="text-sm text-slate-600">{message}</p>
  {items.map(file=><article key={file.sha256} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-slate-800">
   <h4 className="font-bold">Nadi {file.version} · build {file.build} · Universal {(file.size_bytes/1048576).toFixed(1)} MiB</h4>
   <div className="flex flex-wrap gap-2">{Object.entries(file.variants||{}).map(([abi,v])=><button type="button" title="Unduh APK untuk uji" disabled={busy} onClick={()=>download(file,abi)} className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs hover:bg-rose-100" key={abi}><Download size={14}/>{abi} · {(v.size_bytes/1048576).toFixed(1)} MiB</button>)}</div>
   <ul className="list-disc pl-5 text-sm">{file.changelog.map((s,i)=><li key={i}>{s}</li>)}</ul>
   <p className="break-all font-mono text-xs text-slate-500">SHA-256 {file.sha256}</p>
   <div className="flex flex-wrap gap-3 text-sm font-bold">
    <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl border px-4 py-3" onClick={()=>download(file)}><Download size={16}/>Unduh universal untuk uji</button>
    <button className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-4 py-3 text-white disabled:opacity-50" disabled={busy||file.build<=(active?.build||0)} onClick={()=>sync(file)}><Rocket size={16}/>{active?.build===file.build?'Aktif':'Rilis ke pengguna'}</button>
   </div>
  </article>)}
 </section>;
}
