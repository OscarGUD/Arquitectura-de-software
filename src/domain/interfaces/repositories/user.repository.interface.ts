import { UserEntity } from 'src/domain/entities/user.entity';
import { CreateUserDto } from 'src/shared/dto/user/create-user.dto';
import { type UpdateUserDto } from 'src/shared/dto/user/update-user.dto';

export interface IUserRepository {
  findById(id: number): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findUserByEmailWithAuth(email: string): Promise<UserEntity | null>;
  update(id: number, updateUserDto: UpdateUserDto): Promise<UserEntity | null>;
  createWithAuth(
    data: CreateUserDto,
    passwordHash: string,
  ): Promise<UserEntity>;
}
