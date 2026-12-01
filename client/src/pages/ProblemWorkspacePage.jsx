import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { ArrowLeft, Play, Send, RotateCcw, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { problemsApi } from '../api/problems.api';
import { submissionsApi } from '../api/submissions.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import MarkdownRenderer from '../components/MarkdownRenderer';
import {
  difficultyBadgeVariant,
  statusBadgeVariant,
  formatDateTime,
} from '../utils/formatters';

const LANGUAGES = [
  { value: 'python', label: 'Python 3', monaco: 'python' },
  { value: 'javascript', label: 'JavaScript (Node)', monaco: 'javascript' },
  { value: 'cpp', label: 'C++ (GCC)', monaco: 'cpp' },
  { value: 'java', label: 'Java (OpenJDK)', monaco: 'java' },
];

export default function ProblemWorkspacePage() {
  const { slug } = useParams();
  const { showToast } = useToast();

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState('python');
  const [codeByLang, setCodeByLang] = useState({});

  const [leftTab, setLeftTab] = useState('description'); // description | submissions
  const [bottomTab, setBottomTab] = useState('results'); // results | custom

  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const [executing, setExecuting] = useState(false);
  const [execError, setExecError] = useState('');
  const [latestResult, setLatestResult] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  const loadProblem = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await problemsApi.getBySlug(slug);
      const prob = data.problem;
      setProblem(prob);
      setCodeByLang({
        python: prob.starterCode?.python || '',
        javascript: prob.starterCode?.javascript || '',
        cpp: prob.starterCode?.cpp || '',
        java: prob.starterCode?.java || '',
      });
      if (prob.sampleTestCases?.[0]?.input) {
        setCustomInput(prob.sampleTestCases[0].input);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load coding problem.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const loadSubmissions = useCallback(async (problemId) => {
    if (!problemId) return;
    setLoadingSubs(true);
    try {
      const data = await submissionsApi.mine({ problemId, limit: 20 });
      setSubmissions(data.submissions || []);
    } catch {
      // Keep non-fatal
    } finally {
      setLoadingSubs(false);
    }
  }, []);

  useEffect(() => {
    loadProblem();
  }, [loadProblem]);

  useEffect(() => {
    if (problem?._id) {
      loadSubmissions(problem._id);
    }
  }, [problem?._id, loadSubmissions]);

  const handleResetCode = () => {
    if (!problem) return;
    setCodeByLang((prev) => ({
      ...prev,
      [language]: problem.starterCode?.[language] || '',
    }));
  };

  const handleRunOrSubmit = async (mode) => {
    if (!problem) return;
    const sourceCode = codeByLang[language] || '';
    if (!sourceCode.trim()) {
      showToast('Source code cannot be empty', 'error');
      return;
    }

    setExecuting(true);
    setExecError('');
    setBottomTab('results');
    try {
      const res =
        mode === 'run'
          ? await submissionsApi.run({
              problemId: problem._id,
              language,
              sourceCode,
              useCustomInput,
              customInput: useCustomInput ? customInput : undefined,
            })
          : await submissionsApi.submit({
              problemId: problem._id,
              language,
              sourceCode,
            });

      const sub = res.submission;
      setLatestResult(sub);
      await loadSubmissions(problem._id);

      if (mode === 'submit' && sub.status === 'Accepted') {
        setProblem((prev) => (prev ? { ...prev, isSolved: true } : prev));
        showToast('Accepted! All test cases passed.');
      } else {
        showToast(`Result: ${sub.status}`, sub.status === 'Accepted' ? 'success' : 'error');
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Execution failed.');
      setExecError(msg);
      showToast(msg, 'error');
    } finally {
      setExecuting(false);
    }
  };

  if (loading) return <Loader label="Loading coding workspace..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadProblem} />;
  if (!problem) return null;

  const monacoLang = LANGUAGES.find((l) => l.value === language)?.monaco || 'python';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/problems"
            className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Problems</span>
          </Link>
          <span className="text-slate-300">/</span>
          <h2 className="text-lg font-bold text-slate-900">{problem.title}</h2>
          <Badge variant={difficultyBadgeVariant(problem.difficulty)}>{problem.difficulty}</Badge>
          {problem.isSolved && <Badge variant="success">Solved</Badge>}
        </div>

        {!problem.judge0Configured && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Judge0 is not configured on the server (Run/Submit will return 503)</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left: Description & Submissions */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 flex">
            <button
              type="button"
              onClick={() => setLeftTab('description')}
              className={`px-4 py-3 text-sm font-medium border-b-2 ${
                leftTab === 'description'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Description
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('submissions')}
              className={`px-4 py-3 text-sm font-medium border-b-2 ${
                leftTab === 'submissions'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Submissions ({submissions.length})
            </button>
          </div>

          <div className="p-5 max-h-[75vh] overflow-y-auto space-y-5">
            {leftTab === 'description' ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(problem.topicTags || []).map((tag) => (
                    <Badge key={tag} variant="neutral">{tag}</Badge>
                  ))}
                </div>

                <MarkdownRenderer content={problem.description} />

                {problem.constraints && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-1.5">Constraints</h4>
                    <pre className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs font-mono text-slate-700 whitespace-pre-wrap">
                      {problem.constraints}
                    </pre>
                  </div>
                )}

                {problem.examples?.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-slate-900">Examples</h4>
                    {problem.examples.map((ex, i) => (
                      <div key={i} className="border border-slate-200 rounded-md p-3 bg-slate-50 space-y-2 text-xs">
                        <div>
                          <span className="font-semibold text-slate-700">Input:</span>
                          <pre className="mt-1 bg-white border border-slate-200 rounded p-2 font-mono overflow-x-auto">{ex.input}</pre>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700">Output:</span>
                          <pre className="mt-1 bg-white border border-slate-200 rounded p-2 font-mono overflow-x-auto">{ex.output}</pre>
                        </div>
                        {ex.explanation && (
                          <p className="text-slate-600"><strong>Explanation:</strong> {ex.explanation}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : loadingSubs ? (
              <Loader label="Loading submissions..." />
            ) : submissions.length === 0 ? (
              <p className="text-sm text-slate-500">No submissions for this problem yet.</p>
            ) : (
              <div className="space-y-2.5">
                {submissions.map((sub) => (
                  <div
                    key={sub._id}
                    className="p-3 border border-slate-200 rounded-md flex items-center justify-between gap-3 text-sm hover:bg-slate-50"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusBadgeVariant(sub.status)}>{sub.status}</Badge>
                        <span className="text-xs font-mono text-slate-600">{sub.language}</span>
                        <span className="text-xs text-slate-500">({sub.mode})</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Passed {sub.passedCount}/{sub.totalCount} • {formatDateTime(sub.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLatestResult(sub);
                        setLanguage(sub.language);
                        setCodeByLang((prev) => ({ ...prev, [sub.language]: sub.sourceCode }));
                        setBottomTab('results');
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-blue-600 border border-blue-200 rounded hover:bg-blue-50"
                    >
                      Load
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Code Editor + Results */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label="Programming language"
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleResetCode}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={executing}
                  onClick={() => handleRunOrSubmit('run')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{executing ? 'Running...' : 'Run'}</span>
                </button>
                <button
                  type="button"
                  disabled={executing}
                  onClick={() => handleRunOrSubmit('submit')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{executing ? 'Submitting...' : 'Submit'}</span>
                </button>
              </div>
            </div>

            <div className="h-[380px]">
              <Editor
                height="100%"
                language={monacoLang}
                value={codeByLang[language] || ''}
                onChange={(val) =>
                  setCodeByLang((prev) => ({ ...prev, [language]: val ?? '' }))
                }
                theme="vs"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  scrollBeyondLastLine: false,
                  tabSize: 4,
                  automaticLayout: true,
                }}
              />
            </div>
          </div>

          {/* Bottom Console: Results & Custom Input */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 flex items-center justify-between px-4">
              <div className="flex">
                <button
                  type="button"
                  onClick={() => setBottomTab('results')}
                  className={`px-3 py-2.5 text-xs font-medium border-b-2 ${
                    bottomTab === 'results'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-600'
                  }`}
                >
                  Test Results
                </button>
                <button
                  type="button"
                  onClick={() => setBottomTab('custom')}
                  className={`px-3 py-2.5 text-xs font-medium border-b-2 ${
                    bottomTab === 'custom'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-600'
                  }`}
                >
                  Custom Input
                </button>
              </div>
              {bottomTab === 'custom' && (
                <label className="flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={useCustomInput}
                    onChange={(e) => setUseCustomInput(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Use custom stdin on Run
                </label>
              )}
            </div>

            <div className="p-4">
              {bottomTab === 'custom' ? (
                <div className="space-y-2">
                  <textarea
                    rows={4}
                    value={customInput}
                    onChange={(e) => {
                      setCustomInput(e.target.value);
                      if (!useCustomInput) setUseCustomInput(true);
                    }}
                    placeholder="Enter custom stdin here..."
                    className="w-full p-2.5 border border-slate-300 rounded-md font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-slate-500">
                    When enabled, clicking &ldquo;Run&rdquo; executes your code against this stdin instead of sample cases.
                  </p>
                </div>
              ) : execError ? (
                <ErrorMessage message={execError} />
              ) : !latestResult ? (
                <p className="text-sm text-slate-500">
                  Click <strong>Run</strong> to test against sample cases or <strong>Submit</strong> to evaluate against all sample & hidden test cases.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant={statusBadgeVariant(latestResult.status)}>
                        {latestResult.status}
                      </Badge>
                      <span className="text-xs text-slate-600">
                        {latestResult.passedCount} / {latestResult.totalCount} test cases passed ({latestResult.mode})
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {(latestResult.results || []).map((r) => (
                      <div
                        key={r.testIndex}
                        className={`p-3 rounded-md border text-xs ${
                          r.passed
                            ? 'bg-emerald-50/40 border-emerald-200'
                            : 'bg-red-50/40 border-red-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold flex items-center gap-1.5 text-slate-800">
                            {r.passed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-600" />
                            )}
                            {r.isHidden ? `Hidden Test Case #${r.testIndex + 1}` : `Test Case #${r.testIndex + 1}`}
                          </span>
                          <span className="text-slate-500">
                            {r.timeMs || 0} ms • {r.memoryKb || 0} KB
                          </span>
                        </div>

                        {!r.isHidden && (
                          <div className="mt-2 space-y-1.5 font-mono">
                            {r.stderr && (
                              <div>
                                <span className="text-red-700 font-semibold">Stderr / Compile:</span>
                                <pre className="mt-0.5 p-2 bg-white border border-red-200 rounded text-red-700 whitespace-pre-wrap">{r.stderr}</pre>
                              </div>
                            )}
                            <div>
                              <span className="text-slate-600 font-semibold">Stdout:</span>
                              <pre className="mt-0.5 p-2 bg-white border border-slate-200 rounded whitespace-pre-wrap">{r.stdout || '(empty)'}</pre>
                            </div>
                            {r.expected !== '' && r.expected !== undefined && (
                              <div>
                                <span className="text-slate-600 font-semibold">Expected:</span>
                                <pre className="mt-0.5 p-2 bg-white border border-slate-200 rounded whitespace-pre-wrap">{r.expected}</pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
