export interface IAuthRepository {
  singIn(userId: number, token: string, lastLogin: Date): Promise<void>;
}
