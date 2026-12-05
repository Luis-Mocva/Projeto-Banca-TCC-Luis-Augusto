import type { Professor } from '../models/Professor'
import { criarServico } from './api'

export const professorService = criarServico<Professor>('/professores')
