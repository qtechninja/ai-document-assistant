import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, Trash2, Upload, MessageSquare, Search, X,
  AlertCircle, CheckCircle, Clock, CloudUpload,
} from 'lucide-react';
import { api } from '../lib/api';
import Layout from '../components/Layout';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { LoadingPage, SkeletonCard, Spinner } from '../components/ui/Loading';
import { useToast } from '../components/ui/Toast';

const TABS = ['documents', 'search'];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(str) {
  if (!str) return '';
  return new Date(str).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function statusBadge(status) {
  if (status === 'ready') return <Badge variant="success"><CheckCircle className="w-3 h-3 mr-1 inline" />Ready</Badge>;
  if (status === 'processing') return <Badge variant="warning"><Clock className="w-3 h-3 mr-1 inline" />Processing</Badge>;
  return <Badge variant="danger"><AlertCircle className="w-3 h-3 mr-1 inline" />Error</Badge>;
}

export default function DocumentLibraryPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [tab, setTab] = useState('documents');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [deleteDoc, setDeleteDoc] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchDone, setSearchDone] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      setError(null);
      const res = await api.get('/documents');
      setDocuments(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
    // Poll for processing docs every 5 seconds
    const timer = setInterval(() => {
      setDocuments((prev) => {
        if (prev.some((d) => d.status === 'processing')) {
          fetchDocuments();
        }
        return prev;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [fetchDocuments]);

  async function handleUpload(file) {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Only PDF files are supported.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File is too large. Maximum size is 50 MB.');
      return;
    }

    const fd = new FormData();
    fd.append('file', file);
    setUploading(true);

    try {
      const res = await api.upload('/documents/upload', fd);
      setDocuments((prev) => [res.data, ...prev]);
      toast.success(`"${file.name}" uploaded successfully and is being processed.`);
    } catch (err) {
      toast.error(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  function handleFileInput(e) {
    const file = e.target.files[0];
    if (file) handleUpload(file);
    e.target.value = '';
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  }

  async function confirmDelete() {
    if (!deleteDoc) return;
    setDeleting(true);
    try {
      await api.delete(`/documents/${deleteDoc.id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== deleteDoc.id));
      toast.success(`"${deleteDoc.filename}" deleted.`);
      setDeleteDoc(null);
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchDone(false);
    try {
      const res = await api.post('/search', { query: searchQuery.trim() });
      setSearchResults(res.data);
      setSearchDone(true);
    } catch (err) {
      toast.error(err.message || 'Search failed.');
    } finally {
      setSearching(false);
    }
  }

  return (
    <Layout>
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Document Library</h1>
          <p className="text-sm text-gray-500 mt-0.5">Upload and manage your PDF documents</p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="btn-primary gap-2 shrink-0"
        >
          {uploading ? <Spinner className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
          Upload PDF
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={handleFileInput}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors duration-150 border-b-2 -mb-px ${
              tab === t
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {t === 'documents' ? 'My Documents' : 'Semantic Search'}
          </button>
        ))}
      </div>

      {/* ── Documents tab ──────────────────────────────────────────────── */}
      {tab === 'documents' && (
        <>
          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`mb-6 border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors duration-150 ${
              dragOver
                ? 'border-primary-400 bg-primary-50'
                : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-gray-50'
            }`}
          >
            {uploading ? (
              <>
                <Spinner className="w-8 h-8" />
                <p className="text-sm text-gray-600">Uploading…</p>
              </>
            ) : (
              <>
                <CloudUpload className={`w-8 h-8 ${dragOver ? 'text-primary-500' : 'text-gray-400'}`} />
                <p className="text-sm font-medium text-gray-700">
                  {dragOver ? 'Drop your PDF here' : 'Drag & drop a PDF here'}
                </p>
                <p className="text-xs text-gray-400">or click to browse • up to 50 MB</p>
              </>
            )}
          </div>

          {/* Documents list */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4">
              {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
            </div>
          ) : error ? (
            <div className="card card-body flex items-center gap-3 text-red-600">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-medium text-sm">Failed to load documents</p>
                <p className="text-xs text-gray-500">{error}</p>
              </div>
              <button onClick={fetchDocuments} className="ml-auto btn-secondary text-xs">Retry</button>
            </div>
          ) : documents.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No documents yet"
              description="Upload your first PDF to start querying it with AI."
              action={
                <button onClick={() => fileInputRef.current?.click()} className="btn-primary gap-2">
                  <Upload className="w-4 h-4" /> Upload PDF
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {documents.map((doc) => (
                <div key={doc.id} className="card hover:shadow-md transition-shadow duration-200">
                  <div className="card-body">
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-red-500" />
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-gray-900 truncate">{doc.filename}</p>
                          {statusBadge(doc.status)}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
                          <span className="text-xs text-gray-500">{formatBytes(doc.file_size)}</span>
                          {doc.page_count > 0 && (
                            <span className="text-xs text-gray-500">{doc.page_count} pages</span>
                          )}
                          <span className="text-xs text-gray-500">{formatDate(doc.created_at)}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => navigate(`/chat?doc=${doc.id}`)}
                          disabled={doc.status !== 'ready'}
                          className="btn-secondary text-xs gap-1.5 disabled:opacity-40"
                          title={doc.status !== 'ready' ? 'Document is still processing' : 'Chat with this document'}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Chat</span>
                        </button>
                        <button
                          onClick={() => setDeleteDoc(doc)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-150"
                          title="Delete document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── Search tab ────────────────────────────────────────────────── */}
      {tab === 'search' && (
        <>
          <form onSubmit={handleSearch} className="flex gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across all documents…"
                className="input-field pl-9"
              />
            </div>
            <button type="submit" disabled={searching || !searchQuery.trim()} className="btn-primary gap-2">
              {searching ? <Spinner className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              Search
            </button>
          </form>

          {searching && (
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
              <Spinner className="w-4 h-4" /> Searching documents…
            </div>
          )}

          {searchDone && searchResults.length === 0 && (
            <EmptyState
              icon={Search}
              title="No results found"
              description={`No passages matched "${searchQuery}". Try different keywords.`}
            />
          )}

          {searchResults.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found</p>
              {searchResults.map((result) => (
                <div key={result.id} className="card hover:shadow-md transition-shadow duration-200">
                  <div className="card-body space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                        <span className="text-xs font-medium text-gray-600 truncate">
                          {result.filename || 'Unknown document'}
                        </span>
                      </div>
                      <Badge variant="default" className="shrink-0">p. {result.pageNumber}</Badge>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">{result.excerpt}</p>
                    <button
                      onClick={() => navigate(`/chat?doc=${result.documentId}`)}
                      className="text-xs text-primary-600 hover:underline font-medium"
                    >
                      Chat about this document →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!searchDone && !searching && (
            <div className="text-center py-16">
              <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Search className="w-7 h-7 text-gray-400" />
              </div>
              <p className="text-sm font-semibold text-gray-900">Search your documents</p>
              <p className="text-xs text-gray-500 mt-1">Enter a query to find relevant passages across all uploaded documents.</p>
            </div>
          )}
        </>
      )}

      {/* Delete confirmation modal */}
      <Modal open={!!deleteDoc} onClose={() => setDeleteDoc(null)} title="Delete document">
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-gray-900">"{deleteDoc?.filename}"</span>?
          This will also remove all associated chat history. This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setDeleteDoc(null)} className="btn-secondary flex-1">
            Cancel
          </button>
          <button onClick={confirmDelete} disabled={deleting} className="btn-danger flex-1">
            {deleting ? <Spinner className="w-4 h-4" /> : 'Delete'}
          </button>
        </div>
      </Modal>
    </Layout>
  );
}
