import * as positionService from '../services/position.service.js';

export const list = async (req, res) => {
  res.json(await positionService.list(req.query));
};

export const create = async (req, res) => {
  res.status(201).json(await positionService.create(req.body || {}));
};

export const update = async (req, res) => {
  res.json(await positionService.update(Number(req.params.id), req.body || {}));
};

export const remove = async (req, res) => {
  await positionService.remove(req.params.id);
  res.status(204).end();
};
