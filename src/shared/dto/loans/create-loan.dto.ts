import { IsDate, IsNumber } from 'class-validator';

export class CreateloanDto {
  @IsNumber()
  userId: number;

  @IsNumber()
  bookId: number;

  @IsDate()
  dueDate: Date;
}
