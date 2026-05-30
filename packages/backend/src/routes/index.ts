import { Router } from "express";
import groupsRoutes from "./groups.routes.js";
import usersRoutes from "./users.routes.js";

const router = Router();

router.use("/users", usersRoutes);
router.use("/groups", groupsRoutes);

export { router as routes };
