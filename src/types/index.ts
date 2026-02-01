// User types
export interface User {
  _id: string;
  username: string;
  email: string;
  profilePicture?: string;
  token?: string;
}

// Image type for posts
export interface PostImage {
  url: string;
  publicId: string;
  _id?: string;
}

// Comment type
export interface Comment {
  _id: string;
  userId: string;
  username: string;
  text: string;
  createdAt: string;
}

// Post type
export interface Post {
  _id: string;
  author: string;
  authorUsername: string;
  authorProfilePicture?: string;
  content?: string;
  images: PostImage[];
  likes: {
    count: number;
    users: string[];
  };
  comments: Comment[];
  isEdited: boolean;
  editedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Create/Update Post types
export interface CreatePostData {
  content?: string;
  images?: File[];
}

export interface UpdatePostData {
  content?: string;
  images?: File[];
  imagesToDelete?: string[];
}

// Auth types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials {
  username: string;
  email: string;
  password: string;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  errors?: Array<{ msg: string; path: string }>;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    hasMore: boolean;
  };
}

// Auth Context type
export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  signup: (credentials: SignupCredentials) => Promise<void>;
  logout: () => void;
}
