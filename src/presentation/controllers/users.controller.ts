import { Controller, Get, Body, Patch, Param } from '@nestjs/common';
import { UsersService } from 'src/application/services/users.service';
import { UpdateUserDto } from 'src/shared/dto/user/update-user.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(+id, updateUserDto);
  }
}
