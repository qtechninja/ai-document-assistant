function createMany(db, chunks) {
  const insert = db.prepare(
    'INSERT INTO document_chunks (document_id, content, page_number, chunk_index) VALUES (?, ?, ?, ?)'
  );
  const insertAll = db.transaction((items) => {
    for (const c of items) {
      insert.run(c.documentId, c.content, c.pageNumber, c.chunkIndex);
    }
  });
  insertAll(chunks);
}

function search(db, documentId, query) {
  const words = query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  if (!words.length) return [];

  const conditions = words.map(() => 'LOWER(dc.content) LIKE ?').join(' OR ');
  const likeParams = words.map((w) => `%${w}%`);

  if (documentId) {
    const sql = `
      SELECT dc.*
      FROM document_chunks dc
      WHERE dc.document_id = ? AND (${conditions})
      ORDER BY dc.page_number
      LIMIT 6
    `;
    return db.prepare(sql).all(documentId, ...likeParams);
  }

  const sql = `
    SELECT dc.*, d.filename
    FROM document_chunks dc
    JOIN documents d ON dc.document_id = d.id
    WHERE (${conditions})
    ORDER BY dc.page_number
    LIMIT 10
  `;
  return db.prepare(sql).all(...likeParams);
}

function getByDocumentId(db, documentId) {
  return db.prepare(
    'SELECT * FROM document_chunks WHERE document_id = ? ORDER BY chunk_index'
  ).all(documentId);
}

module.exports = { createMany, search, getByDocumentId };
