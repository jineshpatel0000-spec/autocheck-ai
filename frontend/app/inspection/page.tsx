'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
import {api} from '../../lib/api';
import {preparePhoto} from '../../lib/uploads';
import {ArrowLeft,UploadCloud,CheckCircle2,CarFront} from 'lucide-react';
const fields=[['registration_number','Registration number','text'],['manufacturer','Manufacturer','text'],['model','Model','text'],['variant','Variant','text'],['year','Manufacturing year','number'],['fuel_type','Fuel type','select'],['transmission','Transmission','select'],['odometer_km','Odometer (km)','number'],['asking_price','Asking price (INR)','number'],['previous_owners','Previous owners','number'],['city','City','text'],['state','State','text']] as const;
export default function Inspection(){
 const [data,setData]=useState<any>({fuel_type:'Petrol',transmission:'Manual',year:2020,previous_owners:1});const [files,setFiles]=useState<FileList|null>(null);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [vehicleId,setVehicleId]=useState<number|null>(null);const [result,setResult]=useState<any>(null);const [scores,setScores]=useState<any>({});const [safetyCritical,setSafetyCritical]=useState(false);const [uploadedCount,setUploadedCount]=useState(0);const fileInput=useRef<HTMLInputElement>(null);
 function change(k:string,v:any){setData((d:any)=>({...d,[k]:v}))}
 async function submit(e:React.FormEvent){
   e.preventDefault();
   if(busy)return;
   setBusy(true);setMessage('');
   let savedId=vehicleId;
   try{
     const selected=Array.from(files||[]);
     if(selected.length>20)throw new Error('Choose at most 20 images.');
     const photos:File[]=[];
     for(let index=uploadedCount;index<selected.length;index++)photos.push(await preparePhoto(selected[index]));
     if(savedId===null){
       const payload={...data,year:Number(data.year),odometer_km:Number(data.odometer_km),asking_price:Number(data.asking_price),previous_owners:Number(data.previous_owners)};
       const response=await api('/vehicles',{method:'POST',body:JSON.stringify(payload)});
       const vehicle=await response.json();
       savedId=vehicle.id;
       setVehicleId(savedId);
     }
     for(let index=0;index<photos.length;index++){
       const body=new FormData();
       body.append('files',photos[index]);
       await api('/vehicles/'+savedId+'/photos',{method:'POST',body});
       setUploadedCount(uploadedCount+index+1);
     }
     setMessage('Vehicle saved. Vehicle ID: '+savedId+(selected.length?' · '+selected.length+' photo(s) uploaded.':''));
     setFiles(null);setUploadedCount(0);
     if(fileInput.current)fileInput.current.value='';
   }catch(e:any){
     setMessage((savedId!==null?'Vehicle '+savedId+' is saved. Retry the remaining photos. ':'')+(e.message||'Could not save.'));
   }finally{setBusy(false)}
 }
 async function run(){if(!vehicleId)return;setBusy(true);try{const r=await api(`/vehicles/${vehicleId}/inspect`,{method:'POST',body:JSON.stringify({category_scores:scores,mechanical:{safety_critical:safetyCritical}})});setResult(await r.json())}catch(e:any){setMessage(e.message)}finally{setBusy(false)}}
 return <main className="max-w-5xl mx-auto p-5 md:p-9"><Link href="/" className="text-sm text-blue-600 flex gap-2 items-center mb-6"><ArrowLeft size={16}/> Back to dashboard</Link><div className="mb-7 flex items-center gap-3"><div className="bg-blue-600 text-white p-3 rounded-xl"><CarFront/></div><div><h1 className="text-2xl font-bold">New vehicle inspection</h1><p className="text-sm muted">Enter vehicle details and upload photographic evidence.</p></div></div>
 <form onSubmit={submit} className="space-y-6"><section className="card p-5 md:p-7"><h2 className="font-bold mb-1">Vehicle information</h2><p className="text-xs muted mb-5">Unverified values remain labelled as user-provided.</p><fieldset disabled={vehicleId!==null}><div className="grid md:grid-cols-2 gap-4">{fields.map(([key,label,type])=><label key={key} className="text-sm font-medium">{label}{type==='select'?<select className="field mt-2" value={data[key]||''} onChange={e=>change(key,e.target.value)}>{(key==='fuel_type'?['Petrol','Diesel','CNG','Electric','Hybrid']:['Manual','Automatic','AMT','CVT','DCT']).map(x=><option key={x}>{x}</option>)}</select>:<input className="field mt-2" type={type} required={['registration_number','manufacturer','model','year','odometer_km','asking_price','city','state'].includes(key)} value={data[key]??''} onChange={e=>change(key,e.target.value)} placeholder={label}/>}</label>)}</div></fieldset></section>
 <section className="card p-5 md:p-7"><h2 className="font-bold mb-1">Vehicle photographs</h2><p className="text-xs muted mb-5">JPG, PNG or WEBP; maximum 20 images per request and 12 MB each.</p><label className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center text-center cursor-pointer hover:border-blue-500"><UploadCloud className="text-blue-600 mb-2" size={30}/><span className="font-semibold text-sm">Choose vehicle images</span><span className="text-xs muted mt-1">Exterior, dashboard, tyres, interior and engine bay</span><input className="hidden" ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>{setFiles(e.target.files);setUploadedCount(0);setMessage('')}}/></label>{files&&<p className="text-xs mt-3 text-emerald-700">{files.length} image(s) selected</p>}</section><section className="card p-5 md:p-7"><h2 className="font-bold mb-1">Manual inspection scoring</h2><p className="text-xs muted mb-4">Only enter scores for categories actually inspected. Leave unknown categories blank; missing data is excluded from the score.</p><div className="grid md:grid-cols-2 gap-4">{[['mechanical','Mechanical condition'],['exterior_structural','Exterior and structural'],['maintenance_history','Maintenance history'],['mileage_consistency','Mileage consistency'],['tyres_brakes_suspension','Tyres, brakes and suspension'],['electrical_diagnostics','Electrical and diagnostics']].map(([key,label])=><label className="text-sm font-medium" key={key}>{label}<select className="field mt-2" value={scores[key]??''} onChange={e=>setScores((v:any)=>({...v,[key]:e.target.value===''?undefined:Number(e.target.value)}))}><option value="">Not assessed</option>{[0,20,40,60,80,100].map(n=><option key={n} value={n}>{n} / 100</option>)}</select></label>)}</div><label className="flex gap-2 items-center text-sm mt-5 text-red-700"><input type="checkbox" checked={safetyCritical} onChange={e=>setSafetyCritical(e.target.checked)}/> Safety-critical defect identified during physical inspection</label></section><button className="btn" disabled={busy||(vehicleId!==null&&!files?.length)}>{busy?'Saving…':vehicleId?(uploadedCount?'Retry remaining photos':'Save photos'):'Save vehicle details'}</button></form>
 {message&&<div className="card p-4 mt-5 text-sm">{message}</div>}{vehicleId&&<div className="card p-5 mt-5"><div className="font-semibold flex items-center gap-2"><CheckCircle2 className="text-emerald-600"/> Vehicle created</div><p className="text-sm muted mt-1">Run the demo assessment. External providers are not configured.</p><button onClick={run} disabled={busy} className="btn mt-4">{busy?'Processing…':'Generate assessment'}</button></div>}{result&&<div className="card p-5 mt-5"><h2 className="font-bold">Assessment summary</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">{[['Health score',result.score??'Not available'],['Completeness',`${result.completeness}%`],['Confidence',`${result.confidence}%`],['Recommendation',result.recommendation]].map(([a,b])=><div className="bg-slate-50 rounded-lg p-3" key={a}><div className="text-xs muted">{a}</div><div className="font-bold mt-1 text-sm">{b}</div></div>)}</div><p className="text-xs muted mt-4">Missing evidence is not scored as healthy. Photo assessment, OCR and history remain unavailable in demo mode.</p><button className="inline-block text-blue-600 text-sm font-semibold mt-4" onClick={async()=>{const r=await api(`/vehicles/${vehicleId}/report.pdf`);const blob=await r.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`autocheck-report-${vehicleId}.pdf`;a.click();URL.revokeObjectURL(url)}}>Download PDF report ↗</button></div>}</main>
}
