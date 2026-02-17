// src/application/services/users.service.spec.ts
import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { IUserRepository } from 'src/domain/interfaces/repositories/user.repository.interface';
import { UserEntity } from 'src/domain/entities/user.entity';
import { UserRole } from 'src/domain/enums/user-status.enum';

type MockedService<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? jest.MockedFunction<T[K]>
    : T[K];
};

describe('UsersService', () => {
  let usersService: UsersService;
  let userRepository: MockedService<IUserRepository>;

  // ─────────────────────────────────────────
  // Datos de prueba reutilizables
  // ─────────────────────────────────────────
  const mockUser = new UserEntity({
    id: 1,
    email: 'test@test.com',
    name: 'Test User',
    role: UserRole.STUDENT,
    createdAt: new Date(),
  });

  const mockUpdateUserDto = {
    name: 'Updated User',
    role: UserRole.TEACHER,
  };

  beforeEach(() => {
    userRepository = {
      findById: jest.fn(),
      update: jest.fn(),
      findByEmail: jest.fn(),
      findUserByEmailWithAuth: jest.fn(),
      createWithAuth: jest.fn(),
      // agrega los demás métodos de tu IUserRepository
    };

    usersService = new UsersService(
      userRepository as unknown as IUserRepository,
    );
  });

  // ═══════════════════════════════════════════
  // FIND ONE
  // ═══════════════════════════════════════════
  describe('findOne', () => {
    it('should return user successfully', async () => {
      // Arrange
      userRepository.findById.mockResolvedValue(mockUser);

      // Act
      const result = await usersService.findOne(1);

      // Assert
      expect(result).toEqual({ message: 'User found', user: mockUser });
      expect(userRepository.findById).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException if user not found', async () => {
      // Arrange
      userRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(usersService.findOne(999)).rejects.toThrow(
        NotFoundException,
      );
      expect(userRepository.findById).toHaveBeenCalledWith(999);
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      userRepository.findById.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(usersService.findOne(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ═══════════════════════════════════════════
  // UPDATE
  // ═══════════════════════════════════════════
  describe('update', () => {
    it('should update user successfully', async () => {
      // Arrange
      const updatedUser = new UserEntity({
        ...mockUser,
        name: 'Updated User',
      });
      userRepository.update.mockResolvedValue(updatedUser);

      // Act
      const result = await usersService.update(1, mockUpdateUserDto);

      // Assert
      expect(result).toEqual({ message: 'User updated', user: updatedUser });
      expect(userRepository.update).toHaveBeenCalledWith(1, mockUpdateUserDto);
    });

    it('should throw NotFoundException if user not found', async () => {
      // Arrange
      userRepository.update.mockResolvedValue(null);

      // Act & Assert
      await expect(usersService.update(999, mockUpdateUserDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      userRepository.update.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(usersService.update(1, mockUpdateUserDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
