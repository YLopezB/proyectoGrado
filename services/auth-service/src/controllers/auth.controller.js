import * as authService from '../services/auth.service.js';

export const login = async (req, res) => {
  res.json(await authService.login(req.body || {}));
};

export const me = async (req, res) => {
  res.json({ user: await authService.currentUser(req.user) });
};

export const changePassword = async (req, res) => {
  res.json(await authService.changePassword(req.user, req.body || {}));
};
