import * as postService from '../services/post.service.js';

export const list = async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
  res.json(await postService.list(req.user, { limit, before: req.query.before }));
};

export const get = async (req, res) => {
  res.json(await postService.findVisibleOrFail(req.user, req.params.id));
};

export const create = async (req, res) => {
  res.status(201).json(await postService.create(req.user, req.body || {}));
};

export const update = async (req, res) => {
  res.json(await postService.update(req.user, req.params.id, req.body || {}));
};

export const remove = async (req, res) => {
  await postService.remove(req.params.id);
  res.status(204).end();
};

export const toggleLike = async (req, res) => {
  res.json(await postService.toggleLike(req.user, req.params.id));
};
