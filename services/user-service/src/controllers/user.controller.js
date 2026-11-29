import * as userService from '../services/user.service.js';

export const directory = async (req, res) => {
  res.json(await userService.directory());
};

export const getProfile = async (req, res) => {
  res.json(await userService.get(req.user.id));
};

export const updateProfile = async (req, res) => {
  res.json(await userService.updateProfile(req.user.id, req.body || {}));
};

export const stats = async (req, res) => {
  res.json(await userService.stats());
};

export const list = async (req, res) => {
  res.json(await userService.list(req.query));
};

export const get = async (req, res) => {
  res.json(await userService.getOrFail(req.params.id));
};

export const create = async (req, res) => {
  res.status(201).json(await userService.create(req.body || {}));
};

export const update = async (req, res) => {
  res.json(await userService.update(req.params.id, req.body || {}));
};

export const updateAccess = async (req, res) => {
  res.json(await userService.updateAccess(req.params.id, req.body || {}));
};

export const resetPassword = async (req, res) => {
  res.json(await userService.resetPassword(req.params.id));
};

export const remove = async (req, res) => {
  await userService.remove(req.params.id);
  res.status(204).end();
};
