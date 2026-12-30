import { applyDecorators } from '@nestjs/common';
import { IsNumberString, IsString, Matches, MaxLength } from 'class-validator';

/** Texto obligatorio: con algo escrito, con tope y sin caracteres nulos (Postgres no los guarda). */
export const Texto = (max: number) => applyDecorators(TextoLibre(max), Matches(/\S/, { message: '$property no puede estar vacío' }));

/** Igual, pero puede ir vacío. */
export const TextoLibre = (max: number) =>
  applyDecorators(
    IsString(),
    MaxLength(max, { message: `$property no puede pasar de ${max} caracteres` }),
    // eslint-disable-next-line no-control-regex
    Matches(/^[^\u0000]*$/, { message: '$property tiene caracteres inválidos' }),
  );

/** Lo que va en la URL: minúsculas, números y guiones. */
export const Slug = () =>
  applyDecorators(
    IsString(),
    MaxLength(80),
    Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'La dirección web va en minúsculas, sin acentos ni espacios' }),
  );

/** Pesos como string decimal, tal como los guarda Postgres: "7600" o "7600.50". */
export const Precio = () =>
  applyDecorators(
    IsNumberString(),
    Matches(/^\d{1,8}(\.\d{1,2})?$/, { message: '$property tiene que ser un importe válido, sin puntos de miles' }),
  );

export const Hora = () => Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'La hora va como HH:MM' });
