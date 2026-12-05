import type { Curso } from '../models/Curso'
import { criarServico } from './api'

export const cursoService = criarServico<Curso>('/cursos')
