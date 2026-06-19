import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Send, FileText, ChevronDown, BookOpen, AlertCircle,
  MessageSquare, Bot, User,
} from 'lucide-react';
import { api } from '../lib/api';
import Layout from '../components/Layout';
import EmptyState from '../components/ui/EmptyState';
import { Spinner, LoadingPage } from '../components/ui/Loading';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

function formatTime(str) {
  if (!str) return '';
  return new Date(str).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function renderMarkdown(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code class="bg-gray-100 px-1 rounded text-xs font-mono">$1</code>')
    .replace(/\n- /g, '<br/>• ')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

function Message({ msg }) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const isUser = msg.role === 'user';
  const sources = msg.sources || [];

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
        isUser ? 'bg-primary-600' : 'bg-gray-100'
      }`}>
        {isUser
          ? <User className="w-4 h-4 text-white" />
          : <Bot className="w-4 h-4 text-gray-600" />}
      </div>

      {/* Bubble */}
      <div className={`flex flex-col gap-1 max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-primary-600 text-white rounded-tr-sm'
              : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
          }`}
        >
          {isUser ? (
            <span>{msg.content}</span>
          ) : (
            <span dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
          )}
        </div>

        {/* Sources */}
        {!isUser && sources.length > 0 && (
          <div className="w-full">
            <button
              onClick={() => setSourcesOpen((v) => !v)}
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary-600 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {sources.length} source{sources.length !== 1 ? 's' : ''}
              <ChevronDown className={`w-3 h-3 transition-transform ${sourcesOpen ? 'rotate-180' : ''}`} />
            </button>

            {sourcesOpen && (
              <div className="mt-2 space-y-2">
                {sources.map((src, i) => (
                  <div key={i} className="bg-amber-50 border border-amber-100 rounded-lg p-2.5 text-xs text-gray-700">
                    <span className="font-semibold text-amber-700 mr-1.5">Page {src.page}</span>
                    {src.content}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {msg.created_at && (
          <span className="text-xs text-gray-400">{formatTime(msg.created_at)}</span>
        )}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
        <Bot className="w-4 h-4 text-gray-600" />
      </div>
      <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
        <div className="flex gap-1.5 items-center h-4">
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState(searchParams.get('doc') || '');

  const [messages, setMessages] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Load documents
  useEffect(() => {
    api.get('/documents')
      .then((res) => {
        const ready = res.data.filter((d) => d.status === 'ready');
        setDocuments(ready);
        if (!selectedDocId && ready.length > 0) {
          setSelectedDocId(String(ready[0].id));
        }
      })
      .catch(() => toast.error('Failed to load documents.'))
      .finally(() => setDocsLoading(false));
  }, []);

  // Load chat history when document changes
  useEffect(() => {
    if (!selectedDocId) { setMessages([]); return; }
    setHistoryLoading(true);
    api.get(`/chat/history/${selectedDocId}`)
      .then((res) => setMessages(res.data))
      .catch(() => setMessages([]))
      .finally(() => setHistoryLoading(false));
  }, [selectedDocId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const selectedDoc = documents.find((d) => String(d.id) === selectedDocId);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    if (!selectedDocId) {
      toast.error('Please select a document first.');
      return;
    }

    setInput('');
    setSending(true);

    // Optimistically add user message
    const tempUserMsg = { id: `tmp-${Date.now()}`, role: 'user', content: text, sources: [], created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await api.post('/chat', { message: text, documentId: Number(selectedDocId) });
      const aiMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: res.data.content,
        sources: res.data.sources || [],
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      toast.error(err.message || 'Failed to send message.');
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  }

  const suggestedQuestions = [
    'Summarize this document',
    'What are the key findings?',
    'What are the main dates or deadlines?',
    'What financial figures are mentioned?',
  ];

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-10rem)]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">AI Chat</h1>
            <p className="text-sm text-gray-500 mt-0.5">Ask questions about your documents</p>
          </div>

          {/* Document selector */}
          <div className="sm:w-72">
            {docsLoading ? (
              <div className="input-field flex items-center gap-2 text-gray-400 text-sm">
                <Spinner className="w-4 h-4" /> Loading documents…
              </div>
            ) : documents.length === 0 ? (
              <button
                onClick={() => navigate('/library')}
                className="btn-secondary w-full gap-2 text-sm"
              >
                <FileText className="w-4 h-4" />
                Upload a document first
              </button>
            ) : (
              <div className="relative">
                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <select
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className="input-field pl-9 pr-8 appearance-none cursor-pointer"
                >
                  <option value="" disabled>Select a document…</option>
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>{d.filename}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            )}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 card flex flex-col overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {!selectedDocId && !docsLoading && (
              <EmptyState
                icon={MessageSquare}
                title="No document selected"
                description="Select a document from the dropdown above to start chatting."
              />
            )}

            {selectedDocId && historyLoading && (
              <div className="flex items-center justify-center py-12">
                <Spinner className="w-6 h-6" />
              </div>
            )}

            {selectedDocId && !historyLoading && messages.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mb-4">
                  <Bot className="w-6 h-6 text-primary-600" />
                </div>
                <p className="text-sm font-semibold text-gray-900 mb-1">
                  Ask anything about {selectedDoc?.filename || 'this document'}
                </p>
                <p className="text-xs text-gray-500 mb-6">Start with one of these questions:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      onClick={() => { setInput(q); inputRef.current?.focus(); }}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-primary-50 hover:text-primary-700 text-gray-700 text-xs rounded-full transition-colors duration-150"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <Message key={msg.id} msg={msg} />
            ))}

            {sending && <TypingIndicator />}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-100 p-4">
            {selectedDoc && (
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-xs text-gray-500 truncate">{selectedDoc.filename}</span>
                <Badge variant="success" className="shrink-0 text-xs">{selectedDoc.page_count} pages</Badge>
              </div>
            )}

            <form onSubmit={handleSend} className="flex gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={selectedDocId ? 'Ask a question… (Enter to send, Shift+Enter for newline)' : 'Select a document to start chatting'}
                disabled={!selectedDocId || sending}
                rows={1}
                className="input-field flex-1 resize-none min-h-[42px] max-h-32 py-2.5"
                style={{ height: 'auto' }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
                }}
              />
              <button
                type="submit"
                disabled={!input.trim() || !selectedDocId || sending}
                className="btn-primary px-3 self-end"
              >
                {sending ? <Spinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              </button>
            </form>

            <p className="text-xs text-gray-400 mt-2 text-center">
              AI responses are based on document content and may not be 100% accurate.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
