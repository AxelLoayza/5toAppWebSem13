import bcrypt from 'bcrypt';

// Base de datos simulada de usuarios
// En producción, esto debería estar en una base de datos real
interface User {
  id: string;
  name: string;
  email: string;
  password: string; // Hash de la contraseña
}

const users: User[] = [
  {
    id: "1",
    name: "Usuario Demo",
    email: "usuario@ejemplo.com",
    // Password: "password123" (hasheado con bcrypt)
    password: "$2b$10$toniIQISgtFn1cr8WNjHUepUxGb/2xLSHvZSGKdynWPFNql/vQn1S"
  }
];

export async function createUser(name: string, email: string, password: string): Promise<User> {
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const newUser: User = {
    id: Date.now().toString(),
    name,
    email,
    password: hashedPassword
  };
  
  users.push(newUser);
  return newUser;
}

export async function validateCredentials(email: string, password: string): Promise<User | null> {
  const user = users.find(u => u.email === email);
  
  if (!user) {
    return null;
  }

  const isValid = await bcrypt.compare(password, user.password);
  
  if (!isValid) {
    return null;
  }

  return user;
}

export function findUserByEmail(email: string): User | undefined {
  return users.find(u => u.email === email);
}
