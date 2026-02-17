import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

import bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { type IUserRepository } from 'src/domain/interfaces/repositories/user.repository.interface';
import { SingUpUserDto } from 'src/shared/dto/auth/signup-user.dto';
import { SignInUser } from 'src/shared/dto/auth/signin-user.dto';
import { type IAuthRepository } from 'src/domain/interfaces/repositories/auth.repository.interface';
import { JwtPayload } from 'src/domain/interfaces';
import { UserEntity } from 'src/domain/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    @Inject('IUserRepository')
    private userRepository: IUserRepository,
    @Inject('IAuthRepository')
    private authRepository: IAuthRepository,
    private jwtService: JwtService,
  ) {}

  async signUp(
    signUpUserDto: SingUpUserDto,
  ): Promise<{ message: string; userId: number }> {
    const { email, name, password } = signUpUserDto;

    // 1. Verificar si el usuario existe
    const existingUser = await this.userRepository.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('This email is already taken');
    }

    try {
      // 2. Hash de password
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);

      // 3. Transacción: todo o nada
      const result = await this.userRepository.createWithAuth(
        { name, email },
        hash,
      );

      return {
        message: 'User created successfully',
        userId: result.id,
      };
    } catch (error) {
      console.error('Error creating user:', error);
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException('An error occurred while singUp');
    }
  }

  async signIn(signInUser: SignInUser): Promise<{ access_token: string }> {
    try {
      const { email, password } = signInUser;

      // 1. Verificar existencia de usuario
      const user = await this.userRepository.findUserByEmailWithAuth(email);

      if (!user) {
        throw new UnauthorizedException('Email or password not correct');
      }

      const { auth, id } = user;

      // 2. Verifiar password
      const isPasswordCorrect = await bcrypt.compare(
        password,
        auth?.passwordHash as string,
      );

      if (!isPasswordCorrect) {
        throw new UnauthorizedException('Email or password not correct');
      }

      // 3. generar token
      const payload = { id: user.id, name: user.name, email: user.email };
      const token = await this.jwtService.signAsync(payload, {
        secret: process.env.JWT_SECRET,
        expiresIn: '30d',
      });

      // 4. Actualizar Auth
      await this.authRepository.singIn(id, token, new Date());

      return { access_token: token };
    } catch (error) {
      console.error('Error to try sigIn', error);
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException('An error occurred while login');
    }
  }

  signOut() {}

  // ✅ Este método es el que usa el guard
  async validateToken(token: string): Promise<UserEntity> {
    try {
      // 1. Verificar token
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: process.env.JWT_SECRET,
      });

      // 2. Buscar usuario en BD (a través del repositorio)
      const user = await this.userRepository.findById(payload.id);

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      return user;
    } catch (error) {
      console.error(error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
