import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsuarioActual } from '../common/tenant/usuario-actual';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') as string,
    });
  }

  /** Lo que devuelve acá es lo que queda en req.user en toda la app. */
  validate(payload: UsuarioActual): UsuarioActual {
    return {
      id: payload.id,
      email: payload.email,
      rol: payload.rol,
      negocioId: payload.negocioId,
      sucursalId: payload.sucursalId ?? null,
    };
  }
}
