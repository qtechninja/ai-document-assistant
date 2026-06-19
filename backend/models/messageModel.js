function create(db, { userId, documentId, role, content, sources }) {
  return db.prepare(
    'INSERT INTO messages (user_id, document_id, role, content, sources) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, documentId || null, role, content, JSON.stringify(sources || []));
}

function getHistory(db, userId, documentId) {
  return db.prepare(
    'SELECT * FROM messages WHERE user_id = ? AND document_id = ? ORDER BY created_at ASC LIMIT 100'
  ).all(userId, documentId).map((m) => ({ ...m, sources: JSON.parse(m.sources || '[]') }));
}

function deleteByDocumentId(db, documentId) {
  return db.prepare('DELETE FROM messages WHERE document_id = ?').run(documentId);
}

module.exports = { create, getHistory, deleteByDocumentId };
