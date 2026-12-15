import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'marginalia.json');

export async function getAll() {
  try {
    const rawData = await readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(rawData);
    if (!Array.isArray(parsed)) {
      throw new Error('Data file root must be a JSON array');
    }
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await mkdir(DATA_DIR, { recursive: true });
      await writeFile(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
      return [];
    }
    throw error; 
  }
}

export async function getById(id) {
  const records = await getAll();
  return records.find((item) => item.id === id) || null;
}

export async function create(newRecord) {
  const records = await getAll();
  records.push(newRecord);
  await writeFile(DATA_FILE, JSON.stringify(records, null, 2), 'utf-8');
  return newRecord;
}