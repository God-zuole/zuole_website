export interface Post {
  id: number;
  title: string;
  content: string;
  summary: string | null;
  cover_image: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostListItem {
  id: number;
  title: string;
  summary: string | null;
  cover_image: string | null;
  created_at: string;
}

export interface Image {
  id: number;
  post_id: number;
  url: string;
  filename: string;
  created_at: string;
}

export interface Comment {
  id: number;
  post_id: number;
  nickname: string;
  content: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
