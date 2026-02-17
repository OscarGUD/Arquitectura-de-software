import { IsDate, IsDecimal, IsEnum, IsNumber, IsString } from 'class-validator';
import { CreateloanDto } from './create-loan.dto';
import { PartialType } from '@nestjs/mapped-types';
import { LoanStatus } from 'src/domain/enums/loan-status.enum';

export class UpdateloanDto extends PartialType(CreateloanDto) {
  @IsNumber()
  loanId: number;

  @IsDate()
  returnDate: Date;

  @IsString()
  @IsEnum(LoanStatus)
  status: LoanStatus;

  @IsDecimal()
  fine: number;
}
