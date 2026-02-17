import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { LoansService } from 'src/application/services/loans.service';

import { AuthGuard } from 'src/presentation/controllers/guard/auth.guard';
@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @UseGuards(AuthGuard)
  @Post()
  borrowBook(@Body() userId: number, @Body() bookId: number) {
    return this.loansService.borrowBook(userId, bookId);
  }

  @UseGuards(AuthGuard)
  @Post()
  returnBook(@Body() loanId: number) {
    return this.loansService.returnBook(loanId);
  }
}
