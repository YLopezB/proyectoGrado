import * as chatService from '../services/chat.service.js';

export const conversations = async (req, res) => {
  res.json(await chatService.conversations(req.user.key));
};

export const messages = async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 300);
  res.json(await chatService.messages(req.user.key, String(req.query.with || ''), limit));
};

export const markRead = async (req, res) => {
  await chatService.markRead(req.user.key, String(req.body?.with || ''));
  res.status(204).end();
};
