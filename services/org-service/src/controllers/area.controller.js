import * as areaService from '../services/area.service.js';

export const list = async (req, res) => {
  res.json(await areaService.list(String(req.query.q || '').trim()));
};

export const get = async (req, res) => {
  res.json(await areaService.getOrFail(req.params.id));
};

export const create = async (req, res) => {
  res.status(201).json(await areaService.create(req.body || {}));
};

export const update = async (req, res) => {
  res.json(await areaService.update(Number(req.params.id), req.body || {}));
};

export const remove = async (req, res) => {
  await areaService.remove(req.params.id);
  res.status(204).end();
};
