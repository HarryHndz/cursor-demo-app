import { Router } from "express";
import { UsersController } from "../controllers/users.controller.js";
import { asyncHandler } from "../middlewares/async-handler.js";
import { validate } from "../middlewares/validate.js";
import {
  createUserSchema,
  userIdParamSchema,
} from "../schemas/users.schema.js";

const router = Router();
const controller = new UsersController();

router.post("/", validate(createUserSchema), asyncHandler(controller.create));
router.get("/", asyncHandler(controller.list));
router.get(
  "/:id",
  validate(userIdParamSchema),
  asyncHandler(controller.getById)
);
router.delete(
  "/:id",
  validate(userIdParamSchema),
  asyncHandler(controller.delete)
);

export default router;
