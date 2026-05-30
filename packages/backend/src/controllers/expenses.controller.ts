import type { Request, Response } from "express";
import { apiResponse } from "../utils/api-response.js";
import { paramString } from "../utils/params.js";
import { ExpensesService } from "../services/expenses.service.js";
import type { CreateExpenseDto } from "../schemas/expenses.schema.js";

export class ExpensesController {
  private readonly service = new ExpensesService();

  /**
   * Crear gasto en un grupo
   * @route POST /api/groups/:id/expenses
   */
  create = async (req: Request, res: Response): Promise<void> => {
    const expense = await this.service.create(
      paramString(req.params.id),
      req.body as CreateExpenseDto
    );
    const { statusCode, body } = apiResponse.success(
      expense,
      "Gasto creado correctamente",
      201
    );
    res.status(statusCode).json(body);
  };

  /**
   * Listar gastos de un grupo
   * @route GET /api/groups/:id/expenses
   */
  list = async (req: Request, res: Response): Promise<void> => {
    const expenses = await this.service.list(paramString(req.params.id));
    const { statusCode, body } = apiResponse.success(
      expenses,
      "Gastos obtenidos correctamente"
    );
    res.status(statusCode).json(body);
  };

  /**
   * Eliminar un gasto
   * @route DELETE /api/groups/:id/expenses/:expenseId
   */
  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.remove(
      paramString(req.params.id),
      paramString(req.params.expenseId)
    );
    res.status(204).send();
  };

  /**
   * Calcular balances simplificados del grupo
   * @route GET /api/groups/:id/balances
   */
  getBalances = async (req: Request, res: Response): Promise<void> => {
    const balances = await this.service.getBalances(paramString(req.params.id));
    const { statusCode, body } = apiResponse.success(
      balances,
      "Balances calculados correctamente"
    );
    res.status(statusCode).json(body);
  };
}
