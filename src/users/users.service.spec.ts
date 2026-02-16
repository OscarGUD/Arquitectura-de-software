import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { JwtService } from '@nestjs/jwt';
import { InternalServerErrorException } from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;

  const mockPrismaService = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
    verifyAsync: jest.fn(),
  };
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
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

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should retrieve a user from the database by ID', async () => {
      const mockPrisma = {
        id: 1,
        email: 'test@test.com',
        name: 'Oscar',
        role: 'STUDENT',
        createdAt: '2026-02-13 04:21:42.26',
      };
      const mockResponse = {
        message: 'User found',
        user: {
          id: 1,
          email: 'test@test.com',
          name: 'Oscar',
          role: 'STUDENT',
          createdAt: '2026-02-13 04:21:42.26',
        },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockPrisma);
      const user = await service.findOne(1);

      expect(user).toEqual(mockResponse);
    });
    it('should throw an error if the user does not exist in the database', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      // O si quieres verificar más detalles:
      await expect(service.findOne(90000)).rejects.toMatchObject({
        response: {
          message: 'User not found',
          error: 'Not Found',
          statusCode: 404,
        },
        status: 404,
      });
    });
    it('should throw InternalServerErrorException on unknown error type', async () => {
      // ⭐ Error desconocido (string, objeto raro, etc)
      mockPrismaService.user.findUnique.mockRejectedValue('Unexpected error');

      await expect(service.findOne(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('update', () => {
    it('should successfully update an existing user in the database', async () => {
      const mockUpdatedUser = {
        id: 2,
        email: 'admin@test.com',
        name: 'test2',
        role: 'TEACHER',
        createdAt: new Date('2026-02-15 05:21:14.442'),
      };

      const mockResponse = {
        message: 'User updated',
        user: mockUpdatedUser,
      };

      // Mock update
      mockPrismaService.user.update.mockResolvedValue(mockUpdatedUser);

      const response = await service.update(2, {
        name: 'test2',
        role: 'TEACHER',
      });

      expect(response).toEqual(mockResponse);
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { name: 'test2', role: 'TEACHER' },
      });
    });
    it('should update only the specified fields', async () => {
      const originalUser = {
        id: 2,
        email: 'admin@test.com',
        name: 'test',
        role: 'STUDENT',
      };

      const updatedUser = {
        id: 2,
        email: 'admin@test.com',
        name: 'test2', // Cambió
        role: 'TEACHER', // Cambió
      };

      mockPrismaService.user.update.mockResolvedValue(updatedUser);

      const result = await service.update(2, {
        name: 'test2',
        role: 'TEACHER',
      });

      // Verifica que cambió lo esperado
      expect(result.user.name).not.toBe(originalUser.name);
      expect(result.user.role).not.toBe(originalUser.role);

      // Verifica que NO cambió lo que no debía cambiar
      expect(result.user.email).toBe(originalUser.email);
      expect(result.user.id).toBe(originalUser.id);
    });
    it('should throw an error if the user does not exist in the database', async () => {
      mockPrismaService.user.update.mockResolvedValue(null);
      // O si quieres verificar más detalles:
      await expect(
        service.update(90000, { role: 'TEACHER', name: 'test' }),
      ).rejects.toMatchObject({
        response: {
          message: 'User not found',
          error: 'Not Found',
          statusCode: 404,
        },
        status: 404,
      });
    });
    it('should throw InternalServerErrorException when prisma fails', async () => {
      // Simula que Prisma lanza un error genérico (no HttpException)
      const prismaError = new Error('Database connection failed');
      mockPrismaService.user.update.mockRejectedValue(prismaError);

      // Verifica que se lance InternalServerErrorException
      await expect(
        service.update(1, { name: 'test', role: 'STUDENT' }),
      ).rejects.toThrow(InternalServerErrorException);

      // Verifica el mensaje de error
      await expect(
        service.update(1, { name: 'test', role: 'STUDENT' }),
      ).rejects.toThrow('An error occurred while update a user');
    });
  });
});
