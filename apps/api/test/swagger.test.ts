import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import type { OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import { HttpErrorResponseSchema } from "@tabula/contracts/http/errors";
import { afterEach, expect, it } from "vitest";

import { AppModule } from "../src/app.module.js";
import { setupSwagger } from "../src/common/swagger.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

const operations = [
  ["/api/health", "get", "204"],
  ["/api/auth/email-link", "post", "204"],
  ["/api/auth/email-link/verify", "post", "200"],
  ["/api/auth/refresh", "post", "204"],
  ["/api/auth/logout", "post", "204"],
  ["/api/auth/session", "get", "200"],
  ["/api/auth/profile", "patch", "200"],
  ["/api/workspaces", "get", "200"],
  ["/api/workspaces", "post", "201"],
  ["/api/workspaces/{id}", "patch", "200"],
  ["/api/workspaces/{id}", "delete", "204"],
  ["/api/workspaces/{workspaceId}/members", "get", "200"],
  ["/api/workspaces/{workspaceId}/boards", "get", "200"],
  ["/api/workspaces/{workspaceId}/boards", "post", "201"],
  ["/api/workspaces/{workspaceId}/boards/trash", "get", "200"],
  ["/api/workspaces/{workspaceId}/boards/{boardId}", "delete", "204"],
] as const;

let app: INestApplication | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

it("публикует Swagger UI и OpenAPI для действующих маршрутов API", async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();
  app = module.createNestApplication({ logger: false });
  app.setGlobalPrefix("api");
  setupSwagger(app);
  await app.listen(0, "127.0.0.1");

  const url = await app.getUrl();
  const health = await fetch(`${url}/api/health`);
  expect(health.status).toBe(204);
  expect(await health.text()).toBe("");

  const ui = await fetch(`${url}/api/docs`);
  expect(ui.status).toBe(200);
  expect(await ui.text()).toContain("swagger-ui-bundle.js");
  const script = await fetch(`${url}/api/docs/swagger-ui-bundle.js`);
  expect(script.ok).toBe(true);
  await script.arrayBuffer();

  const spec = await fetch(`${url}/api/openapi.json`);
  expect(spec.status).toBe(200);
  const { paths, components } = (await spec.json()) as OpenAPIObject;
  expect(Object.values(paths).flatMap(Object.keys)).toHaveLength(
    operations.length,
  );

  const withoutBody = expect.not.objectContaining({
    content: expect.anything(),
  });
  const withJsonSchema = expect.objectContaining({
    content: expect.objectContaining({
      "application/json": expect.objectContaining({
        schema: expect.anything(),
      }),
    }),
  });
  for (const [path, method, status] of operations) {
    const operation = paths[path]?.[method];
    expect(operation?.summary).toBeTruthy();
    const response = operation?.responses[status];
    expect(response).toBeDefined();
    expect(response).toEqual(status === "204" ? withoutBody : withJsonSchema);
    const errorResponses = Object.entries(operation?.responses ?? {}).filter(
      ([code]) => /^[45]\d{2}$/.test(code),
    );
    for (const [, errorResponse] of errorResponses) {
      expect(errorResponse).toEqual(withJsonSchema);
    }
  }

  for (const operation of [
    paths["/api/auth/email-link/verify"]?.post,
    paths["/api/auth/refresh"]?.post,
    paths["/api/auth/logout"]?.post,
    paths["/api/auth/profile"]?.patch,
  ]) {
    expect(operation?.description).toContain("APP_URL");
    expect(operation?.parameters).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Origin", in: "header" }),
      ]),
    );
  }

  const unauthenticated = await fetch(`${url}/api/auth/session`);
  expect(unauthenticated.status).toBe(401);
  expect(
    HttpErrorResponseSchema.parse(await unauthenticated.json()),
  ).toMatchObject({
    statusCode: 401,
    message: expect.any(String),
  });
  const invalidEmail = await fetch(`${url}/api/auth/email-link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  expect(invalidEmail.status).toBe(400);
  expect(
    HttpErrorResponseSchema.parse(await invalidEmail.json()),
  ).toMatchObject({
    statusCode: 400,
    message: [expect.any(String)],
  });

  expect(paths["/api/health"]?.get?.security).toBeUndefined();
  expect(components?.securitySchemes).toMatchObject({
    tabula_access: { type: "apiKey", in: "cookie", name: "tabula_access" },
    tabula_refresh: { type: "apiKey", in: "cookie", name: "tabula_refresh" },
  });
  expect(paths["/api/auth/refresh"]?.post).toMatchObject({
    security: [{ tabula_refresh: [] }],
    responses: { "204": { headers: { "Set-Cookie": {} } } },
  });
  expect(paths["/api/workspaces"]?.post).toMatchObject({
    security: [{ tabula_access: [] }],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            required: ["name"],
            properties: {
              name: { type: "string", minLength: 1, maxLength: 255 },
            },
          },
        },
      },
    },
    responses: {
      "201": {
        content: {
          "application/json": {
            schema: {
              properties: {
                id: { type: "string", format: "uuid" },
                created_at: { type: "string", format: "date-time" },
              },
            },
          },
        },
      },
    },
  });
  expect(
    paths["/api/workspaces/{workspaceId}/boards/{boardId}"]?.delete?.parameters,
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "workspaceId",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
      }),
      expect.objectContaining({
        name: "boardId",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
      }),
    ]),
  );
});
