import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuthGuard } from './auth.guard';
import { JwtService } from '@nestjs/jwt';
import {
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';

describe('AuthService', () => {
  let service: AuthService;

  const mockPrismaService = {
    auth: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    $transaction: jest.fn().mockImplementation(async (callbackOrArray: any) => {
      if (typeof callbackOrArray === 'function') {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return
        return await callbackOrArray(mockPrismaService);
      }
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      return await Promise.all(callbackOrArray);
    }) as any,
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
    verifyAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  const mockSigUp = {
    name: 'Test',
    email: 'test@test.com',
    password: 'password',
  };
  const mockUser = {
    id: 1,
    name: 'Test',
    email: 'test@test.com',
    role: 'STUDENT',
  };
  const mockAuth = {
    userId: 1,
    passwordHash:
      '$2y$10$.nGc4t4TwXQ6HxbAZ.xFour7hGB.AgC7oTHa97sNegZEAktKUPgOW',
    refreshToken: '',
  };

  describe('signUp', () => {
    it('should create a new user successfully', async () => {
      // Mocks
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(mockUser);
      mockPrismaService.auth.create.mockResolvedValue(mockAuth);

      const result = await service.signUp(mockSigUp);

      expect(mockPrismaService.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrismaService.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
      );
      expect(result.message).toBe('User created successfully');
      expect(result.userId).toBe(1);
    });
    it('should throw an error "This email is already taken"', async () => {
      // Mock
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      // Verificamos error
      await expect(service.signUp(mockSigUp)).rejects.toThrow(
        ConflictException,
      );
      // Verificamos mensaje de error
      await expect(service.signUp(mockSigUp)).rejects.toThrow(
        'This email is already taken',
      );
    });
  });
});
