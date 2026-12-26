// Crops a picture to a small square, so it can be saved with the user's details.
export async function squarePhoto(file, size = 192) {
  if (!file.type.startsWith('image/')) throw new Error('Choose a picture file, such as JPG or PNG.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose a picture smaller than 8 MB.');
  let image;
  try {
    image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This picture could not be opened. Try a JPG or PNG.');
  }
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#fff'; // see-through PNGs get a white background
  pen.fillRect(0, 0, size, size);
  pen.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.85);
}
