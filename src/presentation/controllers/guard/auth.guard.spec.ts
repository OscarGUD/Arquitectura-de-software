// src/presentation/guards/auth.guard.spec.ts
import { UserRole } from 'src/domain/enums/user-status.enum';
import { AuthGuard } from './auth.guard';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthService } from 'src/application/services/auth.service';
import { UserEntity } from 'src/domain/entities/user.entity';

// Tipo helper para mocks - convierte todos los métodos en jest.fn()
type MockedService<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? jest.MockedFunction<T[K]>
    : T[K];
};
interface MockRequest {
  headers: {
    authorization?: string;
  };
  user: UserEntity | null;
}
describe('AuthGuard', () => {
  let authGuard: AuthGuard;
  let authService: MockedService<AuthService>;

  const mockUser = new UserEntity({
    id: 1,
    email: 'test@test.com',
    name: 'Test User',
    role: UserRole.TEACHER,
    createdAt: new Date(),
  });

  beforeEach(() => {
    // ✅ Sin "as any"
    authService = {
      validateToken: jest.fn(),
      signUp: jest.fn(),
      signIn: jest.fn(),
      signOut: jest.fn(),
    };

    authGuard = new AuthGuard(authService as unknown as AuthService);
  });

  const createMockContext = (authHeader?: string): ExecutionContext => {
    const mockRequest = {
      headers: {
        authorization: authHeader,
      },
      user: null as UserEntity | null,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as ExecutionContext;
  };

  it('should throw UnauthorizedException if no token is provided', async () => {
    const context = createMockContext();

    await expect(authGuard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException if token format is invalid', async () => {
    const context = createMockContext('InvalidToken');

    await expect(authGuard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException if token is invalid', async () => {
    // ✅ TypeScript sabe que validateToken es jest.MockedFunction
    authService.validateToken.mockRejectedValue(
      new UnauthorizedException('Invalid token'),
    );

    const context = createMockContext('Bearer invalid_token');

    await expect(authGuard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(authService.validateToken).toHaveBeenCalledWith('invalid_token');
  });

  it('should return true and attach user to request if token is valid', async () => {
    // ✅ TypeScript verifica que mockUser es del tipo correcto
    authService.validateToken.mockResolvedValue(mockUser);

    const context = createMockContext('Bearer valid_token');
    const request = context.switchToHttp().getRequest<MockRequest>();

    const result = await authGuard.canActivate(context);

    expect(result).toBe(true);
    expect(request.user).toEqual(mockUser);
    expect(authService.validateToken).toHaveBeenCalledWith('valid_token');
  });
});
