import type { PeriodoLetivo } from '../models/PeriodoLetivo'
import { criarServico } from './api'

export const periodoService = criarServico<PeriodoLetivo>('/periodos')
