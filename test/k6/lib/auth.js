import { fail } from 'k6';
import { request } from './client.js';
import { uniqueUser } from './data.js';
import { usersRegistered } from './metrics.js';

export function login(email, password, phase = 'load') {
  const result = request('POST', '/auth/login', 'login', 200,
    body => typeof body?.token === 'string' && body.token.length > 0 && body.user?.email === email,
    { body: { email, password }, phase });
  if (!result.ok) fail('Login falhou; credenciais/JWT não serão usados em outras requests');
  return result.body.token;
}

export function registerAndLogin(runId, persona) {
  const user = uniqueUser(runId, persona);
  const created = request('POST', '/auth/register', 'register', 201,
    body => body?.user?.email === user.email && Number.isInteger(body.user.id), { body: user });
  if (!created.ok) fail('Cadastro falhou; interrompendo esta iteração');
  usersRegistered.add(1);
  return login(user.email, user.password);
}
