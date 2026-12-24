import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { and, asc, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { db } from '../../db/client.js';
import { categories } from '../../db/schema/categories.js';
import { menuItems } from '../../db/schema/menu-items.js';
import { requireAdmin, requireAuth, hasValidOrigin } from '../auth/session.js';

const categorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
});

const menuItemSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  price: z.number().finite().min(0).max(9999999999.99),
  image: z.string().trim().max(500).nullable().optional(),
  isAvailable: z.boolean().optional(),
  allowDiscount: z.boolean().optional(),
  schemePercentage: z.number().finite().min(0).max(100).optional(),
});

function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function adminOnly(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<boolean> {
  if (!hasValidOrigin(request)) {
    await reply.code(403).send({
      error: 'INVALID_ORIGIN',
      message: 'Request origin is not allowed.',
    });
    return false;
  }

  return Boolean(await requireAdmin(request, reply));
}


export async function menuRoutes(app: FastifyInstance) {
  const uploadDirectory = path.resolve(process.cwd(), 'uploads/menu');

  app.post<{ Body: { data?: string; mimeType?: string } }>(
    '/api/v1/menu-images',
    { bodyLimit: 7 * 1024 * 1024 },
    async (request, reply) => {
      if (!await adminOnly(request, reply)) return;

      const { data, mimeType } = request.body ?? {};
      const extensions: Record<string, string> = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
      };

      if (!mimeType || !extensions[mimeType] || typeof data !== 'string') {
        return reply.code(400).send({
          error: 'INVALID_IMAGE',
          message: 'Upload a JPEG, PNG or WebP image.',
        });
      }

      const match = data.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (!match || match[1] !== mimeType) {
        return reply.code(400).send({
          error: 'INVALID_IMAGE',
          message: 'The image data is invalid.',
        });
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
        return reply.code(400).send({
          error: 'IMAGE_TOO_LARGE',
          message: 'Image size must be 5 MB or less.',
        });
      }

      const validSignature =
        (mimeType === 'image/jpeg' && buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) ||
        (mimeType === 'image/png' && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
        (mimeType === 'image/webp' && buffer.toString('ascii', 0, 4) === 'RIFF' &&
          buffer.toString('ascii', 8, 12) === 'WEBP');

      if (!validSignature) {
        return reply.code(400).send({
          error: 'INVALID_IMAGE',
          message: 'The file content does not match its image type.',
        });
      }

      await mkdir(uploadDirectory, { recursive: true });
      const filename = `${randomUUID()}${extensions[mimeType]}`;
      await writeFile(path.join(uploadDirectory, filename), buffer, { flag: 'wx' });

      return reply.code(201).send({
        image: `/api/v1/menu-images/${filename}`,
      });
    },
  );

  app.get<{ Params: { filename: string } }>(
    '/api/v1/menu-images/:filename',
    async (request, reply) => {
      const { filename } = request.params;

      if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename)) {
        return reply.code(404).send({ error: 'IMAGE_NOT_FOUND' });
      }

      try {
        const file = await readFile(path.join(uploadDirectory, filename));
        const contentType = filename.endsWith('.jpg')
          ? 'image/jpeg'
          : filename.endsWith('.png')
            ? 'image/png'
            : 'image/webp';

        return reply
          .header('Content-Type', contentType)
          .header('Cache-Control', 'public, max-age=31536000, immutable')
          .header('X-Content-Type-Options', 'nosniff')
          .send(file);
      } catch {
        return reply.code(404).send({ error: 'IMAGE_NOT_FOUND' });
      }
    },
  );

  app.get('/api/v1/categories', async (request, reply) => {
    const query = request.query as { includeInactive?: string };

    if (query.includeInactive === 'true') {
      if (!await requireAdmin(request, reply)) return;
      return db.select().from(categories).orderBy(asc(categories.name));
    }

    if (!await requireAuth(request, reply)) return;

    return db.select().from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.name));
  });

  app.post('/api/v1/categories', async (request, reply) => {
    if (!await adminOnly(request, reply)) return;

    const parsed = categorySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
      });
    }

    const [category] = await db.insert(categories).values({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      isActive: parsed.data.isActive ?? true,
    }).returning();

    return reply.code(201).send(category);
  });

  app.patch('/api/v1/categories/:id', async (request, reply) => {
    if (!await adminOnly(request, reply)) return;

    const id = parseId((request.params as { id: string }).id);
    if (!id) {
      return reply.code(400).send({ error: 'INVALID_ID' });
    }

    const parsed = categorySchema.partial().safeParse(request.body);
    if (!parsed.success || !Object.keys(parsed.data ?? {}).length) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        details: parsed.success ? undefined : parsed.error.flatten(),
      });
    }

    const [category] = await db.update(categories)
      .set(parsed.data)
      .where(eq(categories.id, id))
      .returning();

    if (!category) {
      return reply.code(404).send({ error: 'CATEGORY_NOT_FOUND' });
    }

    return category;
  });

  app.get('/api/v1/menu-items', async (request, reply) => {
    const query = request.query as {
      includeUnavailable?: string;
      categoryId?: string;
    };

    if (query.includeUnavailable === 'true') {
      if (!await requireAdmin(request, reply)) return;
    } else if (!await requireAuth(request, reply)) {
      return;
    }

    const rows = await db.select({
      id: menuItems.id,
      categoryId: menuItems.categoryId,
      categoryName: categories.name,
      name: menuItems.name,
      description: menuItems.description,
      price: menuItems.price,
      image: menuItems.image,
      isAvailable: menuItems.isAvailable,
      allowDiscount: menuItems.allowDiscount,
      schemePercentage: menuItems.schemePercentage,
    }).from(menuItems)
      .innerJoin(categories, eq(menuItems.categoryId, categories.id))
      .orderBy(asc(categories.name), asc(menuItems.name));

    const activeCategories = query.includeUnavailable === 'true'
      ? null
      : await db.select({ id: categories.id })
          .from(categories)
          .where(eq(categories.isActive, true));

    const activeCategoryIds = activeCategories
      ? new Set(activeCategories.map(category => category.id))
      : null;

    return rows.filter((item) =>
      (query.includeUnavailable === 'true' ||
        (item.isAvailable && activeCategoryIds?.has(item.categoryId))) &&
      (!query.categoryId || item.categoryId === Number(query.categoryId)),
    );
  });

  app.post('/api/v1/menu-items', async (request, reply) => {
    if (!await adminOnly(request, reply)) return;

    const parsed = menuItemSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
      });
    }

    const category = await db.select({ id: categories.id })
      .from(categories)
      .where(and(
        eq(categories.id, parsed.data.categoryId),
        eq(categories.isActive, true),
      ));

    if (!category.length) {
      return reply.code(400).send({ error: 'CATEGORY_NOT_FOUND' });
    }

    const [item] = await db.insert(menuItems).values({
      categoryId: parsed.data.categoryId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      price: parsed.data.price.toFixed(2),
      image: parsed.data.image ?? null,
      isAvailable: parsed.data.isAvailable ?? true,
      allowDiscount: parsed.data.allowDiscount ?? true,
      schemePercentage: (parsed.data.schemePercentage ?? 0).toFixed(2),
    }).returning();

    return reply.code(201).send(item);
  });

  app.patch('/api/v1/menu-items/:id', async (request, reply) => {
    if (!await adminOnly(request, reply)) return;

    const id = parseId((request.params as { id: string }).id);
    if (!id) {
      return reply.code(400).send({ error: 'INVALID_ID' });
    }

    const parsed = menuItemSchema.partial().safeParse(request.body);
    if (!parsed.success || !Object.keys(parsed.data ?? {}).length) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        details: parsed.success ? undefined : parsed.error.flatten(),
      });
    }

    if (parsed.data.categoryId !== undefined) {
      const category = await db.select({ id: categories.id })
        .from(categories)
        .where(and(
        eq(categories.id, parsed.data.categoryId),
        eq(categories.isActive, true),
      ));

      if (!category.length) {
        return reply.code(400).send({ error: 'CATEGORY_NOT_FOUND' });
      }
    }

    const values = {
      ...parsed.data,
      price: parsed.data.price?.toFixed(2),
      schemePercentage: parsed.data.schemePercentage?.toFixed(2),
    };

    const [item] = await db.update(menuItems)
      .set(values)
      .where(eq(menuItems.id, id))
      .returning();

    if (!item) {
      return reply.code(404).send({ error: 'MENU_ITEM_NOT_FOUND' });
    }

    return item;
  });
}
