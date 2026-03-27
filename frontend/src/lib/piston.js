// Judge0 CE Public API - No auth needed
import { executeCode as judge0Execute } from './judge0.js';

export { executeCode as judge0Execute } from './judge0.js';

export async function executeCode(language, code) {
  return judge0Execute(language, code);
}

