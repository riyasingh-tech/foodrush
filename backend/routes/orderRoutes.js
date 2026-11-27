import { Router } from 'express';
import * as c from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.post('/', authorize('customer'), c.placeOrder);
router.get('/mine', authorize('customer'), c.myOrders);
router.get('/restaurant', authorize('owner'), c.restaurantOrders);
router.get('/analytics', authorize('owner'), c.analytics);
router.patch('/:id/status', authorize('owner'), c.updateStatus);
router.patch('/:id/rating', authorize('customer'), c.rateOrder);
export default router;
