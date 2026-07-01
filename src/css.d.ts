// Dichiarazioni per gli import CSS gestiti da Metro (non da tsc).
declare module '*.css';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
