'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, CarFront, CheckCircle2, ImagePlus } from 'lucide-react';
import { calculateSessionAssessment, categories } from '../../lib/session-assessment';

const fields = [
  ['registration_number', 'Registration number', 'text'], ['manufacturer', 'Manufacturer', 'text'],
  ['model', 'Model', 'text'], ['variant', 'Variant', 'text'], ['year', 'Manufacturing year', 'number'],
  ['fuel_type', 'Fuel type', 'select'], ['transmission', 'Transmission', 'select'],
  ['odometer_km', 'Odometer (km)', 'number'], ['asking_price', 'Asking price (INR)', 'number'],
  ['previous_owners', 'Previous owners', 'number'], ['city', 'City', 'text'], ['state', 'State', 'text'],
] as const;
const initialDetails = { fuel_type: 'Petrol', transmission: 'Manual', year: '2020', previous_owners: '1' };

export default function Inspection() {
  const [details, setDetails] = useState<Record<string, string>>(initialDetails);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [safetyCritical, setSafetyCritical] = useState(false);
  const [photos, setPhotos] = useState<{ name: string; url: string }[]>([]);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<ReturnType<typeof calculateSessionAssessment> | null>(null);
  const urls = useRef<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => { urls.current.forEach(url => URL.revokeObjectURL(url)); }, []);

  function selectPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current = [];
    setPhotos([]);
    setNotice('');
    if (files.length > 20 || files.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setNotice('Choose up to 20 JPG, PNG or WEBP images.');
      event.target.value = '';
      return;
    }
    const previews = files.map(file => {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      return { name: file.name, url };
    });
    setPhotos(previews);
  }

  function assess(event: FormEvent) {
    event.preventDefault();
    setResult(calculateSessionAssessment(scores, safetyCritical));
  }

  function clearSession() {
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current = [];
    setPhotos([]); setDetails(initialDetails); setScores({}); setSafetyCritical(false);
    setResult(null); setNotice('');
    if (input.current) input.current.value = '';
  }

  return <main className="max-w-5xl mx-auto p-5 md:p-9">
    <Link href="/" className="text-sm text-blue-600 flex gap-2 items-center mb-6"><ArrowLeft size={16}/> Back to dashboard</Link>
    <div className="flex items-center gap-3 mb-7">
      <div className="bg-blue-600 text-white p-3 rounded-xl"><CarFront/></div>
      <div><h1 className="text-2xl font-bold">Session inspection</h1><p className="text-sm muted">Details and photo previews stay on this page. Leaving or refreshing clears them.</p></div>
    </div>
    <form onSubmit={assess} autoComplete="off" className="space-y-6">
      <section className="card p-5 md:p-7">
        <h2 className="font-bold mb-4">Vehicle information</h2>
        <div className="grid md:grid-cols-2 gap-4">{fields.map(([key, label, type]) => <label key={key} className="text-sm font-medium">{label}
          {type === 'select' ? <select className="field mt-2" value={details[key] || ''} onChange={event => setDetails({ ...details, [key]: event.target.value })}>
            {(key === 'fuel_type' ? ['Petrol','Diesel','CNG','Electric','Hybrid'] : ['Manual','Automatic','AMT','CVT','DCT']).map(value => <option key={value}>{value}</option>)}
          </select> : <input className="field mt-2" type={type} required={key !== 'variant'} min={type === 'number' ? 0 : undefined}
            value={details[key] || ''} onChange={event => setDetails({ ...details, [key]: event.target.value })}/>}
        </label>)}</div>
      </section>
      <section className="card p-5 md:p-7">
        <h2 className="font-bold mb-1">Photo previews</h2>
        <p className="text-xs muted mb-4">Images are previewed locally and are not uploaded or saved.</p>
        <label className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center text-center cursor-pointer">
          <ImagePlus className="text-blue-600 mb-2" size={28}/><span className="font-semibold text-sm">Choose photos</span>
          <input ref={input} className="hidden" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={selectPhotos}/>
        </label>
        {notice && <p role="alert" className="text-sm text-red-600 mt-3">{notice}</p>}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">{photos.map(photo => <img key={photo.url} src={photo.url} alt={photo.name} className="w-full h-32 object-cover rounded-lg"/>)}</div>
      </section>
      <section className="card p-5 md:p-7">
        <h2 className="font-bold mb-1">Manual inspection scoring</h2>
        <p className="text-xs muted mb-4">Leave unassessed categories blank.</p>
        <div className="grid md:grid-cols-2 gap-4">{categories.map(([key, label]) => <label key={key} className="text-sm font-medium">{label}
          <select className="field mt-2" value={scores[key] ?? ''} onChange={event => setScores(current => {
            const next = { ...current };
            if (event.target.value === '') delete next[key]; else next[key] = Number(event.target.value);
            return next;
          })}><option value="">Not assessed</option>{[0,20,40,60,80,100].map(value => <option key={value} value={value}>{value} / 100</option>)}</select>
        </label>)}</div>
        <label className="flex gap-2 items-center text-sm mt-5 text-red-700"><input type="checkbox" checked={safetyCritical} onChange={event => setSafetyCritical(event.target.checked)}/> Safety-critical issue identified</label>
      </section>
      <div className="flex gap-3"><button className="btn" type="submit">Generate assessment</button><button type="button" className="border rounded-lg px-4 py-2 text-sm" onClick={clearSession}>Clear session</button></div>
    </form>
    {result && <section className="card p-5 mt-5">
      <h2 className="font-bold flex items-center gap-2"><CheckCircle2 className="text-emerald-600" size={20}/> Assessment summary</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">{[['Health score',result.score ?? 'Not available'],['Completeness',result.completeness+'%'],['Confidence',result.confidence+'%'],['Recommendation',result.recommendation]].map(([label,value]) => <div className="bg-slate-50 rounded-lg p-3" key={label}><div className="text-xs muted">{label}</div><div className="font-bold mt-1 text-sm">{value}</div></div>)}</div>
      <p className="text-sm muted mt-4">{result.reason} Photo analysis and external history are unavailable.</p>
    </section>}
  </main>;
}
