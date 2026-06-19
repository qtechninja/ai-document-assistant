function create(db, { email, passwordHash }) {
  return db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, passwordHash);
}

function getByEmail(db, email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function getById(db, id) {
  return db.prepare('SELECT id, email, created_at FROM users WHERE id = ?').get(id);
}

module.exports = { create, getByEmail, getById };
