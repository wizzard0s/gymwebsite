import express from 'express';
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  loginUser
} from '../controllers/userController.js';

const router = express.Router();

// Authentication
router.post('/login', loginUser);       // LOGIN user

// User routes
router.get('/', getAllUsers);           // GET all users
router.get('/:id', getUserById);        // GET user by ID
router.post('/', createUser);           // CREATE new user
router.put('/:id', updateUser);         // UPDATE user
router.delete('/:id', deleteUser);      // DELETE user

export default router;
