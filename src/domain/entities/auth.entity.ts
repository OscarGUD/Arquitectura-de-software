export class AuthEntity {
  public readonly id: number;
  public readonly userId: number;
  public readonly passwordHash: string;
  public readonly refreshToken: string;
  public readonly lastLogin: string | null;
  public readonly provider: string;

  constructor(data: {
    id: number;
    userId: number;
    passwordHash: string;
    refreshToken: string;
    lastLogin: string | null;
  }) {
    Object.assign(this, data);
  }
}
