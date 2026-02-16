import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { SingUpUserDto } from './dto/signup-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import bcrypt from 'bcryptjs';
import { SignInUser } from './dto/signin-user.dto';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async signUp(
    signUpUserDto: SingUpUserDto,
  ): Promise<{ message: string; userId: number }> {
    const { email, name, password } = signUpUserDto;

    // 1. Verificar si el usuario existe
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('This email is already taken');
    }

    try {
      // 2. Hash de password
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);

      // 3. Transacción: todo o nada
      const result = await this.prisma.$transaction(async () => {
        const user = await this.prisma.user.create({
          data: {
            name,
            email,
          },
        });

        const auth = await this.prisma.auth.create({
          data: {
            userId: user.id,
            passwordHash: hash,
            refreshToken: '',
          },
        });

        return { user, auth };
      });

      return {
        message: 'User created successfully',
        userId: result.user.id,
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
      const user = await this.prisma.user.findFirst({
        where: { email },
        include: { auth: true },
      });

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
      await this.prisma.auth.update({
        where: { userId: id },
        data: { refreshToken: token, lastLogin: new Date() },
      });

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
}
