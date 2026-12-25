import { useEffect, useState } from 'react';
import { Download, RefreshCw, Rocket } from 'lucide-react';
import { getStoredAdminToken } from '../../services/siteApi';

type Release = {version:string;build:number;url:string;size_bytes:number;sha256:string;changelog:string[]};
const api = 'https://nadi-web-apk.ravenzacreative.workers.dev/api/admin/releases';

export default function NadiReleases({onExpired}:{onExpired:()=>void}){
 const [active,setActive]=useState<Release|null>(null);
 const [items,setItems]=useState<Release[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 async function sync(file?:Release){
  if(busy)return;
  if(file&&!window.confirm('Rilis Nadi '+file.version+' (build '+file.build+') ke situs dan semua pengguna Android?'))return;
  setBusy(true);
  setMessage(file?'Memeriksa ulang APK di GitHub…':'Menarik rilis GitHub…');
  try{
   const res=await fetch(api,{method:file?'POST':'GET',headers:{Authorization:'Bearer '+getStoredAdminToken(),'Content-Type':'application/json'},body:file?JSON.stringify({build:file.build,sha256:file.sha256}):undefined,redirect:'error'});
   if(res.status===401){onExpired();return}
   const data=await res.json();
   if(!res.ok)throw Error(data.error||'Gagal memuat rilis.');
   setActive(data.active);
   if(!file)setItems(data.items);
   setMessage(file?'Rilis aktif. Aplikasi akan menawarkan pembaruan saat terhubung.':data.items.length?'Katalog GitHub sudah diperbarui.':'Belum ada APK yang sesuai. Gunakan Nadi-X.Y.Z-vcN.apk dengan tag vX.Y.Z.');
  }catch(err){setMessage(err instanceof Error?err.message:'Periksa koneksi dan coba lagi.')}
  finally{setBusy(false)}
 }
 useEffect(()=>{void sync()},[]);
 return <section className="space-y-5">
  <div className="rounded-3xl bg-slate-900 p-6 text-white">
   <p className="text-xs font-bold uppercase tracking-widest text-rose-200">Nadi · Android</p>
   <h2 className="mt-2 text-2xl font-bold">{active?'Aktif v'+active.version+' · build '+active.build:'Belum ada rilis aktif'}</h2>
   <a className="mt-3 inline-block text-sm text-rose-200 underline" href="https://nadi-web-apk.ravenzacreative.workers.dev/" target="_blank" rel="noreferrer">Buka situs unduhan</a>
  </div>
  <div className="flex flex-wrap items-center justify-between gap-3">
   <h3 className="text-lg font-bold">Kandidat rilis</h3>
   <button disabled={busy} onClick={()=>sync()} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><RefreshCw size={16}/>Tarik dari GitHub</button>
  </div>
  <p role="status" className="text-sm text-slate-600">{message}</p>
  {items.map(file=><article key={file.sha256} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-slate-800">
   <h4 className="font-bold">Nadi {file.version} · build {file.build} · {(file.size_bytes/1048576).toFixed(1)} MB</h4>
   <ul className="list-disc pl-5 text-sm">{file.changelog.map((s,i)=><li key={i}>{s}</li>)}</ul>
   <p className="break-all font-mono text-xs text-slate-500">SHA-256 {file.sha256}</p>
   <div className="flex flex-wrap gap-3 text-sm font-bold">
    <a className="inline-flex items-center gap-2 rounded-xl border px-4 py-3" href={file.url}><Download size={16}/>Unduh untuk uji</a>
    <button className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-4 py-3 text-white disabled:opacity-50" disabled={busy||file.build<=(active?.build||0)} onClick={()=>sync(file)}><Rocket size={16}/>{active?.build===file.build?'Aktif':'Rilis ke pengguna'}</button>
   </div>
  </article>)}
 </section>;
}
