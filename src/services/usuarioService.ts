import type { Usuario } from '../models/Usuario'
import { criarServico } from './api'

export const usuarioService = criarServico<Usuario>('/usuarios')
