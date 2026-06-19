const express = require('express');
const authMiddleware = require('../middleware/auth');
const chunkModel = require('../models/chunkModel');

const router = express.Router();
router.use(authMiddleware);

// POST /api/search
router.post('/', (req, res) => {
  try {
    const { query, documentId } = req.body;

    if (!query || !query.trim()) {
      return res.status(400).json({ error: 'Search query is required' });
    }
    if (query.trim().length < 2) {
      return res.status(400).json({ error: 'Query must be at least 2 characters' });
    }

    const db = req.app.locals.db;
    const results = chunkModel.search(db, documentId || null, query.trim());

    res.json({
      data: results.map((r) => ({
        id: r.id,
        documentId: r.document_id,
        filename: r.filename || null,
        content: r.content,
        pageNumber: r.page_number,
        excerpt: r.content.substring(0, 280) + (r.content.length > 280 ? '…' : ''),
      })),
    });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

module.exports = router;
