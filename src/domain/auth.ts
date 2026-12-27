export type Member = {
  id: string;
  email: string;
  displayName: string;
  role: string;
};

export type TokenRead = {
  credential: string;
  expiresIn: number;
  tokenType: "Bearer";
};

export type AdminAssignableRole = "member" | "student";

export type AdminAccountCreate = {
  email: string;
  display_name: string;
  role: AdminAssignableRole;
  password_mode: "manual";
  password: string;
};

export type AdminAccountCreated = {
  created: true;
  account: {
    id: number;
    email: string | null;
    display_name: string;
    role: AdminAssignableRole;
    created_at: string;
  };
};
