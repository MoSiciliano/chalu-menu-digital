import { ArgumentsHost, BadRequestException, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

/**
 * Lo que Postgres rechaza por culpa del dato (y no nuestra) sale como 4xx y
 * sin detalles del esquema. Cualquier otro error sigue siendo un 500.
 */
@Catch(QueryFailedError)
export class ErroresDeBaseFilter extends BaseExceptionFilter {
  catch(error: QueryFailedError, host: ArgumentsHost) {
    const codigo: string = (error.driverError as { code?: string })?.code ?? '';
    if (codigo === '23505') return super.catch(new ConflictException('Ya existe uno con ese nombre o dirección web'), host);
    // 22xxx: dato mal formado (uuid inválido, número fuera de rango...). 23502: falta un obligatorio.
    if (codigo.startsWith('22') || codigo === '23502') return super.catch(new BadRequestException('Hay un dato inválido'), host);
    return super.catch(error, host);
  }
}
