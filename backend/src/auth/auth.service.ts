import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

/**
 * v1: un solo usuario admin (vos), credenciales por variables de entorno.
 * No hay tabla de usuarios todavía porque no hace falta — si el día de
 * mañana el dashboard lo usa más de una persona, esto se reemplaza por
 * una entidad Usuario sin tocar el resto del backend.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string): Promise<{ accessToken: string }> {
    const adminEmail = this.config.get<string>('ADMIN_EMAIL');
    const adminPasswordHash = this.config.get<string>('ADMIN_PASSWORD_HASH');

    if (!adminEmail || !adminPasswordHash) {
      throw new UnauthorizedException(
        'El admin todavía no está configurado (faltan ADMIN_EMAIL / ADMIN_PASSWORD_HASH en .env)',
      );
    }

    const emailOk = email === adminEmail;
    const passwordOk = emailOk && (await bcrypt.compare(password, adminPasswordHash));

    if (!emailOk || !passwordOk) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }

    const accessToken = await this.jwt.signAsync({ sub: 'admin', email });
    return { accessToken };
  }
}
