import { Injectable } from '@nestjs/common';
import { IAuthRepository } from 'src/domain/interfaces/repositories/auth.repository.interface';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthRepository implements IAuthRepository {
  constructor(private prismaService: PrismaService) {}

  async singIn(userId: number, token: string, lastLogin: Date): Promise<void> {
    await this.prismaService.auth.update({
      where: { id: userId },
      data: { refreshToken: token, lastLogin },
    });
  }
}
