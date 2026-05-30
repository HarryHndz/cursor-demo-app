import type { Request, Response } from "express";
import { apiResponse } from "../utils/api-response.js";
import { paramString } from "../utils/params.js";
import { UsersService } from "../services/users.service.js";
import type { CreateUserDto } from "../schemas/users.schema.js";

export class UsersController {
  private readonly service = new UsersService();

  /**
   * Crear usuario
   * @route POST /api/users
   */
  create = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateUserDto;
    const user = await this.service.create(body);
    const { statusCode, body: responseBody } = apiResponse.success(
      user,
      "Usuario creado correctamente",
      201
    );
    res.status(statusCode).json(responseBody);
  };

  /**
   * Listar usuarios con conteo de membresías
   * @route GET /api/users
   */
  list = async (_req: Request, res: Response): Promise<void> => {
    const users = await this.service.list();
    const { statusCode, body } = apiResponse.success(
      users,
      "Usuarios obtenidos correctamente"
    );
    res.status(statusCode).json(body);
  };

  /**
   * Obtener usuario por id con sus grupos
   * @route GET /api/users/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    const user = await this.service.getById(paramString(req.params.id));
    const { statusCode, body } = apiResponse.success(
      user,
      "Usuario obtenido correctamente"
    );
    res.status(statusCode).json(body);
  };

  /**
   * Eliminar usuario (solo sin membresías)
   * @route DELETE /api/users/:id
   */
  delete = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(paramString(req.params.id));
    res.status(204).send();
  };
}
