import api from './api';
import type { Post, ApiResponse, PaginatedResponse, CreatePostData, UpdatePostData } from '../types';

export const postService = {
  // Get all posts (paginated)
  async getPosts(page: number = 1, limit: number = 10): Promise<PaginatedResponse<Post>> {
    const response = await api.get<PaginatedResponse<Post>>(`/posts?page=${page}&limit=${limit}`);
    return response.data;
  },

  // Get single post
  async getPost(id: string): Promise<Post> {
    const response = await api.get<ApiResponse<Post>>(`/posts/${id}`);
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to get post');
  },

  // Create post with images
  async createPost(
    data: CreatePostData,
    onUploadProgress?: (progress: number) => void
  ): Promise<Post> {
    const formData = new FormData();
    
    if (data.content) {
      formData.append('content', data.content);
    }
    
    if (data.images) {
      data.images.forEach((image) => {
        formData.append('images', image);
      });
    }

    const response = await api.post<ApiResponse<Post>>('/posts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onUploadProgress) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(progress);
        }
      },
    });

    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to create post');
  },

  // Update post
  async updatePost(
    id: string,
    data: UpdatePostData,
    onUploadProgress?: (progress: number) => void
  ): Promise<Post> {
    const formData = new FormData();
    
    if (data.content !== undefined) {
      formData.append('content', data.content);
    }
    
    if (data.images) {
      data.images.forEach((image) => {
        formData.append('images', image);
      });
    }

    if (data.imagesToDelete && data.imagesToDelete.length > 0) {
      formData.append('imagesToDelete', JSON.stringify(data.imagesToDelete));
    }

    const response = await api.put<ApiResponse<Post>>(`/posts/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onUploadProgress) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(progress);
        }
      },
    });

    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to update post');
  },

  // Delete image from post
  async deletePostImage(postId: string, publicId: string): Promise<Post> {
    const response = await api.delete<ApiResponse<Post>>(
      `/posts/${postId}/images/${encodeURIComponent(publicId)}`
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to delete image');
  },

  // Like/Unlike post
  async likePost(id: string): Promise<{ likes: Post['likes']; liked: boolean }> {
    const response = await api.post<ApiResponse<{ likes: Post['likes']; liked: boolean }>>(
      `/posts/${id}/like`
    );
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to like post');
  },

  // Add comment
  async addComment(id: string, text: string): Promise<Post['comments'][0]> {
    const response = await api.post<ApiResponse<Post['comments'][0]>>(`/posts/${id}/comment`, {
      text,
    });
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to add comment');
  },

  // Delete post
  async deletePost(id: string): Promise<void> {
    const response = await api.delete<ApiResponse>(`/posts/${id}`);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to delete post');
    }
  },
};
