const VERCEL_UPLOAD_LIMIT = 3_500_000;
const LOCAL_UPLOAD_LIMIT = 12 * 1024 * 1024;
const MAX_SOURCE_SIZE = 25 * 1024 * 1024;

export async function preparePhoto(file: File): Promise<File> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const inferredType = extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg'
    : extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : '';
  const type = file.type === 'image/jpg' ? 'image/jpeg' : file.type || inferredType;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) {
    throw new Error('Choose JPG, PNG or WEBP images.');
  }
  if (file.size > MAX_SOURCE_SIZE) throw new Error('Each original image must be 25 MB or smaller.');
  if (file.type !== type) file = new File([file], file.name, { type });

  const limit = process.env.NEXT_PUBLIC_API_URL === '/api' ? VERCEL_UPLOAD_LIMIT : LOCAL_UPLOAD_LIMIT;
  if (file.size <= limit) return file;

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
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
      if (blob && blob.size <= limit) {
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
      }
      scale *= 0.75;
    }
    throw new Error('Could not resize the image for upload.');
  } finally {
    URL.revokeObjectURL(url);
  }
}