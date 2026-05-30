import { Router } from "express";
import { GroupsController } from "../controllers/groups.controller.js";
import { ExpensesController } from "../controllers/expenses.controller.js";
import { asyncHandler } from "../middlewares/async-handler.js";
import { validate } from "../middlewares/validate.js";
import {
  createExpenseSchema,
  deleteExpenseSchema,
  groupBalancesSchema,
  listExpensesSchema,
} from "../schemas/expenses.schema.js";
import {
  addMemberSchema,
  addMemberWithUserSchema,
  createGroupSchema,
  groupIdParamSchema,
  removeMemberSchema,
} from "../schemas/groups.schema.js";

const router = Router();
const controller = new GroupsController();
const expensesController = new ExpensesController();

router.post("/", validate(createGroupSchema), asyncHandler(controller.create));
router.get("/", asyncHandler(controller.list));
router.get(
  "/:id",
  validate(groupIdParamSchema),
  asyncHandler(controller.getById)
);
router.post(
  "/:id/members/with-user",
  validate(addMemberWithUserSchema),
  asyncHandler(controller.addMemberWithUser)
);
router.post(
  "/:id/members",
  validate(addMemberSchema),
  asyncHandler(controller.addMember)
);
router.delete(
  "/:id/members/:userId",
  validate(removeMemberSchema),
  asyncHandler(controller.removeMember)
);
router.get(
  "/:id/balances",
  validate(groupBalancesSchema),
  asyncHandler(expensesController.getBalances)
);
router.get(
  "/:id/expenses",
  validate(listExpensesSchema),
  asyncHandler(expensesController.list)
);
router.post(
  "/:id/expenses",
  validate(createExpenseSchema),
  asyncHandler(expensesController.create)
);
router.delete(
  "/:id/expenses/:expenseId",
  validate(deleteExpenseSchema),
  asyncHandler(expensesController.remove)
);

export default router;
