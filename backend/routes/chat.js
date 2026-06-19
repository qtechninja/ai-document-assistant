const express = require('express');
const authMiddleware = require('../middleware/auth');
const messageModel = require('../models/messageModel');
const chunkModel = require('../models/chunkModel');
const documentModel = require('../models/documentModel');

const router = express.Router();
router.use(authMiddleware);

// POST /api/chat
router.post('/', async (req, res) => {
  try {
    const { message, documentId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const db = req.app.locals.db;

    if (documentId) {
      const doc = documentModel.getById(db, documentId, req.user.id);
      if (!doc) return res.status(404).json({ error: 'Document not found' });
      if (doc.status !== 'ready') {
        return res.status(400).json({ error: 'Document is still processing. Please wait.' });
      }
    }

    // Save user message
    messageModel.create(db, {
      userId: req.user.id,
      documentId: documentId || null,
      role: 'user',
      content: message.trim(),
      sources: [],
    });

    // Retrieve relevant chunks
    const chunks = chunkModel.search(db, documentId || null, message);

    // Generate response
    const { content, sources } = generateResponse(message, chunks, documentId);

    // Save assistant message
    messageModel.create(db, {
      userId: req.user.id,
      documentId: documentId || null,
      role: 'assistant',
      content,
      sources,
    });

    res.json({ data: { content, sources } });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'Chat request failed' });
  }
});

// GET /api/chat/history/:documentId
router.get('/history/:documentId', (req, res) => {
  try {
    const db = req.app.locals.db;
    const history = messageModel.getHistory(db, req.user.id, req.params.documentId);
    res.json({ data: history });
  } catch (err) {
    console.error('History error:', err);
    res.status(500).json({ error: 'Failed to load chat history' });
  }
});

function generateResponse(question, chunks, documentId) {
  if (!chunks.length) {
    return {
      content: "I couldn't find relevant information for that question in the document. Try asking about a different topic, or rephrase your question using keywords from the document.",
      sources: [],
    };
  }

  const q = question.toLowerCase();
  const topChunks = chunks.slice(0, 3);
  const sources = topChunks.map((c) => ({
    page: c.page_number,
    content: c.content.substring(0, 160) + (c.content.length > 160 ? '…' : ''),
    documentId: c.document_id,
  }));

  const primaryContent = topChunks[0].content;
  const secondary = topChunks.slice(1);

  let content = '';

  // Financial / numeric questions
  if (/revenue|profit|margin|cost|expenses?|income|cash|earnings?|ebitda|eps|guidance|growth|percent|million|billion|\$/.test(q)) {
    const numSentences = primaryContent.split('. ').filter((s) => /\d/.test(s));
    content = `Here are the relevant figures from the document:\n\n${numSentences.join('. ') || primaryContent}`;
    if (secondary.length) {
      const extra = secondary[0].content.split('. ').filter((s) => /\d/.test(s)).slice(0, 2).join('. ');
      if (extra) content += `\n\n${extra}`;
    }

  // Timeline / date questions
  } else if (/when|date|timeline|schedule|launch|release|quarter|q[1-4]|20\d\d/.test(q)) {
    const dateSentences = primaryContent.split('. ').filter((s) =>
      /Q[1-4]|20\d\d|January|February|March|April|May|June|July|August|September|October|November|December|week|month|year/.test(s)
    );
    content = `Based on the document timeline:\n\n${dateSentences.join('. ') || primaryContent}`;

  // Summary questions
  } else if (/summar|overview|brief|highlight|key|main|what is|what are/.test(q)) {
    content = `Here's a summary of the relevant section:\n\n${primaryContent}`;
    if (secondary.length) {
      content += `\n\n**Additional context:**\n${secondary[0].content.substring(0, 350)}${secondary[0].content.length > 350 ? '…' : ''}`;
    }

  // Policy / how-to questions
  } else if (/how|policy|procedure|process|step|rule|requirement|eligible|allow/.test(q)) {
    content = `According to the document:\n\n${primaryContent}`;
    if (secondary.length) {
      content += `\n\n${secondary[0].content.substring(0, 300)}${secondary[0].content.length > 300 ? '…' : ''}`;
    }

  // Default
  } else {
    content = `Based on the document, here's the relevant information:\n\n${primaryContent}`;
    if (secondary.length) {
      content += `\n\n${secondary[0].content.substring(0, 300)}${secondary[0].content.length > 300 ? '…' : ''}`;
    }
  }

  content += `\n\n*Sources: ${sources.map((s) => `p.${s.page}`).join(', ')}*`;

  return { content, sources };
}

module.exports = router;
