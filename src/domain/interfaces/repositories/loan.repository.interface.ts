import { LoanEntity } from 'src/domain/entities/loan.entity';
import { UpdateBookDto } from 'src/shared/dto/book/update-book.dto';
import { CreateloanDto } from 'src/shared/dto/loans/create-loan.dto';
import { UpdateloanDto } from 'src/shared/dto/loans/update-loan.dto';

export interface ILoanRepository {
  findLoansByOverdue(status: string, id: number): Promise<number>;
  findById(id: number): Promise<LoanEntity | null>;

  createLoanAndUpdateBook(
    creatLoanDto: CreateloanDto,
    updateBookDto: UpdateBookDto,
  ): Promise<LoanEntity | null>;
  updateLoanAndUpdateBook(
    updateLoanDto: UpdateloanDto,
    updateBookDto: UpdateBookDto,
  ): Promise<LoanEntity | null>;
}
