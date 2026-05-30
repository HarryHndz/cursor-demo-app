---
name: nodejs-backend
description: >
  Convenciones y patrones para desarrollo backend con Node.js, Express
  y TypeScript. Usar cuando se implemente, modifique, pruebe o revise
  código del servidor: endpoints, middlewares, servicios, validación,
  manejo de errores, estructura de proyecto o configuración del entorno.
---

# Node.js + Express + TypeScript — Convenciones del proyecto

Esta skill define las convenciones técnicas que todo código backend de
este proyecto debe seguir. Cualquier agente o sub-agente que trabaje
con el backend debe leer y respetar estas reglas.

---

## Stack técnico

| Componente       | Tecnología                   |
|------------------|------------------------------|
| Runtime          | Node.js v18+                 |
| Framework        | Express.js                   |
| Lenguaje         | TypeScript (strict: true)    |
| Validación       | Zod                          |
| Variables de env | dotenv + validación con Zod  |
| Package manager  | npm                          |

---

## Estructura de carpetas

```
proyecto/
├── src/
│   ├── server.ts                    # Punto de entrada. Configura Express,
│   │                                # registra middlewares y arranca el servidor.
│   ├── app.ts                       # Crea y exporta la instancia de Express
│   │                                # (separado de server.ts para testing).
│   ├── config/
│   │   └── env.ts                   # Variables de entorno validadas con Zod.
│   │                                # Exporta un objeto tipado, nunca process.env directo.
│   ├── routes/
│   │   ├── index.ts                 # Router principal. Importa y monta
│   │   │                            # todos los routers de recursos.
│   │   └── [recurso].routes.ts      # Un archivo por recurso REST.
│   │                                # Ejemplo: expenses.routes.ts
│   ├── controllers/
│   │   └── [recurso].controller.ts  # Maneja request/response HTTP.
│   │                                # Parsea entrada, llama al service,
│   │                                # devuelve respuesta formateada.
│   ├── services/
│   │   └── [recurso].service.ts     # Lógica de negocio pura.
│   │                                # Sin dependencias de Express (ni req, ni res).
│   │                                # Recibe datos tipados, retorna datos tipados.
│   ├── schemas/
│   │   └── [recurso].schema.ts      # Schemas Zod para validar body, params, query.
│   │                                # Un archivo por recurso.
│   ├── middlewares/
│   │   ├── error-handler.ts         # Middleware global de errores.
│   │   │                            # Siempre registrado como último middleware.
│   │   ├── validate.ts              # Middleware genérico que recibe un schema Zod
│   │   │                            # y valida la request automáticamente.
│   │   └── async-handler.ts         # Wrapper para capturar errores en handlers async
│   │                                # sin repetir try/catch en cada controller.
│   ├── types/
│   │   └── index.ts                 # Interfaces y tipos compartidos.
│   │                                # DTOs, entidades, tipos de respuesta.
│   └── utils/
│       └── api-response.ts          # Helpers para formatear respuestas JSON
│                                    # de forma consistente (éxito y error).
├── tsconfig.json
├── package.json
└── .env.example                     # Plantilla de variables de entorno documentada.
```

---

## Convenciones de nombrado

| Elemento               | Formato              | Ejemplo                          |
|------------------------|----------------------|----------------------------------|
| Archivos               | kebab-case           | expense-report.routes.ts         |
| Interfaces / Types     | PascalCase           | CreateExpenseDto, ExpenseEntity  |
| DTOs de entrada        | PascalCase + Dto     | CreateExpenseDto, UpdateExpenseDto|
| DTOs de respuesta      | PascalCase + Response| ExpenseResponse, BalanceResponse |
| Variables y funciones  | camelCase            | calculateBalances, totalAmount   |
| Constantes de entorno  | UPPER_SNAKE_CASE     | DATABASE_URL, PORT               |
| Rutas de API           | kebab-case, plural   | /api/expense-reports             |
| Schemas Zod            | camelCase + Schema   | createExpenseSchema              |

---

## Reglas de TypeScript

- **Modo estricto obligatorio.** `strict: true` en tsconfig.json.
- **Nunca `any`.** Usa `unknown` con type narrowing cuando el tipo no sea predecible.
- **Interfaces explícitas** para todo lo que cruce fronteras: request bodies, responses,
  parámetros de servicios, retornos de servicios.
- **Usa `as const`** para literales de configuración y enums simples.
- **Exporta los tipos** que otros módulos necesiten. No uses `export default` para tipos.
- **No uses enums de TypeScript.** Prefiere union types o `as const` objects.

```typescript
// ✅ Correcto
type PaymentStatus = "pending" | "completed" | "failed";

// ❌ Evitar
enum PaymentStatus {
  Pending = "pending",
  Completed = "completed",
  Failed = "failed",
}
```

---

## Patrón de separación por capas

### Route → Controller → Service

```
Request HTTP
  │
  ▼
Route          Define método + ruta + middlewares (validación)
  │
  ▼
Controller     Extrae datos de req (body, params, query)
  │             Llama al service con datos tipados
  │             Formatea la respuesta con apiResponse helper
  ▼
Service        Lógica de negocio pura
               Recibe y retorna tipos de TypeScript
               Sin req, res, ni dependencias de Express
```

**Regla fundamental:** un controller nunca contiene lógica de negocio.
Un service nunca importa nada de Express. Esta separación permite
testear la lógica de negocio sin levantar un servidor HTTP.

