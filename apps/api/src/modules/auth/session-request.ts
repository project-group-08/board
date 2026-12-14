export type SessionUser = {
  id: number;
  username: string | null;
  email: string;
};

export type SessionRequest = {
  headers: {
    cookie?: string;
  };
  user: SessionUser;
};
