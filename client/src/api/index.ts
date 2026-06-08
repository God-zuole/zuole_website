import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Add auth token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      localStorage.removeItem('admin_token');
      window.location.href = '/admin';
    }
    return Promise.reject(error);
  }
);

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

// Public API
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

// Admin API
export async function adminLogin(password: string): Promise<{ token: string }> {
  const { data } = await api.post('/admin/login', { password });
  return data;
}

export async function createPost(post: { title: string; content: string; summary?: string; cover_image?: string }): Promise<{ id: number }> {
  const { data } = await api.post('/posts', post);
  return data;
}

export async function updatePost(id: number, post: { title: string; content: string; summary?: string; cover_image?: string }): Promise<void> {
  await api.put(`/posts/${id}`, post);
}

export async function deletePost(id: number): Promise<void> {
  await api.delete(`/posts/${id}`);
}

export async function uploadImage(file: File, postId?: number): Promise<{ url: string; filename: string }> {
  const formData = new FormData();
  formData.append('image', file);
  if (postId) formData.append('post_id', String(postId));
  const { data } = await api.post('/images/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

// Hot Topics API
export interface HotTopicItem {
  id?: number;
  name: string;
  fill_color?: string | null;
}

export interface HotTopic {
  id: number;
  title: string;
  columns: number;
  theme: string;
  fill_color: string;
  status: string;
  items: HotTopicItem[];
  created_at: string;
}

export interface HotTopicListItem {
  id: number;
  title: string;
  columns: number;
  theme: string;
  fill_color: string;
  status: string;
  created_at: string;
}

export async function getHotTopics(): Promise<HotTopicListItem[]> {
  const { data } = await api.get('/hot-topics');
  return data;
}

export async function getPendingHotTopics(): Promise<HotTopicListItem[]> {
  const { data } = await api.get('/hot-topics/pending');
  return data;
}

export async function getHotTopic(id: number): Promise<HotTopic> {
  const { data } = await api.get(`/hot-topics/${id}`);
  return data;
}

export async function createHotTopic(topic: {
  title: string; columns: number; theme: string; fill_color: string;
  items: { name: string; fill_color?: string }[]
}): Promise<{ id: number }> {
  const { data } = await api.post('/hot-topics', topic);
  return data;
}

export async function submitHotTopic(topic: {
  title: string; columns: number; theme: string; fill_color: string;
  items: { name: string; fill_color?: string }[]
}): Promise<{ id: number; message: string }> {
  const { data } = await api.post('/hot-topics/submit', topic);
  return data;
}

export async function updateHotTopic(id: number, topic: {
  title: string; columns: number; theme: string; fill_color: string;
  items: { name: string; fill_color?: string }[]
}): Promise<void> {
  await api.put(`/hot-topics/${id}`, topic);
}

export async function reviewHotTopic(id: number, status: 'approved' | 'rejected'): Promise<void> {
  await api.put(`/hot-topics/${id}/review`, { status });
}

export async function deleteHotTopic(id: number): Promise<void> {
  await api.delete(`/hot-topics/${id}`);
}

// Lottery API
export interface LotteryTicket {
  id: number;
  redemption_code: string;
  winning_numbers: number[];
  grid_numbers: number[];
  prizes: number[];
  total_prize: number;
  is_redeemed: boolean;
  created_at?: string;
}

export async function getRandomLotteryTicket(): Promise<LotteryTicket> {
  const { data } = await api.get('/lottery/random');
  return data;
}

export interface DemoLotteryTicket {
  winning_numbers: number[];
  grid_numbers: number[];
  prizes: number[];
}

export async function getDemoLotteryTicket(): Promise<DemoLotteryTicket> {
  const { data } = await api.get('/lottery/demo');
  return data;
}

export async function getLotteryByCode(code: string): Promise<LotteryTicket> {
  const { data } = await api.get(`/lottery/${code}`);
  return data;
}

export async function redeemLottery(code: string): Promise<{ success: boolean; message: string }> {
  const { data } = await api.post(`/lottery/${code}/redeem`);
  return data;
}
