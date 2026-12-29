import postsRaw from './posts.json';
import staffRaw from './staff.json';

export interface Post {
  slug: string;
  lang: string;
  title: string;
  description: string;
  date: string;
  categories: string[];
  author: string | null;
  image: string | null;
  url: string;
  body: string;
  excerpt: string;
  excerpt170: string;
  readTime: number;
  translationKey: string;
  archiveOrder: number;
  feedOrder: number;
}

export interface StaffMember {
  slug: string;
  name: string;
  position: string;
  positionEn: string;
  image: string;
  github: string;
  blurb: string;
  blurbEn: string;
  title: string;
  expertise: string[];
  social: Array<{ name: string; link: string; new_window?: boolean; social_icon?: string }>;
}

export const posts = postsRaw as Post[];
export const staff = staffRaw as StaffMember[];

export const staffBySlug = new Map(staff.map((member) => [member.slug, member]));

export function postsForLang(lang: string): Post[] {
  return posts.filter((post) => post.lang === lang);
}

export function postByUrl(url: string): Post | undefined {
  return posts.find((post) => post.url === url);
}

export function authorFor(post: Post): StaffMember | undefined {
  return post.author ? staffBySlug.get(post.author) : undefined;
}

export function categorySlug(category: string): string {
  return category.replace(/_/g, '-');
}
