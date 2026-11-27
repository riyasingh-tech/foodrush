import { Router } from 'express';
import * as c from '../controllers/restaurantController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.get('/', c.listRestaurants);
router.get('/cuisines', c.listCuisines);

// owner (must stay above '/:id')
router.get('/me', protect, authorize('owner'), c.myRestaurant);
router.post('/', protect, authorize('owner'), c.createRestaurant);
router.post('/me/menu', protect, authorize('owner'), c.addMenuItem);
router.put('/me/menu/:itemId', protect, authorize('owner'), c.updateMenuItem);
router.delete('/me/menu/:itemId', protect, authorize('owner'), c.deleteMenuItem);

// admin
router.get('/admin/all', protect, authorize('admin'), c.adminList);
router.patch('/:id/active', protect, authorize('admin'), c.toggleActive);
router.delete('/:id', protect, authorize('admin'), c.removeRestaurant);

router.get('/:id', c.getRestaurant);
export default router;
