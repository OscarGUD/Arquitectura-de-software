// src/infrastructure/database/repositories/users.repository.spec.ts

import { PrismaService } from '../prisma/prisma.service';
import { UserEntity } from 'src/domain/entities/user.entity';
import { User } from 'src/generated/prisma/client';
import { UserRole } from 'src/domain/enums/user-status.enum';
import { UsersRepository } from './user.repository';

type MockPrismaService = {
  user: {
    findUnique: jest.MockedFunction<PrismaService['user']['findUnique']>;
    update: jest.MockedFunction<PrismaService['user']['update']>;
    create: jest.MockedFunction<PrismaService['user']['create']>;
  };
  $transaction: jest.MockedFunction<PrismaService['$transaction']>;
};

describe('UsersRepository', () => {
  let usersRepository: UsersRepository;
  let prisma: MockPrismaService;

  // ─────────────────────────────────────────
  // Datos de prueba
  // ─────────────────────────────────────────
  const mockPrismaUser: User = {
    id: 1,
    email: 'test@test.com',
    name: 'Test User',
    role: UserRole.STUDENT,
    createdAt: new Date('2024-01-01'),
  };

  const mockUserEntity = new UserEntity({
    id: 1,
    email: 'test@test.com',
    name: 'Test User',
    role: UserRole.STUDENT,
    createdAt: new Date('2024-01-01'),
  });

  const mockUpdateUserDto = {
    name: 'Updated User',
    role: UserRole.TEACHER,
  };

  const mockCreateUserDto = {
    email: 'new@test.com',
    name: 'New User',
  };

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    usersRepository = new UsersRepository(prisma as unknown as PrismaService);
  });

  // ═══════════════════════════════════════════
  // FIND BY ID
  // ═══════════════════════════════════════════
  describe('findById', () => {
    it('should return UserEntity if found', async () => {
      // Arrange
      prisma.user.findUnique.mockResolvedValue(mockPrismaUser);

      // Act
      const result = await usersRepository.findById(1);

      // Assert
      expect(result).toBeInstanceOf(UserEntity);
      expect(result).toEqual(mockUserEntity);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should return null if user not found', async () => {
      // Arrange
      prisma.user.findUnique.mockResolvedValue(null);

      // Act
      const result = await usersRepository.findById(999);

      // Assert
      expect(result).toBeNull();
    });

    it('should map prisma fields correctly to UserEntity', async () => {
      // Arrange
      prisma.user.findUnique.mockResolvedValue(mockPrismaUser);

      // Act
      const result = await usersRepository.findById(1);

      // Assert -  Verifica que el mapeo toDomain es correcto
      expect(result?.id).toBe(mockPrismaUser.id);
      expect(result?.email).toBe(mockPrismaUser.email);
      expect(result?.name).toBe(mockPrismaUser.name);
      expect(result?.role).toBe(mockPrismaUser.role);
      expect(result?.createdAt).toEqual(mockPrismaUser.createdAt);
    });
  });

  // ═══════════════════════════════════════════
  // FIND BY EMAIL
  // ═══════════════════════════════════════════
  describe('findByEmail', () => {
    it('should return UserEntity if found', async () => {
      // Arrange
      prisma.user.findUnique.mockResolvedValue(mockPrismaUser);

      // Act
      const result = await usersRepository.findByEmail('test@test.com');

      // Assert
      expect(result).toBeInstanceOf(UserEntity);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@test.com' },
      });
    });

    it('should return null if email not found', async () => {
      // Arrange
      prisma.user.findUnique.mockResolvedValue(null);

      // Act
      const result = await usersRepository.findByEmail('notfound@test.com');

      // Assert
      expect(result).toBeNull();
    });
  });

  // ═══════════════════════════════════════════
  // FIND USER BY EMAIL WITH AUTH
  // ═══════════════════════════════════════════
  describe('findUserByEmailWithAuth', () => {
    it('should return user with auth included', async () => {
      // Arrange
      const prismaUserWithAuth = {
        ...mockPrismaUser,
        auth: {
          id: 1,
          userId: 1,
          passwordHash: '$2b$10$hashedpassword',
          refreshToken: 'token',
          lastLogin: null,
        },
      };
      prisma.user.findUnique.mockResolvedValue(prismaUserWithAuth as User);

      // Act
      const result =
        await usersRepository.findUserByEmailWithAuth('test@test.com');

      // Assert
      expect(result).not.toBeNull();
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@test.com' },
        include: { auth: true }, //  Verifica que incluye auth
      });
    });

    it('should return null if user not found', async () => {
      // Arrange
      prisma.user.findUnique.mockResolvedValue(null);

      // Act
      const result =
        await usersRepository.findUserByEmailWithAuth('notfound@test.com');

      // Assert
      expect(result).toBeNull();
    });
  });

  // ═══════════════════════════════════════════
  // UPDATE
  // ═══════════════════════════════════════════
  describe('update', () => {
    it('should update user and return UserEntity', async () => {
      // Arrange
      const updatedPrismaUser: User = {
        ...mockPrismaUser,
        name: 'Updated User',
        role: UserRole.TEACHER,
      };
      prisma.user.update.mockResolvedValue(updatedPrismaUser);

      // Act
      const result = await usersRepository.update(1, mockUpdateUserDto);

      // Assert
      expect(result).toBeInstanceOf(UserEntity);
      expect(result?.name).toBe('Updated User');
      expect(result?.role).toBe(UserRole.TEACHER);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          role: mockUpdateUserDto.role,
          name: mockUpdateUserDto.name,
        },
      });
    });
  });

  // ═══════════════════════════════════════════
  // CREATE WITH AUTH (transacción)
  // ═══════════════════════════════════════════
  describe('createWithAuth', () => {
    it('should create user and auth in transaction', async () => {
      // Arrange
      const newPrismaUser: User = {
        id: 2,
        email: 'new@test.com',
        name: 'New User',
        role: UserRole.STUDENT,
        createdAt: new Date(),
      };

      //  Mock de $transaction - simula la ejecución del callback
      prisma.$transaction.mockImplementation(async (callback) => {
        const tx = {
          user: { create: jest.fn().mockResolvedValue(newPrismaUser) },
          auth: { create: jest.fn().mockResolvedValue({}) },
        };
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        return callback(tx as any);
      });

      // Act
      const result = await usersRepository.createWithAuth(
        mockCreateUserDto,
        '$2b$10$hashedpassword',
      );

      // Assert
      expect(result).toEqual(newPrismaUser);
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });

    it('should create user with correct data inside transaction', async () => {
      // Arrange
      const newPrismaUser: User = {
        id: 2,
        email: 'new@test.com',
        name: 'New User',
        role: UserRole.STUDENT,
        createdAt: new Date(),
      };

      const mockTx = {
        user: { create: jest.fn().mockResolvedValue(newPrismaUser) },
        auth: { create: jest.fn().mockResolvedValue({}) },
      };

      prisma.$transaction.mockImplementation(async (callback) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        return callback(mockTx as any);
      });

      // Act
      await usersRepository.createWithAuth(
        mockCreateUserDto,
        '$2b$10$hashedpassword',
      );

      // Assert -  Verifica que creó el usuario con los datos correctos
      expect(mockTx.user.create).toHaveBeenCalledWith({
        data: {
          email: mockCreateUserDto.email,
          name: mockCreateUserDto.name,
        },
      });

      //  Verifica que creó el auth con el hash correcto
      expect(mockTx.auth.create).toHaveBeenCalledWith({
        data: {
          userId: newPrismaUser.id,
          passwordHash: '$2b$10$hashedpassword',
          refreshToken: '',
        },
      });
    });

    it('should rollback if auth creation fails', async () => {
      // Arrange
      prisma.$transaction.mockImplementation(async (callback) => {
        const mockTx = {
          user: { create: jest.fn().mockResolvedValue({ id: 2 }) },
          auth: {
            create: jest
              .fn()
              .mockRejectedValue(new Error('Auth creation failed')),
          },
        };

        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        return callback(mockTx as any); //  Lanza error, Prisma hace rollback automático
      });

      // Act & Assert
      await expect(
        usersRepository.createWithAuth(mockCreateUserDto, '$2b$10$hash'),
      ).rejects.toThrow('Auth creation failed');
    });
  });
});
