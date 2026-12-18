'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { preparePhoto } from '../lib/uploads';

type Photo = { id: number; filename: string };
type ImagePreview = Photo & { url: string };

export default function VehiclePhotos({ vehicleId, registration, onClose }: {
  vehicleId: number;
  registration: string;
  onClose: () => void;
}) {
  const [images, setImages] = useState<ImagePreview[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [uploaded, setUploaded] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    setImages([]);
    setLoading(true);
    async function load() {
      try {
        const response = await api('/vehicles/' + vehicleId, { signal: controller.signal });
        const vehicle: { photos: Photo[] } = await response.json();
        for (const photo of vehicle.photos) {
          const result = await api('/vehicles/' + vehicleId + '/photos/' + photo.id, { signal: controller.signal });
          const blob = await result.blob();
          if (controller.signal.aborted) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          setImages(current => [...current, { ...photo, url }]);
        }
      } catch (e: any) {
        if (!controller.signal.aborted) setError(e.message || 'Could not load photos.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => {
      controller.abort();
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [vehicleId, refresh]);

  async function upload() {
    if (busy || !files.length) return;
    setError('');
    setBusy(true);
    try {
      if (files.length > 20) throw new Error('Choose at most 20 images at once.');
      for (let index = uploaded; index < files.length; index++) {
        const photo = await preparePhoto(files[index]);
        const body = new FormData();
        body.append('files', photo);
        await api('/vehicles/' + vehicleId + '/photos', { method: 'POST', body });
        setUploaded(index + 1);
      }
      setFiles([]);
      setUploaded(0);
      if (input.current) input.current.value = '';
    } catch (e: any) {
      setError(e.message || 'Photo upload failed. Try again.');
    } finally {
      setBusy(false);
      setRefresh(value => value + 1);
    }
  }

  return <section className="card p-5 mb-5">
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="font-bold">Photos · {registration}</h2>
      <button type="button" className="text-blue-600 text-sm" onClick={onClose} disabled={busy}>Close</button>
    </div>
    {loading && <p className="text-sm muted">Loading photos…</p>}
    {!loading && !images.length && <p className="text-sm muted">No saved photos found.</p>}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {images.map(image => <img key={image.id} src={image.url} alt={'Vehicle photo ' + image.id} className="w-full h-32 object-cover rounded-lg" />)}
    </div>
    <div className="flex flex-wrap items-center gap-3 mt-4">
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy}
        onChange={event => { setFiles(Array.from(event.target.files || [])); setUploaded(0); setError(''); }} />
      <button type="button" className="btn" disabled={busy || !files.length} onClick={upload}>
        {busy ? 'Uploading…' : uploaded ? 'Retry remaining photos' : 'Add photos'}
      </button>
    </div>
    {error && <p role="alert" className="text-sm text-red-600 mt-3">{error}</p>}
  </section>;
}
