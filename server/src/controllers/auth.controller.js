import { AVATARS } from '../config/avatars.js';
import {
  registerUser,
  loginUser,
  getUserProfileById,
  getPublicProfileByUsername,
  updateUserProfile,
} from '../services/auth.service.js';

export async function register(req, res, next) {
  try {
    const result = await registerUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await getUserProfileById(req.userId);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const user = await updateUserProfile(req.userId, req.body);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProfile(req, res, next) {
  try {
    const user = await getPublicProfileByUsername(req.params.username, req.userId);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export function listAvatars(_req, res) {
  res.status(200).json({ avatars: AVATARS });
}
