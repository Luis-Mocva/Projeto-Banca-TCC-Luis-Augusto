import type { Sala } from '../models/Sala'
import { criarServico } from './api'

export const salaService = criarServico<Sala>('/salas')
