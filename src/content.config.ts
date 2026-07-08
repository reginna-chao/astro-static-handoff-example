/**
 * Content Collections：重複結構內容用 collection + TS schema 管理
 * （服務項目 / 案例 / 最新消息）；純敘述頁（關於、聯絡）直接寫 .astro。
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
// Astro 6 起 z 不再從 astro:content 匯出（deprecated），改用 astro/zod
import { z } from 'astro/zod';

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    /** Icon 名稱（src/icons/ 檔名） */
    icon: z.string().default('email'),
    /** 排序（小的在前） */
    order: z.number().default(99),
  }),
});

const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/works' }),
  schema: z.object({
    title: z.string(),
    client: z.string().optional(),
    date: z.coerce.date(),
    summary: z.string(),
  }),
});

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
  }),
});

export const collections = { services, works, news };
