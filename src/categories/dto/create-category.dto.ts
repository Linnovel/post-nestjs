import { IsNotEmpty } from 'class-validator';

export class CreateCategoryDto {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @IsNotEmpty({
    message: 'El nombre de la categoría es obligatorio',
  })
  name: string;
}
