import * as commentService from '../services/comment.service.js';

export const create = async (req, res) => {
  res.status(201).json(await commentService.create(req.user, req.params.id, req.body?.body));
};

export const remove = async (req, res) => {
  await commentService.remove(req.user, req.params.cid);
  res.status(204).end();
};

export const toggleLike = async (req, res) => {
  res.json(await commentService.toggleLike(req.user, req.params.cid));
};
