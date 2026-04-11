import { api } from './client'

export type LoginBody = {
  login: string
  password: string
}

export type LoginResponse = {
  accessToken: string
}

export function login(body: LoginBody): Promise<LoginResponse> {
  return api.post('/auth/login', body)
}
