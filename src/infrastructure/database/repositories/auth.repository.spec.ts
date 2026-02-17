// src/infrastructure/database/repositories/auth.repository.spec.ts
import { AuthRepository } from './auth.repository';
import { PrismaService } from '../prisma/prisma.service';

type MockPrismaService = {
  auth: {
    update: jest.MockedFunction<PrismaService['auth']['update']>;
  };
};

describe('AuthRepository', () => {
  let authRepository: AuthRepository;
  let prisma: MockPrismaService;

  beforeEach(() => {
    prisma = {
      auth: {
        update: jest.fn(),
      },
    };

    authRepository = new AuthRepository(prisma as unknown as PrismaService);
  });

  // ═══════════════════════════════════════════
  // SIGN IN
  // ═══════════════════════════════════════════
  describe('signIn', () => {
    it('should update auth with token and lastLogin', async () => {
      // Arrange
      const userId = 1;
      const token = 'jwt_token_here';
      const lastLogin = new Date('2024-01-01');

      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      prisma.auth.update.mockResolvedValue({} as any);

      // Act
      await authRepository.singIn(userId, token, lastLogin);

      // Assert
      expect(prisma.auth.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { refreshToken: token, lastLogin },
      });
    });

    it('should return void after update', async () => {
      // Arrange
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      prisma.auth.update.mockResolvedValue({} as any);

      // Act
      const result = await authRepository.singIn(1, 'token', new Date());

      // Assert
      expect(result).toBeUndefined(); // ✅ Retorna void
    });

    it('should call update exactly once', async () => {
      // Arrange
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      prisma.auth.update.mockResolvedValue({} as any);

      // Act
      await authRepository.singIn(1, 'token', new Date());

      // Assert
      expect(prisma.auth.update).toHaveBeenCalledTimes(1);
    });

    it('should throw error if prisma update fails', async () => {
      // Arrange
      prisma.auth.update.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(
        authRepository.singIn(1, 'token', new Date()),
      ).rejects.toThrow('DB error');
    });
  });
});
