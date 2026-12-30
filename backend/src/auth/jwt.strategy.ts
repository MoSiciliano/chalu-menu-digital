import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { isUUID } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, private readonly usuarios: UsuariosService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      algorithms: ['HS256'],
      secretOrKey: config.get<string>('JWT_SECRET') as string,
    });
  }

  /**
   * Lo que devuelve acá es lo que queda en req.user en toda la app.
   * Del token se toma solo quién es: rol, negocio y sucursal salen de la base,
   * así desactivar un acceso o cambiarle el rol vale en el acto y no a las 12 h.
   */
  async validate(payload: { id?: unknown; iat?: number; exp?: number }): Promise<UsuarioActual> {
    // Ojo: buscar con id undefined, para el ORM, es buscar sin filtro.
    if (!isUUID(payload.id) || !payload.exp || !payload.iat) throw new UnauthorizedException();
    const usuario = await this.usuarios.activoPorId(payload.id as string);
    if (!usuario) throw new UnauthorizedException();
    // Cambiar la contraseña cierra lo que estaba abierto (iat viene en segundos).
    const desde = usuario.sesionesDesde ? Math.floor(usuario.sesionesDesde.getTime() / 1000) : 0;
    if (payload.iat < desde) throw new UnauthorizedException();
    return {
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      negocioId: usuario.negocio.id,
      sucursalId: usuario.sucursal?.id ?? null,
    };
  }
}
