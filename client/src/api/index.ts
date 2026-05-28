import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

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

export async function getPosts(page = 1, pageSize = 10): Promise<PaginatedResponse<PostListItem>> {
  const { data } = await api.get('/posts', { params: { page, pageSize } });
  return data;
}

export async function getPost(id: number): Promise<Post> {
  const { data } = await api.get(`/posts/${id}`);
  return data;
}

export async function getComments(postId: number): Promise<Comment[]> {
  const { data } = await api.get(`/posts/${postId}/comments`);
  return data;
}

export async function createComment(postId: number, nickname: string, content: string): Promise<{ id: number }> {
  const { data } = await api.post(`/posts/${postId}/comments`, { nickname, content });
  return data;
}
