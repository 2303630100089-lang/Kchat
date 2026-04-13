import express from 'express';
import settingsController from '../controllers/settingsController.js';
import adminController from '../controllers/adminController.js';

const router = express.Router();

const isAdmin = (req, res, next) => {
  const role = req.headers['x-user-role'];
  if (role === 'admin' || role === 'moderator') {
    next();
  } else {
    res.status(403).json({ error: 'Forbidden: Admin access required' });
  }
};

const isOwner = (req, res, next) => {
  const reqUserId = req.headers['x-user-id'];
  if (reqUserId === req.params.userId) {
    next();
  } else {
    res.status(403).json({ error: 'Forbidden: You can only modify your own settings' });
  }
};

// User Settings
router.get('/:userId', isOwner, settingsController.getSettings);
router.patch('/:userId/:section', isOwner, settingsController.updateSection);
router.post('/:userId/privacy/block', isOwner, settingsController.blockUser);
router.post('/:userId/security/logout-all', isOwner, settingsController.clearSessions);

// Global Admin Config
router.get('/admin/config', isAdmin, adminController.getConfig);
router.patch('/admin/config', isAdmin, adminController.updateConfig);

export default router;
