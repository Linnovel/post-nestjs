import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateCouponDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  name: string;

  @IsNotEmpty({ message: 'El porcentaje es obligatorio' })
  @IsInt({ message: 'El porcentaje debe ser un número entero' })
  @Max(100, { message: 'El descuento maximo es de 100' })
  @Min(1, { message: 'El descuento minimo es de 1' })
  percentage: number;
  @IsNotEmpty({ message: 'La fecha de expiración es obligatoria' })
  @IsDateString(
    {},
    { message: 'La fecha de expiración debe ser una fecha válida' },
  )
  expirationDate: Date;
}
