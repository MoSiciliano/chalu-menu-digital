// Cambiar apiBase por la URL real del backend una vez deployado
// (y crear environment.prod.ts con esa URL — angular.json ya lo
// reemplaza automáticamente en `ng build --configuration production`
// una vez que lo agregues al fileReplacements).
export const environment = {
  production: false,
  apiBase: 'http://localhost:3000',
};
