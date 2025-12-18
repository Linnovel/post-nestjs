import { IsNumberString, IsOptional } from 'class-validator';

export class GetProductQueryDto {
  @IsOptional()
  @IsNumberString({}, { message: 'Categoria debe ser un numero' })
  category_id: number;

  @IsOptional()
  @IsNumberString({}, { message: 'Pagina debe ser un numero' })
  take: number;

  @IsOptional()
  @IsNumberString({}, { message: 'Pagina debe ser un numero' })
  skip: number;
}
