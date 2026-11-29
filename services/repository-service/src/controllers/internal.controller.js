import * as fileService from '../services/file.service.js';

export const deleteUserFiles = async (req, res) => {
  res.json({ deleted: await fileService.deletePersonalFiles(Number(req.params.id)) });
};
