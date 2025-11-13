import { DEFAULT_MANUAL_CONTENT } from '../constants/manualTemplate.js';

export const getSystemManual = (_req, res) => {
  res.json({
    contentMarkdown: DEFAULT_MANUAL_CONTENT,
    updatedAt: null,
    lastEditedBy: null
  });
};
