'use client';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiUploadCloud, FiX } from 'react-icons/fi';
import { uploadImage, validateImage } from '@/lib/api';

export default function ImageUpload({ value, onChange, folder = 'misc', label = 'Upload image', required = false, compact = false }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  async function handle(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateImage(file);
    if (err) return toast.error(err);
    setBusy(true);
    try {
      const url = await uploadImage(file, folder);
      onChange(url);
      toast.success('Image uploaded');
    } catch (ex) {
      toast.error(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handle} />
      {value ? (
        <div className={`relative overflow-hidden rounded-xl border border-base-300 ${compact ? 'h-24 w-24' : 'h-40 w-full'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Uploaded" className="h-full w-full object-cover" />
          <button type="button" onClick={() => onChange('')} className="btn btn-circle btn-xs absolute right-2 top-2 bg-white/90" aria-label="Remove image">
            <FiX />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-base-300 bg-base-200/50 text-sm text-base-content/60 transition hover:border-primary hover:text-primary ${compact ? 'h-24' : 'h-40'}`}
        >
          {busy ? <span className="loading loading-spinner text-primary" /> : <FiUploadCloud className="text-2xl" />}
          <span>{busy ? 'Uploading…' : label}{required && ' *'}</span>
          {!compact && <span className="text-xs">JPG, PNG or WEBP · max 2 MB</span>}
        </button>
      )}
    </div>
  );
}
