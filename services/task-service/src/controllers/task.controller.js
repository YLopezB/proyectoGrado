import * as taskService from '../services/task.service.js';
import { scopeOf } from '../helpers/task.helper.js';

export const stats = async (req, res) => {
  res.json(await taskService.stats(req.user, scopeOf(req.query.scope)));
};

export const notifications = async (req, res) => {
  res.json(await taskService.notifications(req.user));
};

export const list = async (req, res) => {
  res.json(await taskService.list(req.user, req.query));
};

export const create = async (req, res) => {
  res.status(201).json(await taskService.create(req.user, req.body || {}));
};

export const complete = async (req, res) => {
  res.json(await taskService.complete(req.user, req.params.id, req.body || {}));
};

export const remove = async (req, res) => {
  await taskService.remove(req.user, req.params.id);
  res.status(204).end();
};
