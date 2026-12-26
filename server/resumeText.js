import { extractText, getDocumentProxy } from 'unpdf';
import mammoth from 'mammoth';

export async function extractResumeText(file) {
  const name = file.originalname.toLowerCase();
  if (name.endsWith('.pdf')) {
    const pdf = await getDocumentProxy(new Uint8Array(file.buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    return text.trim();
  }
  if (name.endsWith('.docx')) {
    const { value } = await mammoth.extractRawText({ buffer: file.buffer });
    return value.trim();
  }
  throw new Error('Unsupported file type');
}

// Best effort: hides emails and phone numbers. Names and addresses are NOT removed.
export function removeContactDetails(text) {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/(\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, '[phone]');
}
