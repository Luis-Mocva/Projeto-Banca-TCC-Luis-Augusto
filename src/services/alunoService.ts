import type { Aluno } from '../models/Aluno'
import { criarServico } from './api'

export const alunoService = criarServico<Aluno>('/alunos')
