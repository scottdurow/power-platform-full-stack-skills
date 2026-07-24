// Ambient module declarations for the browser build (esbuild loaders provide the runtime value).
declare module "*.html" {
  const content: string;
  export default content;
}
