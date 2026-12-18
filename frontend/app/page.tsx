'use client';
import {useEffect,useState} from 'react';
import {CarFront,LayoutDashboard,ClipboardCheck,History,Settings,Search,Plus,ArrowUpRight,ShieldCheck,Wrench,AlertTriangle,Activity,FileText,LogIn,LogOut} from 'lucide-react';
import {api,getToken} from '../lib/api';
import Link from 'next/link';

type Vehicle={id:number;registration_number:string;manufacturer:string;model:string;year:number;odometer_km:number;asking_price:number;city:string;state:string};
export default function Home(){
 const [vehicles,setVehicles]=useState<Vehicle[]>([]);const [email,setEmail]=useState('buyer@example.com');const [password,setPassword]=useState('ChangeMe123!');const [error,setError]=useState('');const [loading,setLoading]=useState(false);const [authed,setAuthed]=useState(false);const [deletingId,setDeletingId]=useState<number|null>(null);const [actionError,setActionError]=useState('');const [photoVehicle,setPhotoVehicle]=useState<Vehicle|null>(null);
 async function load(){try{const r=await api('/vehicles');setVehicles(await r.json());setAuthed(true)}catch(e:any){setError(e.message)}}
 async function deleteVehicle(vehicle:Vehicle){if(deletingId!==null)return;if(!window.confirm('Delete '+vehicle.registration_number+'? This permanently removes its saved details, photos and inspections.'))return;setDeletingId(vehicle.id);setActionError('');try{await api('/vehicles/'+vehicle.id,{method:'DELETE'});setVehicles(current=>current.filter(item=>item.id!==vehicle.id));setPhotoVehicle(current=>current?.id===vehicle.id?null:current)}catch(e:any){setActionError(e.message||'Could not delete the vehicle.')}finally{setDeletingId(null)}}
 useEffect(()=>{if(getToken())load()},[]);
 async function login(e:React.FormEvent){e.preventDefault();setLoading(true);setError('');try{const body=new URLSearchParams({username:email,password});const r=await fetch(`${process.env.NEXT_PUBLIC_API_URL||'http://localhost:8000'}/auth/login`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});const d=await r.json();if(!r.ok)throw new Error(d.detail||'Login failed');localStorage.setItem('autocheck_token',d.access_token);await load()}catch(e:any){setError(e.message)}finally{setLoading(false)}}
 function logout(){localStorage.removeItem('autocheck_token');setAuthed(false);setVehicles([])}
 if(!authed)return <main className="min-h-screen grid place-items-center p-5"><div className="card w-full max-w-md p-8"><div className="flex items-center gap-3 mb-8"><div className="rounded-xl bg-blue-600 p-3 text-white"><CarFront/></div><div><div className="font-bold text-xl">AutoCheck <span className="text-blue-600">AI</span></div><div className="text-xs muted">USED-CAR INTELLIGENCE</div></div></div><h1 className="text-2xl font-bold mb-2">Welcome back</h1><p className="muted text-sm mb-6">Sign in to manage vehicle inspections and reports.</p><form onSubmit={login} className="space-y-4"><label className="block text-sm font-medium">Email<input className="field mt-2" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label className="block text-sm font-medium">Password<input className="field mt-2" type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>{error&&<p className="text-sm text-red-600">{error}</p>}<button className="btn w-full" disabled={loading}>{loading?'Signing in…':'Sign in'}</button></form><p className="text-xs muted mt-5">New account? Register through <code>POST /auth/register</code> in the API docs.</p></div></main>;
 return <main className="min-h-screen max-w-5xl mx-auto p-5 md:p-10">
   <header className="flex items-center justify-between gap-4 mb-8">
     <div className="flex items-center gap-3"><div className="bg-blue-600 text-white p-3 rounded-xl"><CarFront/></div><div className="font-bold text-xl">AutoCheck <span className="text-blue-600">AI</span></div></div>
     <button type="button" className="border rounded-lg px-4 py-2 flex items-center gap-2 text-sm" onClick={logout}><LogOut size={16}/> Sign out</button>
   </header>
   <section className="card p-6 md:p-9">
     <div className="text-sm muted mb-2">Inspection workspace</div>
     <h1 className="text-2xl font-bold">Session-only inspections</h1>
     <p className="text-sm muted mt-2 max-w-xl">Review vehicle details, preview photos and calculate an assessment in your browser. Nothing is saved or uploaded. Leaving the inspection page clears the session.</p>
     <Link className="btn inline-flex items-center gap-2 mt-6" href="/inspection"><ClipboardCheck size={17}/> Start inspection</Link>
   </section>
 </main>;
}