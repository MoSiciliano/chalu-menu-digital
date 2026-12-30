import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';
import { IntentosService } from './intentos.service';
import { UsuarioActual } from '../common/tenant/usuario-actual';

const HASH_DE_NADIE = bcrypt.hashSync('nadie', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarios: UsuariosService,
    private readonly jwt: JwtService,
    private readonly intentos: IntentosService,
  ) {}

  async login(email: string, password: string) {
    const cuenta = email.toLowerCase().trim();
    this.intentos.revisar(cuenta);
    const usuario = await this.usuarios.porEmail(cuenta);
    // Mismo mensaje para email inexistente y password mala: no le decimos a
    // nadie qué emails existen.
    // Se compara siempre contra un hash, así tampoco los delata la demora.
    const claveOk = await bcrypt.compare(password, usuario?.passwordHash ?? HASH_DE_NADIE);
    if (!usuario || !claveOk) {
      this.intentos.fallo(cuenta);
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }

    this.intentos.acierto(cuenta);

    const payload: UsuarioActual = {
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      negocioId: usuario.negocio.id,
      sucursalId: usuario.sucursal?.id ?? null,
    };

    return {
      token: await this.jwt.signAsync(payload),
      usuario: {
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        sucursal: usuario.sucursal ? { id: usuario.sucursal.id, nombre: usuario.sucursal.nombre } : null,
      },
    };
  }
}
