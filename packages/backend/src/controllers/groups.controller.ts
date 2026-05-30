import type { Request, Response } from "express";
import { apiResponse } from "../utils/api-response.js";
import { paramString } from "../utils/params.js";
import { GroupsService } from "../services/groups.service.js";
import type {
  AddMemberDto,
  AddMemberWithUserDto,
  CreateGroupDto,
} from "../schemas/groups.schema.js";

export class GroupsController {
  private readonly service = new GroupsService();

  /**
   * Crear grupo
   * @route POST /api/groups
   */
  create = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateGroupDto;
    const group = await this.service.create(body);
    const { statusCode, body: responseBody } = apiResponse.success(
      group,
      "Grupo creado correctamente",
      201
    );
    res.status(statusCode).json(responseBody);
  };

  /**
   * Listar grupos con conteo de miembros
   * @route GET /api/groups
   */
  list = async (_req: Request, res: Response): Promise<void> => {
    const groups = await this.service.list();
    const { statusCode, body } = apiResponse.success(
      groups,
      "Grupos obtenidos correctamente"
    );
    res.status(statusCode).json(body);
  };

  /**
   * Detalle de grupo con miembros
   * @route GET /api/groups/:id
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    const group = await this.service.getById(paramString(req.params.id));
    const { statusCode, body } = apiResponse.success(
      group,
      "Grupo obtenido correctamente"
    );
    res.status(statusCode).json(body);
  };

  /**
   * Agregar miembro existente al grupo
   * @route POST /api/groups/:id/members
   */
  addMember = async (req: Request, res: Response): Promise<void> => {
    const membership = await this.service.addMember(
      paramString(req.params.id),
      req.body as AddMemberDto
    );
    const { statusCode, body } = apiResponse.success(
      membership,
      "Miembro agregado al grupo",
      201
    );
    res.status(statusCode).json(body);
  };

  /**
   * Quitar miembro del grupo
   * @route DELETE /api/groups/:id/members/:userId
   */
  removeMember = async (req: Request, res: Response): Promise<void> => {
    await this.service.removeMember(
      paramString(req.params.id),
      paramString(req.params.userId)
    );
    res.status(204).send();
  };

  /**
   * Crear usuario y agregarlo al grupo
   * @route POST /api/groups/:id/members/with-user
   */
  addMemberWithUser = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.addMemberWithUser(
      paramString(req.params.id),
      req.body as AddMemberWithUserDto
    );
    const { statusCode, body } = apiResponse.success(
      result,
      "Usuario creado y agregado al grupo",
      201
    );
    res.status(statusCode).json(body);
  };
}
