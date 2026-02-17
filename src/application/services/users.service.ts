import {
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { UserEntity } from 'src/domain/entities/user.entity';
import { type IUserRepository } from 'src/domain/interfaces/repositories/user.repository.interface';
import { UpdateUserDto } from 'src/shared/dto/user/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @Inject('IUserRepository') private userRepository: IUserRepository,
  ) {}

  async findOne(id: number): Promise<{ message: string; user: UserEntity }> {
    try {
      const user = await this.userRepository.findById(id);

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
  ): Promise<{ message: string; user: UserEntity }> {
    try {
      const user = await this.userRepository.update(id, updateUserDto);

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
