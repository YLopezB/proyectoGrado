import express from 'express';
import { asyncHandler } from '../../../shared/errors.js';
import { authenticate, requirePerm } from '../../../shared/auth.js';
import * as postController from '../controllers/post.controller.js';
import * as commentController from '../controllers/comment.controller.js';

const router = express.Router();

router.use(authenticate());

/* -------------------------------- Publicaciones -------------------------------- */
router.get('/', asyncHandler(postController.list));
router.get('/:id(\\d+)', asyncHandler(postController.get));
router.post('/', requirePerm('posts'), asyncHandler(postController.create));
router.put('/:id(\\d+)', requirePerm('posts'), asyncHandler(postController.update));
router.delete('/:id(\\d+)', requirePerm('posts'), asyncHandler(postController.remove));
router.post('/:id(\\d+)/like', asyncHandler(postController.toggleLike));

/* -------------------------------- Comentarios -------------------------------- */
router.post('/:id(\\d+)/comments', asyncHandler(commentController.create));
// Borrar un comentario: su autor o quien modera (permiso "posts")
router.delete('/comments/:cid(\\d+)', asyncHandler(commentController.remove));
router.post('/comments/:cid(\\d+)/like', asyncHandler(commentController.toggleLike));

export default router;
