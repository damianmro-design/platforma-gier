export const ARTICLE_IMAGE_WIDTH: number;
export const ARTICLE_IMAGE_HEIGHT: number;
export type ArticleImage = { alt: string; src: string; caption: string };
export function parseArticleImage(line: string): ArticleImage | null;
