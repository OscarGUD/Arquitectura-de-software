import { LoanStatus } from '../enums/loan-status.enum';

export class LoanEntity {
  public readonly id: number;
  public readonly userId: number;
  public readonly bookId: number;
  public readonly loanDate: Date;
  public readonly dueDate: Date;
  public readonly returnDate: Date | null;
  public readonly status: LoanStatus | string;
  public readonly fine: number;

  constructor(data: {
    id: number;
    userId: number;
    bookId: number;
    loanDate: Date;
    dueDate: Date;
    returnDate: Date | null;
    status: LoanStatus | string;
    fine: number;
  }) {
    Object.assign(this, data);
  }
}
