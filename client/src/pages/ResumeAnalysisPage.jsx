import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, FileText, Download, Trash2, CheckCircle2, XCircle, Play } from 'lucide-react';
import { resumeApi } from '../api/resume.api';
import { getApiErrorMessage } from '../api/axios';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import Badge from '../components/Badge';
import ProgressBar from '../components/ProgressBar';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatBytes, formatDateTime, statusBadgeVariant } from '../utils/formatters';

export default function ResumeAnalysisPage() {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [resumes, setResumes] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [resList, analList] = await Promise.all([
        resumeApi.listResumes(),
        resumeApi.listAnalyses(),
      ]);
      setResumes(resList.resumes || []);
      const list = analList.analyses || [];
      setAnalyses(list);
      if (list.length > 0 && (!selectedAnalysis || !list.some((a) => a._id === selectedAnalysis._id))) {
        setSelectedAnalysis(list[0]);
      } else if (list.length === 0) {
        setSelectedAnalysis(null);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load resumes.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Only PDF files (.pdf) are allowed', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Resume exceeds maximum size of 5 MB', 'error');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const uploaded = await resumeApi.upload(file);
      showToast('Resume uploaded! Analyzing now...');
      setAnalyzingId(uploaded.resume._id);
      try {
        const analRes = await resumeApi.analyze(uploaded.resume._id);
        setSelectedAnalysis(analRes.analysis);
        showToast(`Analysis complete: ${analRes.analysis.score}/100 (${analRes.analysis.assessment})`);
      } catch (analErr) {
        showToast(getApiErrorMessage(analErr, 'Resume uploaded, but analysis failed'), 'error');
      } finally {
        setAnalyzingId('');
      }
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Upload failed'), 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAnalyze = async (resumeId) => {
    setAnalyzingId(resumeId);
    try {
      const res = await resumeApi.analyze(resumeId);
      setSelectedAnalysis(res.analysis);
      showToast(`Analysis complete: ${res.analysis.score}/100`);
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not analyze resume'), 'error');
    } finally {
      setAnalyzingId('');
    }
  };

  const handleDownload = async (analysisId, format) => {
    setDownloadingId(`${analysisId}:${format}`);
    try {
      const blob = await resumeApi.downloadReport(analysisId, format);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `learnix-resume-analysis-${analysisId}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to download report'), 'error');
    } finally {
      setDownloadingId('');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await resumeApi.remove(deleteTarget._id);
      showToast('Resume deleted');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Delete failed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Loader label="Loading resume analyzer..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <Card
        title="Upload PDF Resume"
        subtitle="Text-based PDF only, max 5 MB. Files are stored privately and analyzed with ATS rules."
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleUpload}
            disabled={uploading || Boolean(analyzingId)}
            className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
          />
          {uploading && <span className="text-sm text-blue-600 shrink-0">Uploading...</span>}
          {analyzingId && <span className="text-sm text-blue-600 shrink-0">Analyzing PDF...</span>}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Uploaded Resumes + History */}
        <div className="space-y-5">
          <Card title={`Uploaded Resumes (${resumes.length})`}>
            {resumes.length === 0 ? (
              <p className="text-sm text-slate-500">No resumes uploaded yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {resumes.map((r) => (
                  <li key={r._id} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                          <span className="truncate">{r.originalName}</span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatBytes(r.size)} • {formatDateTime(r.uploadedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={analyzingId === r._id}
                        onClick={() => handleAnalyze(r._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-50"
                      >
                        <Play className="w-3 h-3" />
                        <span>{analyzingId === r._id ? 'Analyzing...' : 'Analyze'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title={`Analysis History (${analyses.length})`}>
            {analyses.length === 0 ? (
              <p className="text-sm text-slate-500">No analyses generated yet.</p>
            ) : (
              <ul className="space-y-2">
                {analyses.map((a) => (
                  <li key={a._id}>
                    <button
                      type="button"
                      onClick={() => setSelectedAnalysis(a)}
                      className={`w-full text-left p-3 rounded-md border text-sm ${
                        selectedAnalysis?._id === a._id
                          ? 'bg-blue-50 border-blue-300'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 truncate">
                          {a.resume?.originalName || 'Resume'}
                        </span>
                        <Badge variant={statusBadgeVariant(a.assessment)}>
                          {a.score}/100
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{formatDateTime(a.createdAt)}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Right: Selected Analysis Details */}
        <div className="lg:col-span-2">
          {!selectedAnalysis ? (
            <Card title="Analysis Report">
              <div className="py-10 text-center text-sm text-slate-500">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                Upload a PDF resume or select a previous analysis to inspect the ATS breakdown and suggestions.
              </div>
            </Card>
          ) : (
            <Card
              title={`Resume Report: ${selectedAnalysis.resume?.originalName || 'Resume'}`}
              subtitle={`Analyzed ${formatDateTime(selectedAnalysis.createdAt)}`}
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={downloadingId === `${selectedAnalysis._id}:pdf`}
                    onClick={() => handleDownload(selectedAnalysis._id, 'pdf')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingId === `${selectedAnalysis._id}:json`}
                    onClick={() => handleDownload(selectedAnalysis._id, 'json')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                </div>
              }
            >
              <div className="space-y-6">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase">Overall ATS Score</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-3xl font-bold text-slate-900">{selectedAnalysis.score}/100</span>
                      <Badge variant={statusBadgeVariant(selectedAnalysis.assessment)}>
                        {selectedAnalysis.assessment}
                      </Badge>
                    </div>
                  </div>
                  <div className="w-full sm:w-56">
                    <ProgressBar value={selectedAnalysis.score} size="lg" />
                  </div>
                </div>

                {/* Score Breakdown */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">Category Score Breakdown</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(selectedAnalysis.scoreBreakdown || {}).map(([key, val]) => {
                      const pct = val.maxScore ? Math.round((val.score / val.maxScore) * 100) : 0;
                      return (
                        <div key={key} className="p-3 border border-slate-200 rounded-md">
                          <div className="flex justify-between text-xs font-medium mb-1.5">
                            <span className="capitalize text-slate-700">{key}</span>
                            <span className="text-slate-900">{val.score} / {val.maxScore}</span>
                          </div>
                          <ProgressBar value={pct} showPercent={false} size="sm" />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Sections Checklist */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">Section Detection</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {Object.entries(selectedAnalysis.sections || {}).map(([sec, info]) => (
                      <div
                        key={sec}
                        className={`p-2.5 rounded-md border text-xs flex items-center gap-2 ${
                          info?.found
                            ? 'bg-emerald-50/40 border-emerald-200 text-emerald-800'
                            : 'bg-red-50/40 border-red-200 text-red-800'
                        }`}
                      >
                        {info?.found ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                        <span className="capitalize font-medium">{sec}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Keywords Found */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-2">
                    Matched Technical Keywords ({selectedAnalysis.keywordsFound?.length || 0})
                  </h4>
                  {selectedAnalysis.keywordsFound?.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedAnalysis.keywordsFound.map((kw) => (
                        <Badge key={kw} variant="info">{kw}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No standard technical keywords matched.</p>
                  )}
                </div>

                {/* Prioritized Suggestions */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">Actionable Suggestions</h4>
                  {selectedAnalysis.suggestions?.length === 0 ? (
                    <p className="text-sm text-emerald-700">No critical issues found. Well-structured resume!</p>
                  ) : (
                    <ul className="space-y-2">
                      {selectedAnalysis.suggestions.map((s, idx) => (
                        <li
                          key={idx}
                          className="p-3 rounded-md border border-slate-200 text-sm flex items-start gap-2.5"
                        >
                          <Badge
                            variant={
                              s.severity === 'high' ? 'danger' : s.severity === 'medium' ? 'warning' : 'neutral'
                            }
                          >
                            {s.severity}
                          </Badge>
                          <div>
                            <span className="text-xs font-semibold uppercase text-slate-500 mr-1.5">
                              [{s.section}]
                            </span>
                            <span className="text-slate-700">{s.message}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Resume"
        message={`Delete "${deleteTarget?.originalName}" and its associated analysis reports? This cannot be undone.`}
        confirmLabel="Delete Resume"
      />
    </div>
  );
}
