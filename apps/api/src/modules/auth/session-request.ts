export type SessionUser = {
  id: number;
  username: string | null;
};

export type SessionRequest = {
  headers: {
    cookie?: string;
  };
  user: SessionUser;
};
