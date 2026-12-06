import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  accountDeletionSchema,
  passwordChangeSchema,
  profileUpdateSchema,
} from '../validation/schemas.js';

/**
 * PATCH / (name, email, photo), PUT /password, DELETE / (account).
 * Every route acts on the signed-in user only.
 *
 * @param {{ profileService: ReturnType<import('../services/profileService.js').createProfileService>, authenticate: Function }} deps
 */
export function createProfileRouter({ profileService, authenticate }) {
  const router = Router();
  router.use(authenticate);

  router.patch('/', validate({ body: profileUpdateSchema }), async (req, res) => {
    res.json({ user: await profileService.updateProfile(req.user, req.valid.body) });
  });

  router.put('/password', validate({ body: passwordChangeSchema }), async (req, res) => {
    res.json(await profileService.changePassword(req.user, req.valid.body));
  });

  router.delete('/', validate({ body: accountDeletionSchema }), async (req, res) => {
    await profileService.deleteAccount(req.user, req.valid.body);
    res.status(204).end();
  });

  return router;
}