---

## Formato de respuesta API

Todas las respuestas deben seguir este formato. Crea un helper en
`src/utils/api-response.ts`:

```typescript
// Respuesta exitosa
interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

// Respuesta con error
interface ApiErrorResponse {
  success: false;
  error: {
    code: string;       // Código legible por máquina: VALIDATION_ERROR, NOT_FOUND, etc.
    message: string;    // Descripción para el desarrollador
    details?: unknown;  // Opcional: detalles de validación Zod, campos faltantes, etc.
  };
}

// Helper
export const apiResponse = {
  success: <T>(data: T, message: string, statusCode = 200) => ({
    statusCode,
    body: { success: true as const, data, message },
  }),

  error: (code: string, message: string, statusCode: number, details?: unknown) => ({
    statusCode,
    body: { success: false as const, error: { code, message, details } },
  }),
};
```

---

## Validación con Zod

Define un schema por cada endpoint que reciba datos. Usa el middleware
genérico `validate.ts` para aplicarlos automáticamente.

### Schema de ejemplo

```typescript
import { z } from "zod";

export const createExpenseSchema = z.object({
  body: z.object({
    description: z.string()
      .min(1, "La descripción es obligatoria")
      .max(200, "La descripción no puede exceder 200 caracteres"),
    amount: z.number()
      .positive("El monto debe ser mayor a cero"),
    paidBy: z.string()
      .min(1, "Debe indicar quién pagó"),
    participants: z.array(z.string())
      .min(2, "Debe haber al menos 2 participantes"),
  }),
});

export type CreateExpenseDto = z.infer<typeof createExpenseSchema>["body"];
```

### Middleware de validación genérico

```typescript
import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";

export const validate =
  (schema: AnyZodObject) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new AppError(
          400,
          "VALIDATION_ERROR",
          "Los datos enviados no son válidos",
          error.errors.map((e) => ({
            field: e.path.join("."),
            message: e.message,
          }))
        ));
      } else {
        next(error);
      }
    }
  };
```

### Uso en rutas

```typescript
import { Router } from "express";
import { validate } from "../middlewares/validate";
import { createExpenseSchema } from "../schemas/expenses.schema";
import { ExpensesController } from "../controllers/expenses.controller";

const router = Router();
const controller = new ExpensesController();

router.post("/", validate(createExpenseSchema), controller.create);
router.get("/", controller.list);

export default router;
```

---

## Manejo de errores

### Clase AppError

```typescript
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}
```

### Middleware global de errores

Registrar como el **último** middleware en `app.ts`:

```typescript
import { Request, Response, NextFunction } from "express";
import { AppError } from "../types";

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  // Error no manejado
  console.error("Error no manejado:", err);
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "Ocurrió un error interno del servidor",
    },
  });
};
```

### Wrapper para handlers async

Para evitar repetir try/catch en cada controller:

```typescript
import { Request, Response, NextFunction } from "express";

type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

export const asyncHandler =
  (fn: AsyncHandler) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
```

### Códigos HTTP

| Código | Cuándo usarlo                                          |
|--------|--------------------------------------------------------|
| 200    | Recurso obtenido o actualizado exitosamente            |
| 201    | Recurso creado exitosamente                            |
| 204    | Operación exitosa sin contenido (DELETE)               |
| 400    | Datos inválidos o malformados (validación Zod)         |
| 401    | No autenticado                                         |
| 403    | Autenticado pero sin permisos                          |
| 404    | Recurso no encontrado                                  |
| 409    | Conflicto de estado (duplicado, ya procesado)          |
| 422    | Datos válidos sintácticamente pero no semánticamente    |
| 500    | Error no manejado del servidor                         |

---

## Variables de entorno

Nunca uses `process.env` directamente en el código. Crea un archivo
`src/config/env.ts` que valide y exporte las variables tipadas:

```typescript
import { z } from "zod";
import "dotenv/config";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3001),
  // Agrega más variables según necesites
});

export const env = envSchema.parse(process.env);
```

Incluye siempre un `.env.example` documentado en el repositorio.

---

## Configuración de Express (app.ts)

```typescript
import express from "express";
import cors from "cors";
import { routes } from "./routes";
import { errorHandler } from "./middlewares/error-handler";

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());

// Rutas
app.use("/api", routes);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Manejo global de errores (siempre al final)
app.use(errorHandler);

export { app };
```

---

## Documentación de endpoints

Cada handler de controller debe tener un bloque JSDoc:

```typescript
/**
 * Crear un nuevo gasto compartido
 *
 * @route   POST /api/expenses
 * @body    { description: string, amount: number, paidBy: string, participants: string[] }
 * @returns { success: true, data: ExpenseResponse, message: string }
 * @throws  400 - Datos de entrada inválidos
 * @throws  500 - Error interno del servidor
 */
```

---

## Checklist antes de dar por terminado

- [ ] Cada endpoint tiene schema Zod de validación
- [ ] Cada controller delega al service (sin lógica directa)
- [ ] Cada service es independiente de Express
- [ ] El error handler global está registrado como último middleware
- [ ] No hay secretos hardcodeados en el código
- [ ] Los tipos están exportados y son explícitos
- [ ] Cada endpoint tiene documentación JSDoc
- [ ] El servidor arranca sin errores con `npx ts-node src/server.ts`
