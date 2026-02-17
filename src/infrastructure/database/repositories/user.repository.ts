import { Injectable } from '@nestjs/common';
import { IUserRepository } from 'src/domain/interfaces/repositories/user.repository.interface';
import { PrismaService } from '../prisma/prisma.service';
import { UserEntity } from 'src/domain/entities/user.entity';
import { User } from 'src/generated/prisma/client';
import { UpdateUserDto } from 'src/shared/dto/user/update-user.dto';
import { CreateUserDto } from 'src/shared/dto/user/create-user.dto';

@Injectable()
export class UsersRepository implements IUserRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: number): Promise<UserEntity | null> {
    const prismaUser: User | null = await this.prisma.user.findUnique({
      where: { id },
    });
    return prismaUser ? this.toDomain(prismaUser) : null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const prismaUser: User | null = await this.prisma.user.findUnique({
      where: { email },
    });
    return prismaUser ? this.toDomain(prismaUser) : null;
  }

  async findUserByEmailWithAuth(email: string): Promise<UserEntity | null> {
    const prismaUser: User | null = await this.prisma.user.findUnique({
      where: { email },
      include: { auth: true },
    });
    return prismaUser || null;
  }

  async update(
    id: number,
    updateUserDto: UpdateUserDto,
  ): Promise<UserEntity | null> {
    const prismaUser: User | null = await this.prisma.user.update({
      where: { id },
      data: { role: updateUserDto.role, name: updateUserDto.name },
    });
    return this.toDomain(prismaUser);
  }

  async createWithAuth(
    data: CreateUserDto,
    passwordHash: string,
  ): Promise<UserEntity> {
    // La transacción está ENCAPSULADA en el repositorio
    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Crear usuario
      const user = await tx.user.create({
        data: {
          email: data.email,
          name: data.name,
        },
      });

      // 2. Crear auth
      await tx.auth.create({
        data: {
          userId: user.id,
          passwordHash: passwordHash,
          refreshToken: '',
        },
      });

      return user;
    });
    return result;
  }

  private toDomain(prismaUser: User) {
    return new UserEntity({
      email: prismaUser.email,
      id: prismaUser.id,
      name: prismaUser.name,
      createdAt: prismaUser.createdAt,
      role: prismaUser.role,
    });
  }
}
