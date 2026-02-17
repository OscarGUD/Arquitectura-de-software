// src/application/services/auth.service.spec.ts
import {
  ConflictException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { IUserRepository } from 'src/domain/interfaces/repositories/user.repository.interface';
import { IAuthRepository } from 'src/domain/interfaces/repositories/auth.repository.interface';
import { UserEntity } from 'src/domain/entities/user.entity';

import { AuthEntity } from 'src/domain/entities/auth.entity';
import { UserRole } from 'src/domain/enums/user-status.enum';
import bcrypt from 'bcryptjs';

// ✅ Tipo helper para mocks
type MockedService<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? jest.MockedFunction<T[K]>
    : T[K];
};

describe('AuthService', () => {
  let authService: AuthService;
  let userRepository: MockedService<IUserRepository>;
  let authRepository: MockedService<IAuthRepository>;
  let jwtService: MockedService<JwtService>;

  // ─────────────────────────────────────────
  // Datos de prueba reutilizables
  // ─────────────────────────────────────────
  const mockAuth = new AuthEntity({
    id: 1,
    userId: 1,
    passwordHash: '$2b$10$hashedpassword',
    refreshToken: '',
    lastLogin: null,
  });

  const mockUser = new UserEntity({
    id: 1,
    email: 'test@test.com',
    name: 'Test User',
    role: UserRole.STUDENT,
    createdAt: new Date(),
    auth: mockAuth,
  });

  // Usuario sin auth (para casos donde no se incluye)
  const mockUserWithoutAuth = new UserEntity({
    id: 1,
    email: 'test@test.com',
    name: 'Test User',
    role: UserRole.STUDENT,
    createdAt: new Date(),
  });

  beforeEach(() => {
    // ✅ Mocks de repositorios
    userRepository = {
      update: jest.fn(),
      findByEmail: jest.fn(),
      findById: jest.fn(),
      findUserByEmailWithAuth: jest.fn(),
      createWithAuth: jest.fn(),
      // agrega los demás métodos que tenga tu IUserRepository
    };

    authRepository = {
      singIn: jest.fn(),
      // agrega los demás métodos que tenga tu IAuthRepository
    };

    // ✅ Mock de JwtService
    jwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    } as unknown as MockedService<JwtService>;

    authService = new AuthService(
      userRepository as unknown as IUserRepository,
      authRepository as unknown as IAuthRepository,
      jwtService as unknown as JwtService,
    );
  });

  // ═══════════════════════════════════════════
  // SIGNUP
  // ═══════════════════════════════════════════
  describe('signUp', () => {
    const signUpDto = {
      email: 'test@test.com',
      name: 'Test User',
      password: 'password123',
    };

    it('should create user successfully', async () => {
      // Arrange
      userRepository.findByEmail.mockResolvedValue(null); // No existe el usuario
      userRepository.createWithAuth.mockResolvedValue(mockUserWithoutAuth);

      // Act
      const result = await authService.signUp(signUpDto);

      // Assert
      expect(result).toEqual({
        message: 'User created successfully',
        userId: mockUserWithoutAuth.id,
      });

      // ✅ Verifica que buscó el email antes de crear
      expect(userRepository.findByEmail).toHaveBeenCalledWith(signUpDto.email);

      // ✅ Verifica que llamó createWithAuth con los datos correctos
      expect(userRepository.createWithAuth).toHaveBeenCalledWith(
        { name: signUpDto.name, email: signUpDto.email },
        expect.any(String), // El hash del password (no podemos saber el valor exacto)
      );
    });

    it('should throw ConflictException if email already exists', async () => {
      // Arrange - El usuario ya existe
      userRepository.findByEmail.mockResolvedValue(mockUser);

      // Act & Assert
      await expect(authService.signUp(signUpDto)).rejects.toThrow(
        ConflictException,
      );

      // ✅ Verifica que NO intentó crear el usuario
      expect(userRepository.createWithAuth).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException if createWithAuth fails', async () => {
      // Arrange
      userRepository.findByEmail.mockResolvedValue(null);
      userRepository.createWithAuth.mockRejectedValue(
        new Error('DB connection error'),
      );

      // Act & Assert
      await expect(authService.signUp(signUpDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should hash the password before saving', async () => {
      // Arrange
      userRepository.findByEmail.mockResolvedValue(null);
      userRepository.createWithAuth.mockResolvedValue(mockUserWithoutAuth);

      // Act
      await authService.signUp(signUpDto);

      // Assert - El segundo argumento de createWithAuth debe ser el hash
      const callArgs = userRepository.createWithAuth.mock.calls[0];
      const passwordHash = callArgs[1];

      // ✅ El hash no debe ser igual al password original
      expect(passwordHash).not.toBe(signUpDto.password);

      // ✅ El hash debe tener formato bcrypt ($2b$...)
      expect(passwordHash).toMatch(/^\$2[ab]\$\d+\$/);
    });
  });

  // ═══════════════════════════════════════════
  // SIGNIN
  // ═══════════════════════════════════════════
  describe('signIn', () => {
    const signInDto = {
      email: 'test@test.com',
      password: 'password123',
    };

    it('should return access_token on successful login', async () => {
      // Arrange
      // Creamos un usuario con el password hasheado real de bcrypt
      const hashedPassword = await bcrypt.hash('password123', 10);

      const userWithHashedAuth = new UserEntity({
        id: 1,
        email: 'test@test.com',
        name: 'Test User',
        role: UserRole.STUDENT,
        createdAt: new Date(),
        auth: new AuthEntity({
          id: 1,
          userId: 1,
          passwordHash: hashedPassword,
          refreshToken: '',
          lastLogin: null,
        }),
      });

      userRepository.findUserByEmailWithAuth.mockResolvedValue(
        userWithHashedAuth,
      );
      authRepository.singIn.mockResolvedValue(undefined);
      jwtService.signAsync.mockResolvedValue('jwt_token_here');

      // Act
      const result = await authService.signIn(signInDto);

      // Assert
      expect(result).toEqual({ access_token: 'jwt_token_here' });
      expect(userRepository.findUserByEmailWithAuth).toHaveBeenCalledWith(
        signInDto.email,
      );
      expect(authRepository.singIn).toHaveBeenCalledWith(
        userWithHashedAuth.id,
        'jwt_token_here',
        expect.any(Date),
      );
    });

    it('should throw UnauthorizedException if user not found', async () => {
      // Arrange
      userRepository.findUserByEmailWithAuth.mockResolvedValue(null);

      // Act & Assert
      await expect(authService.signIn(signInDto)).rejects.toThrow(
        UnauthorizedException,
      );

      // ✅ Verifica que no intentó generar token
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if password is incorrect', async () => {
      const hashedPassword = await bcrypt.hash('different_password', 10);

      const userWithDifferentPassword = new UserEntity({
        id: 1,
        email: 'test@test.com',
        name: 'Test User',
        role: UserRole.STUDENT,
        createdAt: new Date(),
        auth: new AuthEntity({
          id: 1,
          userId: 1,
          passwordHash: hashedPassword, // ✅ Password diferente al del DTO
          refreshToken: '',
          lastLogin: null,
        }),
      });

      userRepository.findUserByEmailWithAuth.mockResolvedValue(
        userWithDifferentPassword,
      );

      // Act & Assert
      await expect(authService.signIn(signInDto)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException if jwtService fails', async () => {
      // Arrange
      const hashedPassword = await bcrypt.hash('password123', 10);

      const userWithHashedAuth = new UserEntity({
        id: 1,
        email: 'test@test.com',
        name: 'Test User',
        role: UserRole.STUDENT,
        createdAt: new Date(),
        auth: new AuthEntity({
          id: 1,
          userId: 1,
          passwordHash: hashedPassword,
          refreshToken: '',
          lastLogin: null,
        }),
      });

      userRepository.findUserByEmailWithAuth.mockResolvedValue(
        userWithHashedAuth,
      );
      jwtService.signAsync.mockRejectedValue(new Error('JWT error'));

      // Act & Assert
      await expect(authService.signIn(signInDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ═══════════════════════════════════════════
  // VALIDATE TOKEN
  // ═══════════════════════════════════════════
  describe('validateToken', () => {
    const mockPayload = {
      id: 1,
      name: 'Test User',
      email: 'test@test.com',
    };

    it('should return user if token is valid', async () => {
      // Arrange
      jwtService.verifyAsync.mockResolvedValue(mockPayload);
      userRepository.findById.mockResolvedValue(mockUserWithoutAuth);

      // Act
      const result = await authService.validateToken('valid_token');

      // Assert
      expect(result).toEqual(mockUserWithoutAuth);
      expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid_token', {
        secret: process.env.JWT_SECRET,
      });
      expect(userRepository.findById).toHaveBeenCalledWith(mockPayload.id);
    });

    it('should throw UnauthorizedException if token is invalid', async () => {
      // Arrange
      jwtService.verifyAsync.mockRejectedValue(new Error('Invalid token'));

      // Act & Assert
      await expect(authService.validateToken('invalid_token')).rejects.toThrow(
        UnauthorizedException,
      );

      // ✅ Si el token falla, no debe buscar usuario
      expect(userRepository.findById).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if user not found', async () => {
      // Arrange
      jwtService.verifyAsync.mockResolvedValue(mockPayload);
      userRepository.findById.mockResolvedValue(null); // Usuario no existe

      // Act & Assert
      await expect(authService.validateToken('valid_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if token is expired', async () => {
      // Arrange
      jwtService.verifyAsync.mockRejectedValue(new Error('TokenExpiredError'));

      // Act & Assert
      await expect(authService.validateToken('expired_token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
