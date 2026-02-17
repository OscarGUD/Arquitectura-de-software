import { UserRole } from '../enums/user-status.enum';
import { AuthEntity } from './auth.entity';

export class UserEntity {
  public readonly id: number;
  public readonly email: string;
  public readonly name: string;
  public readonly role: UserRole | string;
  public readonly createdAt: Date;
  public readonly auth?: AuthEntity;

  constructor(data: {
    id: number;
    email: string;
    name: string;
    role: UserRole | string;
    createdAt: Date;
    auth?: object;
  }) {
    Object.assign(this, data);
  }
}
