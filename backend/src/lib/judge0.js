const JUDGE0_BASE = 'https://judge0-ce.p.rapidapi.com';

const LANGUAGE_IDS = {
  javascript: 63,  // Node.js 20.0.0
  python: 71,      // Python 3.12.2
  java: 62         // Java 21.0.1
};

export async function executeCodeJudge0(language, sourceCode) {
  try {
    const languageId = LANGUAGE_IDS[language];
    if (!languageId) {
      throw new Error(`Unsupported language: ${language}`);
    }

    // Submit code
    const submissionRes = await fetch(`${JUDGE0_BASE}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Key': '6f33ba9df8mshd6b6a82a2058b25p10adaajsn3251c8fb1b25',
        'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
      },
      body: JSON.stringify({
        source_code: sourceCode,
        language_id: languageId,
        stdin: '',
        expected_output: '',
        cpu_time_limit: '2',
        memory_limit: '128000',
      }),
    });

    if (!submissionRes.ok) {
      throw new Error(`Submission failed: ${submissionRes.status}`);
    }

    const result = await submissionRes.json();

    // Judge0 status codes
    const statusMap = {
      1: 'In Queue',
      2: 'Processing',
      3: 'Accepted',
      4: 'Wrong Answer',
      5: 'Time Limit Exceeded',
      6: 'Compilation Error',
      7: 'Runtime Error',
      8: 'Internal Error',
      9: 'Exec Timeout'
    };

    const status = result.status?.id || 1;
    const output = result.stdout || '';
    const stderr = result.stderr || result.compile_output || '';
    const success = [3].includes(status.id);

    return {
      success,
      output,
      error: stderr || statusMap[status.id] || 'Unknown status',
      statusId: status.id,
      time: result.time,
      memory: result.memory
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

