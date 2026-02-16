/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from 'src/generated/prisma/enums';

describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;

  const mockUsersService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
    verifyAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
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

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should handle valid numeric id', async () => {
      const mockResponse = { message: 'User found', user: { id: 1 } };
      mockUsersService.findOne.mockResolvedValue(mockResponse);

      await controller.findOne('1');
      expect(service.findOne).toHaveBeenCalledWith(1);
    });

    it('should handle invalid id (NaN)', async () => {
      mockUsersService.findOne.mockResolvedValue({});

      await controller.findOne('invalid');

      expect(service.findOne).toHaveBeenCalledWith(NaN);
    });

    it('should return a single user', async () => {
      const mockResponse = {
        message: 'User found',
        user: {
          id: 1,
          name: 'Oscar',
          email: 'email@email.com',
        },
      };

      mockUsersService.findOne.mockResolvedValue(mockResponse);

      const result = await controller.findOne('1');

      expect(result).toEqual(mockResponse);
      expect(service.findOne).toHaveBeenCalledWith(1);
      expect(service.findOne).toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('should handle valid numeric id', async () => {
      const mockDto = { name: 'oscar', role: UserRole.ADMIN };
      mockUsersService.update.mockResolvedValue({});

      await controller.update('1', mockDto);

      expect(service.update).toHaveBeenCalledWith(1, mockDto);
    });

    it('should handle invalid id (NaN)', async () => {
      const mockDto = { name: 'test', role: UserRole.STUDENT };
      mockUsersService.update.mockResolvedValue({});

      await controller.update('invalid', mockDto);

      expect(service.update).toHaveBeenCalledWith(NaN, mockDto);
    });

    it('should return an updated user', async () => {
      const mockDto = { name: 'oscar', role: UserRole.ADMIN };
      const mockResponse = {
        message: 'User updated',
        user: {
          id: 1,
          name: 'Oscar updated',
          email: 'email@email.com',
          role: 'STUDENT',
        },
      };

      mockUsersService.update.mockResolvedValue(mockResponse);

      const result = await controller.update('1', mockDto);

      expect(result).toEqual(mockResponse);
      expect(service.update).toHaveBeenCalledTimes(1);
    });
  });
});
