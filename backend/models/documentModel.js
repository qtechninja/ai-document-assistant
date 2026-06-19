function getAll(db, userId) {
  return db.prepare(
    'SELECT * FROM documents WHERE user_id = ? ORDER BY created_at DESC'
  ).all(userId);
}

function getById(db, id, userId) {
  return db.prepare(
    'SELECT * FROM documents WHERE id = ? AND user_id = ?'
  ).get(id, userId);
}

function getByIdAdmin(db, id) {
  return db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
}

function create(db, { userId, filename, fileSize, status, pageCount }) {
  return db.prepare(
    'INSERT INTO documents (user_id, filename, file_size, status, page_count) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, filename, fileSize, status || 'processing', pageCount || 0);
}

function update(db, id, { status, pageCount }) {
  return db.prepare(
    'UPDATE documents SET status = ?, page_count = ? WHERE id = ?'
  ).run(status, pageCount, id);
}

function remove(db, id, userId) {
  return db.prepare(
    'DELETE FROM documents WHERE id = ? AND user_id = ?'
  ).run(id, userId);
}

module.exports = { getAll, getById, getByIdAdmin, create, update, remove };
