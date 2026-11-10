export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  profileType: 'Parent' | 'Formateur' | 'Marketing' | 'Admin';
  email: string;
  password: string;
}
