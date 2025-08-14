export interface AccessTokenPayload {
  userId: number;
  email: string;
  role: number;
  workstation?: number | null;
}
