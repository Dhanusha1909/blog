import { Router } from 'express';
import { query, fail } from './db.js';
import { requireAuth } from './auth.js';

export const postRoutes = Router();
const text = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) throw fail(400, `${label} is required`);
  return value.trim();
};
const checkId = (req, res, next, value) =>
  next(/^\d{1,9}$/.test(value) ? undefined : fail(404, 'Not found'));
postRoutes.param('id', checkId);
postRoutes.param('commentId', checkId);

const SELECT = 'SELECT p.*, u.name AS author FROM posts p JOIN users u ON u.id=p.user_id';

postRoutes.get('/', async (req, res) => {
  res.json(await query(`${SELECT} ORDER BY p.id DESC`));
});
postRoutes.get('/:id', async (req, res) => {
  const [post] = await query(`${SELECT} WHERE p.id=$1`, [req.params.id]);
  if (!post) throw fail(404, 'Post not found');
  post.comments = await query(
    `SELECT c.*, u.name AS author FROM comments c JOIN users u ON u.id=c.user_id
     WHERE post_id=$1 ORDER BY c.id`, [post.id]);
  res.json(post);
});
postRoutes.post('/', requireAuth, async (req, res) => {
  const { title, body } = req.body ?? {};
  const [post] = await query('INSERT INTO posts (user_id,title,body) VALUES ($1,$2,$3) RETURNING *',
    [req.user.id, text(title, 'Title'), text(body, 'Content')]);
  res.status(201).json(post);
});
// Only the author can edit or delete: user_id is part of the WHERE clause
postRoutes.put('/:id', requireAuth, async (req, res) => {
  const { title, body } = req.body ?? {};
  const [post] = await query('UPDATE posts SET title=$1, body=$2 WHERE id=$3 AND user_id=$4 RETURNING *',
    [text(title, 'Title'), text(body, 'Content'), req.params.id, req.user.id]);
  if (!post) throw fail(403, 'You can only edit your own posts');
  res.json(post);
});
postRoutes.delete('/:id', requireAuth, async (req, res) => {
  const [post] = await query('DELETE FROM posts WHERE id=$1 AND user_id=$2 RETURNING id',
    [req.params.id, req.user.id]);
  if (!post) throw fail(403, 'You can only delete your own posts');
  res.status(204).end();
});
postRoutes.post('/:id/comments', requireAuth, async (req, res) => {
  const body = text(req.body?.body, 'Comment');
  const [comment] = await query(
    `INSERT INTO comments (post_id,user_id,body)
     SELECT id,$2,$3 FROM posts WHERE id=$1 RETURNING *`, [req.params.id, req.user.id, body]);
  if (!comment) throw fail(404, 'Post not found');
  res.status(201).json(comment);
});
// Comment author or post author can delete a comment
postRoutes.delete('/:id/comments/:commentId', requireAuth, async (req, res) => {
  const [gone] = await query(
    `DELETE FROM comments c USING posts p
     WHERE c.id=$1 AND c.post_id=$2 AND p.id=c.post_id AND (c.user_id=$3 OR p.user_id=$3)
     RETURNING c.id`, [req.params.commentId, req.params.id, req.user.id]);
  if (!gone) throw fail(403, 'You cannot delete this comment');
  res.status(204).end();
});
