import * as folderService from '../services/folder.service.js';

export const tree = async (req, res) => {
  res.json(await folderService.tree());
};
