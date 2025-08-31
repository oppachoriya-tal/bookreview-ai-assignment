// User related types
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile extends User {
  reviewCount: number;
  averageRating: number;
  favoriteCount: number;
}

export interface AuthUser extends User {
  token: string;
  refreshToken: string;
}

// Book related types
export interface Book {
  id: string;
  title: string;
  author: string;
  description?: string;
  coverImageUrl?: string;
  genres: string[];
  publishedYear?: number;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookWithDetails extends Book {
  reviews: Review[];
  isFavorite?: boolean;
}

// Review related types
export interface Review {
  id: string;
  bookId: string;
  userId: string;
  user: User;
  text: string;
  rating: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReviewRequest {
  bookId: string;
  text: string;
  rating: number;
}

export interface UpdateReviewRequest {
  text?: string;
  rating?: number;
}

// Favorite related types
export interface Favorite {
  id: string;
  userId: string;
  bookId: string;
  book: Book;
  createdAt: string;
}

// Recommendation related types
export interface Recommendation {
  book: Book;
  reason: string;
  confidence: number;
}

export interface RecommendationResponse {
  recommendations: Recommendation[];
  totalCount: number;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Search and filter types
export interface BookSearchParams {
  query?: string;
  genre?: string;
  minRating?: number;
  publishedYear?: number;
  page?: number;
  limit?: number;
  sortBy?: 'title' | 'author' | 'rating' | 'publishedYear' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ReviewSearchParams {
  bookId?: string;
  userId?: string;
  rating?: number;
  page?: number;
  limit?: number;
  sortBy?: 'rating' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

// Form types
export interface LoginForm {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface ProfileForm {
  name: string;
  email: string;
}

// UI state types
export interface LoadingState {
  isLoading: boolean;
  error?: string;
}

export interface ModalState {
  isOpen: boolean;
  data?: any;
}

export interface ToastState {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

// Navigation types
export interface BreadcrumbItem {
  label: string;
  path?: string;
  current?: boolean;
}

// Component props types
export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
}

export interface InputProps {
  label?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'password' | 'number' | 'search';
  className?: string;
}

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}
