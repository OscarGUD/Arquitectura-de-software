import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import { User } from 'src/generated/prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findOne(id: number): Promise<{ message: string; user: User }> {
    try {
      const user = await this.prisma.user.findUnique({
        where: {
          id,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      return { message: 'User found', user };
    } catch (error) {
      console.error('Error to try get a user', error);

      if (error instanceof HttpException) {
        throw error;
      }

      // Re-lanzar el error para que NestJS lo maneje
      throw new InternalServerErrorException(
        'An error occurred while find user',
      );
    }
  }

  async update(
    id: number,
    updateUserDto: UpdateUserDto,
  ): Promise<{ message: string; user: User }> {
    try {
      const { role, name } = updateUserDto;

      const user = await this.prisma.user.update({
        where: {
          id,
        },
        data: {
          role,
          name,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      return { message: 'User updated', user };
    } catch (error) {
      console.error(`Error in try to update a user with id: ${id}`, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'An error occurred while update a user',
      );
    }
  }
}
