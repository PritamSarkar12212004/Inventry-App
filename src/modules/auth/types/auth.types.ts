export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export type SendOtpPayload = {
  phone: string;
  loginAs?: 'OWNER' | 'STAFF';
};

export type VerifyOtpPayload = {
  phone: string;
  otp: string;
};

export type UserRole = 'OWNER' | 'MANAGER' | 'BILLING_STAFF' | 'GODOWN_STAFF';

export type AuthUser = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role?: UserRole;
  tenantId?: string;
};

export type StaffMember = {
  id: string;
  name: string;
  phone: string;
  role: Exclude<UserRole, 'OWNER'>;
  isActive: boolean;
  createdAt?: string;
};

export type AddStaffPayload = {
  name: string;
  phone: string;
  role: Exclude<UserRole, 'OWNER'>;
};

export type UpdateStaffPayload = {
  name?: string;
  role?: Exclude<UserRole, 'OWNER'>;
  isActive?: boolean;
};

export type VerifyOtpData = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

export type UpdateProfilePayload = {
  name: string;
  email: string;
};

export type BusinessSettingsData = {
  businessName: string;
  email?: string | null;
  logoUrl?: string | null;
};

export type UpdateBusinessPayload = {
  businessName: string;
  email: string;
};
