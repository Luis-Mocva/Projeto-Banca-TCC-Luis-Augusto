import type { PerfilUsuario } from './models/Usuario'

export const rotaPerfil: Record<PerfilUsuario, string> = {
  ALUNO: '/aluno',
  PROFESSOR: '/professor',
  COORDENADOR: '/coordenador',
}
