// The blog's posts, as Markdown files with front matter under
// `src/content/blog/`. The CMS (cms/) writes these files when an editor
// publishes; the format is borrowed from reboot.dev's.
import { glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const post = z.object({
  title: z.string(),
  summary: z.string(),
  // Reading order in the list, from 1: newest first.
  order: z.number(),
  // `how_to` or `perspective`; shown as a small label.
  kind: z.string().default(""),
  // The byline: someone on the team, Mokira Team or
  // a guest. Who owns the post inside the CMS is never written here.
  author: z.string().default(""),
  // What files from before posts had an author of their own call it.
  owner: z.string().default(""),
  // `human`, `human_and_ai` or `ai`: who wrote the words. The CMS keeps
  // this and `human_edited`; the site never shows them.
  authorship: z.string().default(""),
  human_edited: z.boolean().default(false),
  human_edited_by: z.string().default(""),
  published_at: z.string().default(""),
  updated_at: z.string().default(""),
  // A placeholder to show the layout; the list marks it, and it is
  // never one the CMS writes.
  sample: z.boolean().default(false),
  // Kept out of the site: no page, no listing, no links.
  draft: z.boolean().default(false),
});

export const collections = {
  blog: defineCollection({
    loader: glob({ pattern: "*.md", base: "./src/content/blog" }),
    schema: post,
  }),
};
