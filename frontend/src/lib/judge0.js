// Judge0 CE Public API - No key needed (RapidAPI key in backend)
const JUDGE0_BASE = 'https://ce.judge0.com';

const LANGUAGE_IDS = {
  javascript: 63,
  python: 71,
  java: 62
};

export async function executeCode(language, sourceCode) {
  try {
    const languageId = LANGUAGE_IDS[language];
    if (!languageId) return { success: false, error: `Unsupported: ${language}` };

    const response = await fetch(`${JUDGE0_BASE}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source_code: sourceCode,
        language_id: languageId,
        stdin: '',
        cpu_time_limit: '2',
        memory_limit: '128000'
      })
    });

    if (!response.ok) return { success: false, error: `HTTP ${response.status}` };

    const result = await response.json();

    return {
      success: result.status?.id === 3,
      output: result.stdout || 'No output',
      error: result.stderr || result.compile_output || result.status?.description || 'Unknown error'
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

