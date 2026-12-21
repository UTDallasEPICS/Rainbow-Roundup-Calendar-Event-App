export type Kid = {
  id: string;
  birthDate: Date | string | null;
  demographicId: string;
};

export type Demographics = {
  userId: string;
  phoneNum: string | null;
  address: string | null;
  kids?: Kid[];
};

export type User = {
  id: string;
  email: string;
  firstname: string;
  lastname: string;
  role: "SUPER" | "ADMIN" | "USER";
  profilePic: string;
  emailNotif: boolean;
  nativeNotif: boolean;
  emailVerified: boolean;
  isArchived: boolean;
  isBanned: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  lastLoginAt: Date | string;
  Demographic?: Demographics | null;
};
