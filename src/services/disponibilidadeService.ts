import type { DisponibilidadeProfessor } from '../models/DisponibilidadeProfessor'
import { criarServico } from './api'

export const disponibilidadeService = criarServico<DisponibilidadeProfessor>('/disponibilidades')
