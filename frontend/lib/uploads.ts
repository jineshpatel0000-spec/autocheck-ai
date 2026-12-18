const VERCEL_UPLOAD_LIMIT = 3_500_000;

export async function preparePhoto(file: File): Promise<File> {
  if (file.size > 12 * 1024 * 1024) throw new Error('Each image must be 12 MB or smaller.');
  if (process.env.NEXT_PUBLIC_API_URL !== '/api' || file.size <= VERCEL_UPLOAD_LIMIT) return file;

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    let scale = Math.min(1, 2400 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not resize the image.');
    for (let attempt = 0; attempt < 8; attempt++) {
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
      if (blob && blob.size <= VERCEL_UPLOAD_LIMIT) {
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
      }
      scale *= 0.75;
    }
    throw new Error('Could not resize the image for upload.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
